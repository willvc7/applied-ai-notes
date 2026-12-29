真實資料 — MNIST 手寫數字 10 分類 — Softmax vs SGD＋Poly 爆炸實驗

> [!check]- 自我檢核
> - [ ] 能說出 `mnist.csv` 規模（1000 筆、784＋1 欄）與像素值域（0–255 灰階、28×28）
> - [ ] 能寫出 `x = data[:, :784]`、`y = data[:, 784]` 切分，並用 `reshape(28,28) + imshow(binary)` 目檢
> - [ ] 能解釋前處理為何是 `x/255` 而不是 `StandardScaler`（稀疏性＋量級）
> - [ ] 能寫出 `train_test_split(stratify=y)` 並讀懂 800/200 的類別分布表
> - [ ] 能寫出雙路 API：`LogisticRegression(alpha)` vs `SGDClassifier(loss='log_loss', alpha)`，並說出 alpha 越大罰越重、兩者的 alpha 差 $m$ 倍
> - [ ] 能讀懂兩張 alpha 掃描表，用交叉驗證分數選模，並說出差距小於標準差時不能分高下（12 組學習率設定的全表見 [[W4 完整實驗記錄]]）
> - [ ] 能算出 Poly degree=2 的欄位數 308504、參數量約 300 萬，並說出準確率提升多少、值不值得

```text
3.1 二元 Logistic（h→Sigmoid→p̂→ŷ） → 3.2 多元 Softmax（K 套 h_k→Softmax→argmax）
 ├─ LogisticRegression(solver=lbfgs, alpha)：批量精確解，掃 alpha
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
x.shape
```

```text
(1000, 784)
```

```python
x[0]
```

```text
array([  0,   0,   0, ...,   3,  18,  18,  18, 126, 136, 175,  26, 166, 255,
       247, 127,   0, ...,   0,   0,   0])
```

```python
y = np.array(data)[:, 784].astype(int)
y
```

```text
array([5, 0, 4, 1, 9, 2, 1, 3, ..., 0, 3, 6])
```

```python
np.bincount(y)
```

```text
array([ 97, 116,  99,  93, 105,  92,  94, 117,  87, 100])
```

> [!note]- 逐行講解
> - `x[0]`：前 100 多個都是 0（上緣背景），中段才出現筆畫的數值；輸出只留頭尾和中段。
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

![[w4.1.png|第 0 筆樣本，手寫數字 5]]

> [!note]- 逐行講解
> - `reshape(28,28)` 把 784 向量折回正方形；`cmap='binary'` 白底黑字。
> - 第 0 筆肉眼是 **5**，與 `y[0]=5` 對上，證明欄序沒切錯。這步與 [[加州房價預測（實作）#資料欄位說明|W2 先讀欄位表]] 用意相同：**先確認資料長得像數字，再談模型**。

---

## 4. 前處理：`x / 255`

```python
x_small = x / 255.0

print(f"min: {x.min()} → {x_small.min()}")
print(f"max: {x.max()} → {x_small.max()}")
print(f"mean: {x.mean()} → {x_small.mean()}")
```

```text
min: 0 → 0.0
max: 255 → 1.0
mean: 32.700934948979594 → 0.1282389605842337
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

```text
train feature: (800, 784) 分布: [78 93 79 74 84 74 75 94 69 80]
test feature: (200, 784) 分布: [19 23 20 19 21 18 19 23 18 20]
```

> [!warning] 分類必分層
> - `stratify=y`：保證 train/test 都是原比例 1:1 縮小（78→19、93→23…），`score` 才可比。
> - [[多項式與正則化大掃描（實作）|W3 迴歸的 `y`]]連續不能分層；本練習的 `y` 是 10 類，**不加 `stratify` 可能某類在 test 缺席**（200 筆測 10 類，一類才 20 筆）。

---

## 6. Softmax
### `LogisticRegression()` 掃 alpha

```python
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

alpha_values = [10000, 1000, 100, 10, 1]

for a in alpha_values:
  soft_reg = LogisticRegression(
    solver='lbfgs', 
    alpha=a,
    max_iter=5000, 
    random_state=1
  )

  cv = cross_val_score(soft_reg, X_train, y_train, cv=5).mean()
  soft_reg.fit(X_train, y_train)

  print(f"alpha={a:<8g} Train={soft_reg.score(X_train, y_train):.4f} CV={cv:.4f}")

print("Intercept (b):", soft_reg.intercept_.shape)
print("Coef (w):", soft_reg.coef_.shape)
```

```text
alpha=10000    Train=0.3038 CV=0.2550
alpha=1000     Train=0.7650 CV=0.7150
alpha=100      Train=0.8888 CV=0.8325
alpha=10       Train=0.9688 CV=0.8650
alpha=1        Train=1.0000 CV=0.8700
Intercept (b): (10,)
Coef (w): (10, 784)
```

> [!note]- 逐行講解
> - `solver='lbfgs'` 批量擬牛頓法（784 維精確解）；三類以上時自動走 multinomial 聯合訓練、同時學 10 套 θ。
> - `alpha` 越大罰越重：`10000 → 1` 就是從欠擬合走到訓練全對。舊寫法是 `C`（等於 `1/alpha`），sklearn 1.10 起改用 `alpha`（說明見 [[3.1.1 Logistic Regression（實作）#1.2 LogisticRegression()|3.1.1]]）。
> - `cross_val_score(..., cv=5)`：在訓練集裡輪流切出驗證折，用平均分數選模（[[4.2 交叉驗證#K 折交叉驗證（K-fold CV）|K-fold]]）。測試集留到最後，原因見 [[4.1 模型的訓練#資料集的劃分與配置|4.1]]。
> - 參數量：`coef_ (10,784)`＋`intercept_ (10,)`＝ **7850 個參數**（10 套 `b^k + w^k`，呼應 [[3.2 Softmax Regression#決策函數（Decision）|h_k]]）。
> - 選模：交叉驗證最高的是 `alpha=1`（0.8700），`alpha=10` 是 0.8650。差距 0.005 遠小於五折的標準差（約 0.03），**兩者分不出高下**。後面用 `alpha=1`。
> - `alpha=1` 訓練全對（1.0），驗證分數卻沒有變差：訓練滿分不一定代表該加重罰，要看驗證分數。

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

  cv = cross_val_score(soft_sgd, X_train, y_train, cv=5).mean()
  soft_sgd.fit(X_train, y_train)

  print(f"a={a:.5f} n_iter_:{soft_sgd.n_iter_:3d} Train={soft_sgd.score(X_train, y_train):.4f} CV={cv:.4f}")
```

```text
a=0.00001 n_iter_:106 Train=1.0000 CV=0.8588
a=0.00010 n_iter_: 58 Train=1.0000 CV=0.8588
a=0.00100 n_iter_: 39 Train=0.9962 CV=0.8588
a=0.00300 n_iter_: 36 Train=0.9825 CV=0.8550
a=0.01000 n_iter_: 29 Train=0.9450 CV=0.8550
a=0.10000 n_iter_: 18 Train=0.8000 CV=0.7200
```

> [!note]- 逐行講解
> - `loss='log_loss'`：預設 `loss='hinge'` 是 SVM，沒切就不是 Softmax。
> - `learning_rate='constant', eta0=0.05`：像素已在 [0,1]，用固定步伐即可；W3 迴歸用 `invscaling` 是因為 `y` 量級大、地形更彎。
> - `n_iter_` 隨 alpha 下降（106 → 18）：罰越重越早停
> - `tol=1e-4` 提早攔截，重罰下損失一下就平了。
> - 選模：`alpha` 從 1e-5 到 0.01 的驗證分數都在 0.855～0.859，幾乎一樣；到 0.1 才明顯變差（0.72）。前三個並列最高，後面取其中罰最重的 `alpha=0.001`。

> [!note]- learning_rate × eta0 大掃描摘要（12 組中的 6 組）
> | 學習率策略 `learning_rate` | `eta0` | 最佳 `alpha` | 5 折驗證準確率 | 備註 |
> | --- | --- | --- | --- | --- |
> | `optimal`<br>預設策略 | 預設 | `0.01` | 0.8600 | 不用設 `eta0` |
> | `constant` | `0.005` | `0.003` | 0.8650 | 步伐小，輪數較多 |
> | `constant` | `0.05` | `0.001` | 0.8588 | 本節用的設定 |
> | `constant` | `1.0` | `1e-05` | 0.8562 | 步伐太大，`alpha=0.1` 時只剩 0.20 |
> | `invscaling` | `0.1` | `0.01` | 0.8675 | 比 `eta0=0.01`（0.8250）好 |
> | `adaptive` | `0.1` | `0.003` | 0.8700 | 數字最高，但差距仍在標準差之內 |
>
> - **多數設定的最佳分數都在 0.86～0.87**，差距小於標準差（約 0.03），不能說哪個策略比較好。
> - **真正有影響的是極端值**：步伐太大（`constant`、`eta0=1`）時，`alpha` 稍大分數就掉得很快；罰太重（`alpha=0.1`）時，每一組都變差。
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

```text
feature: (800, 784) → (800, 308504)
```

> [!warning] 先算帳再跑
> - 欄位數 `C(784+2,2)-1 = 308504`（一次項 784＋平方 784＋交叉 `784×783/2`）。
> - 參數量 `10 × 308504 ＋ 10 ≈ 308 萬`，是 §6 的 **393 倍**。
> - 記憶體 `800 × 308504 × 8 bytes ≈ 1.98 GB（float64）`，notebook 跑得完是因為只有 800 筆；換全量 70000 筆會直接 OOM。後面的 `cross_val_score` 每一折還會再複製約 1.6 GB，記憶體不夠時可以省略那一行。這就是 [[2.2 Polynomial Regression#求解|組合爆炸]] 在影像上的真實代價。

### `LogisticRegression() + Poly`

```python
from sklearn.linear_model import LogisticRegression

poly_reg = LogisticRegression(
    solver='lbfgs',
    alpha=1,
    max_iter=5000,
    random_state=1
)

poly_reg.fit(P_train, y_train)

print("Intercept (b):", poly_reg.intercept_.shape)
print("Coef (w):", poly_reg.coef_.shape)
print('CV   :', cross_val_score(poly_reg, P_train, y_train, cv=5).mean())
print('Train:', poly_reg.score(P_train, y_train))
```

```text
Intercept (b): (10,)
Coef (w): (10, 308504)
CV   : 0.9062
Train: 1.0000
```

> [!tip] 數據解讀
>- 5 折驗證準確率從 0.8700 提升到 **0.9062**，代表平方項與交叉項抓到了線性模型抓不到的特徵。
>- 訓練分數兩邊都是 1.0，所以只看訓練分數完全看不出差別。

### `SGDClassifier() + Poly`

```python
from sklearn.linear_model import SGDClassifier

poly_sgd = SGDClassifier(
    loss='log_loss',
    penalty='l2',
    alpha=0.001,
    learning_rate='constant',
    eta0=0.05,
    max_iter=3000,
    tol=1e-4,
    random_state=1
)
poly_sgd.fit(P_train, y_train)

print('n_iter_:', poly_sgd.n_iter_)
print('CV   :', cross_val_score(poly_sgd, P_train, y_train, cv=5).mean())
print('Train:', poly_sgd.score(P_train, y_train))
```

```text
n_iter_: 75
CV   : 0.9187
Train: 1.0000
```

> [!tip] 數據解讀
>- 驗證準確率是 0.9187，沒有 Poly 時是 0.8588，提升約 0.06，和 lbfgs 一樣有受益。
>- 兩種解法加上 Poly 後分數相近（0.9062 與 0.9187），差距小於標準差，不能說誰比較好。

---

## 8. 測試集：只評這一次

模型都用驗證分數選好之後，才拿測試集出來評分。

```python
for name, model, X_te in [
    ("lbfgs", LogisticRegression(alpha=1, max_iter=5000, random_state=1).fit(X_train, y_train), X_test),
    ("lbfgs + Poly", poly_reg, P_test),
]:
    print(name, model.score(X_te, y_test))
```

```text
lbfgs 0.85
lbfgs + Poly 0.875
```

> [!success]- 成本效益比
> | 模型 | 特徵 | Train | 5 折驗證 | Test | 代價 |
> |---|---|---|---|---|---|
> | lbfgs 無 Poly（alpha=1） | 784 | 1.0000 | 0.8700 | 0.8500 | 7850 參數，秒級 |
> | lbfgs＋Poly（alpha=1） | 308504 | 1.0000 | 0.9062 | 0.8750 | 308 萬參數，GB 級記憶體 |
> | SGD 無 Poly（alpha=0.001） | 784 | 0.9962 | 0.8588 | – | `n_iter_=39` |
> | SGD＋Poly（alpha=0.001） | 308504 | 1.0000 | 0.9187 | – | `n_iter_=75` |
> - Poly 讓 lbfgs 的驗證分數提高約 0.036，測試分數提高 0.025。測試集只有 200 筆，0.025 就是 5 張圖，方向一致但不宜當成精確的差距。
> - 實務結論：為了 3～6 個百分點，要花近 400 倍參數；課堂演示用 1000 筆可跑，上線請考慮 CNN 等真正的非線性模型，不要用 Poly 硬撐。
