真實資料 — MNIST 手寫數字 10 分類 — Softmax vs SGD＋Poly 爆炸實驗

> [!check]-　自我檢核
> - [ ] 能說出 `mnist.csv` 規模（1000 筆、784＋1 欄）與像素值域（0–255 灰階、28×28）
> - [ ] 能寫出 `x = data[:, :784]`、`y = data[:, 784]` 切分，並用 `reshape(28,28) + imshow(binary)` 目檢
> - [ ] 能解釋前處理為何是 `x/255` 而不是 `StandardScaler`（稀疏性＋量級）
> - [ ] 能寫出 `train_test_split(stratify=y)` 並讀懂 800/200 的類別分布表
> - [ ] 能寫出雙路 API：`LogisticRegression(C)` vs `SGDClassifier(loss='log_loss', alpha)`，並說出 C 大放牛、alpha 大勒繩
> - [ ] 能讀懂 C 掃描（0.0001→1.0）與 alpha 掃描（1e-5→0.1）兩張表，指出最佳點與過擬合起點（11 組 `learning_rate×eta0` 全表見 [[W4 完整實驗記錄]]）
> - [ ] 能算出 Poly degree=2 的欄位數 308504、參數量約 300 萬，並說出 +0.03 準確率值不值得

```
3.1 二元 Logistic（h→Sigmoid→p̂→ŷ） → 3.2 多元 Softmax（K 套 h_k→Softmax→argmax）
 ├─ LogisticRegression(solver=lbfgs, C)：批量精確解，掃 C
 ├─ SGDClassifier(loss=log_loss, alpha)：梯度下降解，掃 alpha
 └─ 加料：PolynomialFeatures(degree=2) → 784→308504 欄，看二次項值不值得 400 倍參數

★ 本練習：用 1000 筆、784 維真實影像做 10 分類
```

---

## 1. 資料集背景：MNIST 子集

| 項目   | 內容                                                |
| ---- | ------------------------------------------------- |
| 檔案   | `mnist.csv`，1000 列 × 785 欄（`pixel1…pixel784`＋`y`） |
| 規模   | 原 MNIST 70000 筆的子集，本練習只取 1000 筆（跑得動 Poly 實驗的妥協）   |
| 一列   | 一張 28×28 灰階手寫數字（784 像素拉直）＋最後一欄標籤 `y ∈ {0…9}`      |
| 像素值域 | 0（白／背景）–255（黑／筆畫），均值約 32.7（大部分是背景白）               |
| 類別分布 | `np.bincount(y)` 大致均衡（87–117）                     |

> [!note] 與 Iris 的差別
> - Iris：150 筆、4 特徵、3 類，可畫 2D 三區圖。
> - MNIST：1000 筆、**784 特徵、10 類**，特徵是像素（無物理單位、高度稀疏），模型從 1 套 θ 變 **10 套 θ**（見 [[3.2 Softmax Regression#核心概念|參數 K×(n+1)]]）。

---

## 2. 讀檔與 `x, y` 切分

_`x` 值是整數 0–255；`y` 是整數 0–9。_

```python
import numpy as np
import matplotlib.pyplot as plt
import pandas as pd

data = pd.read_csv('mnist.csv')
```

```python
x = np.array(data)[:, :784]
x.shape   # (1000, 784)

x[0]      # 前 100 多個 0（上緣背景），中段出現 3,18,126,255…（筆畫）
```

```python
y = np.array(data)[:, 784].astype(int)
y           # [5,0,4,1,9,2,1,3,...]（第 0 筆是 5）
np.bincount(y)  # [97,116,99,93,105,92,94,117,87,100]
```

> [!note]- 逐行講解
> - `[:, :784]` 取前 784 欄像素，`[:, 784]` 取最後一欄標籤。
> - `bincount`：計算一維陣列中每個非負整數出現的次數（即頻數統計），若某類只剩個位數，後面 `score` 會失真；本資料 87–117 算均衡，可直接用 Accuracy。

---

## 3. 目檢：把第 0 筆畫出來

```python
i = 0
xi_image = x[i].reshape(28, 28)
plt.imshow(xi_image, cmap='binary')
plt.show()
```

> [!note]- 逐行講解
> - `reshape(28,28)` 把 784 向量折回正方形；`cmap='binary'` 白底黑字。
> - 第 0 筆肉眼是 **5**，與 `y[0]=5` 對上，證明欄序沒切錯。這步與 [[加州房價預測（實作）#資料欄位說明|W2 先讀欄位表]] 用意相同：**先確認資料長得像數字，再談模型**。

---

## 4. 前處理：`x / 255`

```python
x_small = x / 255.0

print(f"min: {x.min()} → {x_small.min()}")    # 0 → 0.0
print(f"max: {x.max()} → {x_small.max()}")    # 255 → 1.0
print(f"mean: {x.mean()} → {x_small.mean()}") # 32.70 → 0.128
```

> [!tip]- 前處理選擇：為何只除 255 而不用 `StandardScaler`？ 
> - **作法**：將影像每個像素除以 `255.0`，數值壓縮至 $[0.0, 1.0]$ 區間（均值由 32.7 降至 0.128）。 
 > $$X_{new} = \frac{x - 0}{255 - 0} = \frac{x}{255}$$
> - **核心理由**： 
> 	1. **天然有界**：$0 \sim 255$ 是物理極限，除以 255 即馴服數值、穩定梯度下降，無須額外計算與儲存 $\mu$ 和 $\sigma$。 
> 	2. **保全稀疏性**：背景的 `0` 除完依然是 `0`。若改用 `StandardScaler`，$\mu \neq 0$ 會使所有背景變成負數，784 維瞬間變成稠密矩陣，後續接 Poly 會直接導致記憶體爆炸（OOM）。 
> 	3. **語義不變**：黑色筆畫數值維持大於白色背景，直覺不變。

---

## 5. Split Data

```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(x_small, y, test_size=0.2, random_state=1, stratify=y)

print(f"train feature: {X_train.shape} 分布: {np.bincount(y_train)}")
print(f"test feature: {X_test.shape} 分布: {np.bincount(y_test)}")
```

輸出（實測）：

```
train feature: (800, 784) 分布: [78 93 79 74 84 74 75 94 69 80]
test feature: (200, 784) 分布: [19 23 20 19 21 18 19 23 18 20]
```

> [!warning] 分類必分層
> - `stratify=y`：保證 train/test 都是原比例 1:1 縮小（78→19、93→23…），`score` 才可比。
> - [[多項式與正則化大掃描（實作）|W3 迴歸的 `y`]]連續不能分層；本練習的 `y` 是 10 類，**不加 `stratify` 可能某類在 test 缺席**（200 筆測 10 類，一類才 20 筆）。

---

## 6. Softmax
### `LogisticRegression()` 掃 C

```python
from sklearn.linear_model import LogisticRegression


c_values = [0.0001, 0.001, 0.01, 0.1, 1.0]

for c in c_values:
  soft_reg = LogisticRegression(
    solver='lbfgs', 
    C=c, 
    max_iter=5000, 
    random_state=1
  )

  soft_reg.fit(X_train, y_train)

  print(f"c={c:.5f} Train={soft_reg.score(X_train, y_train):.4f} Test={soft_reg.score(X_test, y_test):.4f}")

print("Intercept (b):", soft_reg.intercept_.shape)  # (10,)
print("Coef (w):", soft_reg.coef_.shape)            # (10, 784)
```

輸出（實測）：

```
c=0.00010 Train=0.3038 Test=0.2850
c=0.00100 Train=0.7650 Test=0.7300
c=0.01000 Train=0.8888 Test=0.8150
c=0.10000 Train=0.9688 Test=0.8500
c=1.00000 Train=1.0000 Test=0.8500
Intercept (b): (10,)
Coef (w): (10, 784)
```

> [!note]- 逐行講解
> - `solver='lbfgs'` 批量擬牛頓法（784 維精確解）；三類以上時自動走 multinomial 聯合訓練、同時學 10 套 θ。
> - `C` 是正則倒數：**C 大＝罰輕＝放牛**。`C: 1e-4 → 1` 即 `alpha: 1e4 → 1` 從欠擬合走到過擬合。
> - 參數量：`coef_ (10,784)`＋`intercept_ (10,)`＝ **7850 個參數**（10 套 `b^k + w^k`，呼應 [[3.2 Softmax Regression#決策函數（Decision）|h_k]]）。
> - 選模：`C=0.1` Test 0.85 已封頂；`C=1.0` Train 1.0 但 Test 原地踏步 0.85——**多背的 0.03 全是雜訊**，應選 `C=0.1`（與 [[2.3 Regularized Regression#正則化超參數|正則化強度]] 同一邏輯，只是橫軸倒過來）。

---

### `SGDClassifier()` 掃 alpha

```python
from sklearn.linear_model import SGDClassifier

alpha_values = [1e-5, 1e-4, 0.001, 0.003, 0.01, 0.1]

for a in alpha_values:
  soft_sgd = SGDClassifier(
    loss='log_loss',
    penalty='l2',
    alpha=a,
    learning_rate='constant',
    eta0=0.05,
    max_iter=3000,
    tol=1e-4,
    random_state=1
  )

  soft_sgd.fit(X_train, y_train)

  print(f"a={a:.5f} n_iter_:{soft_sgd.n_iter_:3d} Train={soft_sgd.score(X_train, y_train):.4f} Test={soft_sgd.score(X_test, y_test):.4f}")
```

輸出（實測）：

```
a=0.00001 n_iter_:106 Train=1.0000 Test=0.8350
a=0.00010 n_iter_: 89 Train=1.0000 Test=0.8350
a=0.00100 n_iter_: 39 Train=1.0000 Test=0.8450
a=0.00300 n_iter_: 36 Train=0.9825 Test=0.8500   # ★ 最佳：與 lbfgs C=0.1 打平
a=0.01000 n_iter_: 28 Train=0.9400 Test=0.8300
a=0.10000 n_iter_: 13 Train=0.8000 Test=0.7600
```

> [!note]- 逐行講解
> - `loss='log_loss'`：預設 `loss='hinge'` 是 SVM，沒切就不是 Softmax。
> - `learning_rate='constant', eta0=0.05`：像素已在 [0,1]，用固定步伐即可；W3 迴歸用 `invscaling` 是因為 `y` 量級大、地形更彎。
> - `n_iter_` 隨 alpha 單調降（106 → 13）：罰越重越早停
> - `tol=1e-4` 提早攔截，重罰下損失一下就平了。

> [!note]- learning_rate × eta0 大掃描摘要（11 組實驗比較）
>| 學習率策略 `learning_rate` | 設定條件 `eta0` | 對應 `alpha` | 對應 Test 準確率 | 備註說明 |
>| ------------------------- | --------------- | ------------ | --------------- | ------------------- |
>| `optimal`<br>預設策略       | 預設              | `1e-5`       | 0.8300      |         |
>| `constant`<br>全域最佳      | `0.05`          | `0.003`      | **0.8500 ★**    | 表現最佳，與批量 `lbfgs` 打平 |
>| `constant`<br>極端發散      | `1.0`           | `0.1`        | 0.2700      | 步幅過大，模型直接發散（反面教材）   |
>| `invscaling`<br>最佳表現    | `1.0`           | `0.003`      | 0.8400      | 初始動能需夠大才能救回         |
>| `adaptive`<br>最佳表現      | `0.01`          | `0.003`      | 0.8450      | 表現次佳，未超越 constant   |
>
> - **超參數收斂一致性**：多數有效策略的最佳罰分點皆落在 `alpha=0.003`。
> - **迭代代價**：`eta0` 較小的組別需要較多輪次（$100+$ 輪），`eta0=0.05` 能在兼顧準確率的同時提早收斂（僅需 $13 \sim 106$ 輪）。
> - 完整數字（含每組 `alpha × n_iter_` 全表與 Poly 實驗）見 [[W4 完整實驗記錄]]。

---

## 7. 加入：Poly degree=2（784 → 308504）

```python
from sklearn.preprocessing import PolynomialFeatures

poly = PolynomialFeatures(
    degree=2, 
    include_bias=False
)

P_train = poly.fit_transform(X_train)
P_test = poly.transform(X_test)

print(f"feature: {X_train.shape} → {P_train.shape}")
```

輸出（實測）：

```
feature: (800, 784) → (800, 308504)
```

> [!warning] 先算帳再跑
> - 欄位數 `C(784+2,2)-1 = 308504`（一次項 784＋平方 784＋交叉 `784×783/2`）。
> - 參數量 `10 × 308504 ＋ 10 ≈ 308 萬`，是 §6 的 **393 倍**。
> - 記憶體 `800 × 308504 × 8 bytes ≈ 1.98 GB（float64）`，notebook 跑得完是因為只有 800 筆；換全量 70000 筆會直接 OOM。這就是 [[2.2 Polynomial Regression#求解|組合爆炸]] 在影像上的真實代價。

### `LogisticRegression() + Poly`

```python
from sklearn.linear_model import LogisticRegression

poly_reg = LogisticRegression(
    solver='lbfgs',
    C=0.1,
    max_iter=5000,
    random_state=1
)

poly_reg.fit(P_train, y_train)

print("Intercept (b):", poly_reg.intercept_.shape)  # (10,)
print("Coef (w):", poly_reg.coef_.shape)            # (10, 308504)
print('Train:', poly_reg.score(P_train, y_train))   # 1.0
print('Test :', poly_reg.score(P_test, y_test))     # 0.88
```

輸出（實測）：

```
Intercept (b): (10,)
Coef (w): (10, 308504)
Train: 1.0
Test : 0.88
```

>[!info] 解讀
>- 測試集準確率從 85% 提升到了 **88%**，但訓練集分數變成 `1.0`（有過擬合跡象但泛化仍受益）。
>- 代表加入二次多項式與交叉項後，模型成功捕捉到了一些原本線性模型抓不到的局部曲線特徵，雖然有點過度擬合訓練集，但對測試集（泛化能力）依然帶來實質的正面幫助。

### `SGDClassifier() + Poly`

```python
from sklearn.linear_model import SGDClassifier

poly_sgd = SGDClassifier(
    loss='log_loss',
    penalty='l2',
    alpha=0.003,
    learning_rate='constant',
    eta0=0.05,
    max_iter=3000,
    tol=1e-4,
    random_state=1
)
poly_sgd.fit(P_train, y_train)

print('n_iter_:', poly_sgd.n_iter_)                 # 17
print('Train:', poly_sgd.score(P_train, y_train))   # 0.98875
print('Test :', poly_sgd.score(P_test, y_test))     # 0.845
```

輸出（實測）：

```
n_iter_: 17
Train: 0.98875
Test : 0.845
```

>[!info] 解讀
>- 訓練集分數微幅上升，但測試集分數反而微幅下降，且迭代次數縮短。
>- 代表 30 萬維的高維稀疏特徵讓 SGD 在優化時稍微有些「過度自信（過擬合）」，在測試集上的表現並沒有像 Logistic Regression 那樣明顯受益。

> [!success]- 成本效益比
> | 模型 | 特徵 | Train | Test | 代價 |
> |---|---|---|---|---|
> | lbfgs 無 Poly（C=0.1） | 784 | 0.9688 | 0.8500 | 7850 參數，秒級 |
> | lbfgs＋Poly（C=0.1） | 308504 | 1.0000 | **0.8800（+0.03）** | 308 萬參數，GB 級記憶體 |
> | SGD 無 Poly（alpha=0.003） | 784 | 0.9825 | 0.8500 | `n_iter_=36` |
> | SGD＋Poly（alpha=0.003） | 308504 | 0.9888 | 0.8450（**不升反降**） | `n_iter_=17` 提早停 |
> - 批量解吃到紅利（+0.03），SGD 沒吃到：同組 `alpha/eta0` 駕馭不了 30 萬維二次曲面，`tol` 第 17 輪就攔停。與 [[多項式與正則化大掃描（實作）|W3 §4]] 同一教訓：**維度一爆，SGD 要重調參，Closed-form 照單全收**。
> - 實務結論：MNIST 線性 0.85 → 二次 0.88 的 3 個百分點，要花 400 倍參數換；課堂演示用 1000 筆可跑，上線請考慮 CNN 等真正的非線性模型，不要用 Poly 硬撐。
