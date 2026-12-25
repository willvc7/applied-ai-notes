"""檢查測驗草稿的格式與答案洩漏。只讀取，不修改檔案。

用法：python check.py            檢查全部
      python check.py 7.1 9.4    只檢查指定章節
      python check.py --all      連跨題的重複用詞也列出
"""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parents[3]
QUIZ = ROOT / '資料科學與迴歸分析' / '測驗'
NOTES = {p.stem for p in (ROOT / '資料科學與迴歸分析' / '課程筆記').rglob('*.md')}
BLANK = re.compile(r'==(.+?)==')
CHOICES = re.compile(r'（[^（）]*／[^（）]*）')


def parse(path):
    questions, bad = [], []
    for n, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if m := re.match(r'(\d+)\.\s+(.+)', line):
            questions.append((int(m[1]), m[2], []))
        elif (m := re.match(r'\t- (重點|延伸|出處)：(.+)', line)) and questions:
            questions[-1][2].append((m[1], m[2]))
        elif line.strip() and not line.startswith(('# ', '> ')):
            bad.append(f'第 {n} 行格式無法辨識：{line[:40]}')
    return questions, bad


def words(answer):
    """答案和它的別名，去掉太短、容易誤判的字。"""
    for w in {answer, *re.split('[（）／]', answer)}:
        w = w.strip()
        if len(w) >= 3 or re.fullmatch('[一-鿿]{2}', w):
            yield w


def check(path):
    questions, errors = parse(path)
    same, cross = [], []
    if path.stem not in NOTES:
        errors.append('找不到同名的筆記')
    if [q[0] for q in questions] != list(range(1, len(questions) + 1)):
        errors.append('題號不連續')
    visible = {n: CHOICES.sub('', BLANK.sub('＿', text)) for n, text, _ in questions}
    for n, text, points in questions:
        kinds = {k for k, _ in points}
        answers = BLANK.findall(text)
        if not answers:
            errors.append(f'第 {n} 題沒有空格')
        if '出處' not in kinds or not kinds & {'重點', '延伸'}:
            errors.append(f'第 {n} 題缺少出處，或缺少重點／延伸')
        for part in [text, *(p for _, p in points)]:
            if any(part.count(mark) % 2 for mark in ('==', '$', '`')):
                errors.append(f'第 {n} 題的 ==、$ 或 ` 沒有成對')
        for answer in answers:
            if re.search(r'[$`]', answer):
                errors.append(f'第 {n} 題的空格裡有公式或程式碼')
            for w in words(answer):
                for other, seen in visible.items():
                    if w in seen:
                        (same if other == n else cross).append(f'第 {n} 題「{w}」出現在第 {other} 題')
    return len(questions), sum(len(BLANK.findall(t)) for _, t, _ in questions), errors, same, cross


args = [a for a in sys.argv[1:] if not a.startswith('--')]
files = [p for p in sorted(QUIZ.glob('*.md')) if not args or p.stem.split()[0] in args]
if not files:
    sys.exit('找不到符合的測驗檔')
total = blanks = failed = 0
for path in files:
    count, b, errors, same, cross = check(path)
    total, blanks, failed = total + count, blanks + b, failed + len(errors)
    shown = [f'  錯誤：{e}' for e in errors] + [f'  可能洩漏：{s}' for s in dict.fromkeys(same)]
    if '--all' in sys.argv:
        shown += [f'  跨題重複：{c}' for c in dict.fromkeys(cross)]
    if shown:
        print(path.stem, *shown, sep='\n')
print(f'{len(files)} 篇，{total} 題，{blanks} 格，{failed} 個錯誤')
sys.exit(bool(failed))
