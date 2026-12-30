---
title: Home
id: data-science
order: 2
description: 從線性迴歸到 Gaussian Mixtures：觀念、scikit-learn 實作與概念填空測驗。
tags:
  - 資料科學與迴歸分析
channel: 林長鋆 (Chang-Yun Lin)
source:
  - https://www.youtube.com/@chang-yunlin3868
---
# 資料科學與迴歸分析

> [!tip] [[入手技能速查表]]
> 依「我要做什麼」查 sklearn 指令。

## 目錄

- 迴歸
	- W1 機器學習基礎與線性迴歸
	- W2 最小平方法與梯度下降
	- W3 多項式擴展與正則化
- 分類與評估
	- W4 邏輯斯迴歸與 Softmax
	- W5 模型評估與超參數調整
	- W6 支持向量機
	- W7 SVM 迴歸與多類別分類
- 決策樹與集成
	- W8 決策樹
	- W9 Bagging 與隨機森林
	- W10 Boosting 與 Stacking
- 專案實例
	- W11 迴歸與分類實例
- 非監督式學習
	- W12 降維
	- W13 分群
	- W14 Gaussian Mixtures 與應用

---

## W1_機器學習基礎與線性迴歸簡介

> [!info]+ 章節摘要
 > [[1.1 AI與機器學習]]
> - **核心本質**：機器學習是「從資料中學習並產生模型以進行預測」的過程。
> - **三大任務**：涵蓋迴歸（**Regressor**）、分類（**Classifier**）、分群（**Clusterer**）。
> - **基本組成**：掌握特徵（**Feature**）、標籤（**Label**）、樣本（**Sample**）的資料結構。
> 
 > [[1.2 機器學習系統的種類]]
> - **四大分法**：監督式、非監督式、半監督式、強化學習，並建立各類別對應的演算法清單。
> - **區分關鍵**：明確以「資料集是否包含目標變數 $y$」作為分類的核心依據。
> 
 > [[2.1 Linear Regression]]
> - **模型建構**：建立單變數線性方程式 $\hat{y} = b + w_1 x_1$，理解預測誤差與均方誤差（**MSE**）。
> - **求解與擴展**：掌握疊代優化邏輯，並順利將概念擴展至多變數線性迴歸。

---

## W2_最佳化核心：最小平方法與梯度下降

> [!info]+ 章節摘要
> [[2.1.1 最小平方法]]
> - **矩陣表示法**：透過矩陣形式（$y, X, \theta$）精確表達線性迴歸系統。
> - **正規方程閉式解**：推導並掌握最佳解公式 $\hat{\theta} = (X^T X)^{-1} X^T y$。
> - **程式實作**：[[2.1.1.1 最小平方法（實作）]]
> 	- 運用 `sklearn` 中的 `LinearRegression` 快速建構模型。
> 
> [[2.1.2 梯度下降法]]
> - **資料前處理**：使用 `StandardScaler` 進行特徵標準化，以加速梯度下降收斂。
> - **最佳化機制**：熟悉梯度下降的更新公式、學習速率 $\eta$ 的調校、收斂退火策略。
> - **演算法變體**：比較批次梯度下降（Batch GD）、隨機梯度下降（SGD）、小批量梯度下降（Mini-batch）的運作特點。
> - **程式實作**：[[2.1.2.1 梯度下降法（實作）]]
> 	- 操作 `SGDRegressor` 處理迴歸任務。

> [!success] [[加州房價預測（實作）]]

---

## W3_進階迴歸：多項式擴展與正則化

> [!info]+ 章節摘要
> [[2.2 Polynomial Regression]]
> - **特徵擴展**：透過設定 `degree=n` 進行多項式展開，捕捉變數間的非線性關係。
> - **模型轉換**：透過重新命名變數，將多項式模型轉化為線性模型進行求解。
> - **程式實作**：[[2.2.1 Polynomial Regression（實作）]]
> 	- 運用 `PolynomialFeatures` 進行特徵展開。
> 	- 注意「僅對訓練集執行 `fit_transform`」的原則。
> 	- 使用 `Pipeline` 串接完整工作流程。
> 
> [[2.3 Regularized Regression]]
> - **模型診斷**：利用 $R^2$ 評估模型表現，並診斷過擬合（Overfitting）現象。
> - **正則化策略**：掌握 Ridge (L2)、Lasso (L1) 、Elastic Net 的懲罰強度（$\alpha$）機制。
> - **重要觀念**：偏差（$b$）不參與懲罰，且模型訓練前必須先進行標準化。
> - **程式實作**：[[2.3.1 Regularized Regression（實作）]]
> 	- 運用 `train_test_split` 切分資料。
> 	- 比較 Ridge/Lasso/ElasticNet 與 `SGDRegressor` 的效能表現。
> 	- 運用 `.score()` 進行模型評分。

> [!success] [[多項式與正則化大掃描（實作）]]、[[W3 完整實驗記錄]]

---

## W4_分類模型：邏輯斯迴歸與 Softmax 迴歸

> [!info]+ 章節摘要
> [[3.1 Logistic Regression]]
> - **核心架構**：專注於二元分類任務，結合對數勝率（Logit）、Sigmoid 啟用函數、交叉熵損失函數（Cross-Entropy，對錯誤預測給予重罰）。
> - **最佳化與評估**：掌握其梯度公式 $\frac{1}{m} X^T (\hat{p} - y)$、決策界線（$h = 0$）、準確率（Accuracy）評估指標。
> - **程式實作**：[[3.1.1 Logistic Regression（實作）]]
> 	- 以 Iris 資料集進行二元分類，對比 `LogisticRegression` 與 `SGDClassifier(loss='log_loss')`。
> 	- 畫出一維點與二維線的決策界線。
> 
> [[3.2 Softmax Regression]]
> - **多元擴展**：將二元分類推廣至 $K \ge 2$ 的多元分類場景。
> - **核心機制**：透過分數計算 $h_k = x^T \theta^k$、Softmax 正規化、one-hot 編碼交叉熵、逐類梯度、`argmax` 判類機制完成預測。
> - **程式實作**：[[3.2.1 Softmax Regression（實作）]]
> 	- 以 Iris 三分類任務為例，比較 `multinomial` 與 `SGDClassifier` 的表現。
> 	- 畫出三區圖的決策界線。

> [!success] [[MNIST手寫數字辨識（實作）]]、[[W4 完整實驗記錄]]

---

## W5_模型評估與超參數調整

> [!info]+ 章節摘要
> [[3.3 混淆矩陣]]
> - **為何不用 Accuracy**：類別不平衡時高準確率可能是假象，要看 TN/FP/FN/TP 的分布。
> - **指標**：Precision、Recall、F1、PR 曲線與 AP、ROC 曲線與 AUC，各有適用情境。
> - **程式實作**：[[3.3.1 混淆矩陣（實作）]]
> 	- 以 Iris 單特徵二分類實作，調閾值觀察 Precision/Recall trade-off。
> 	- 手畫 PR 曲線與 ROC 曲線，比較 AP 與 AUC 的差異。
> 
> [[4.1 模型的訓練]]
> - **訓練與測試**：訓練集用來配適、測試集用來驗證「沒看過的資料」。
> - **過擬合診斷**：訓練分數高、測試分數低是過擬合，欠擬合則兩邊都差。
> 
> [[4.2 交叉驗證]]
> - **K-fold**：把訓練資料分成 K 份輪流驗證，用平均分數在訓練階段就抓出過擬合。
> - **重訓**：選完模型後用全部訓練資料重新配適一次。
> 
> [[4.3 超參數調整]]
> - **超參數 vs 參數**：超參數是開訓前手動設定，參數由模型自己學。
> - **搜尋策略**：網格搜尋窮舉精準但昂貴，隨機搜尋抽樣快速但可能漏掉最佳組合。
> - **程式實作**：[[4.3.1 超參數調整（實作）]]
> 	- 以 Pipeline 串多項式迴歸實作 `GridSearchCV` 與 `RandomizedSearchCV`。
> 	- 雙底線語法指定 Pipeline 內層參數。

---

## W6_支持向量機：線性與非線性

> [!info]+ 章節摘要
> [[5.1 線性SVM]]
> - **核心幾何**：在兩類之間找一條最寬的間隔，只有壓在邊界上的支持向量決定模型。
> - **關鍵函數**：決策函數 $h=\mathbf{w}^T\mathbf{x}+b$、邊界 $h=0$、間隔 $h=\pm1$。
> - **軟間隔**：以 $C$ 與 Hinge Loss 容忍誤分，$C$ 越大越不容許犯錯。
> - **程式實作**：[[5.1.1 線性SVM（實作）]]
> 	- 以 Iris 二元分類比較 `LinearSVC`、`SVC`、`SGDClassifier`。
> 	- 自訂函數 `plot_predictions` 畫出決策界線與間隔。
> 
> [[5.2 非線性SVM]]
> - **升維再切**：低維切不開就映射到高維，投影回原空間就是曲線邊界。
> - **兩種特徵**：多項式特徵捕捉互動與高次項，相似度特徵（RBF）以地標距離為新座標。
> - **核技巧**：不實際展開高維特徵，直接算高維內積，避開維度災難。
> 	- `linear`。
> 	- `polynomial`： $(\gamma a\cdot b+r)^d$。
> 	- `RBF`： $\exp(-\gamma\|a-b\|^2)$。
> 	- `sigmoid`： $\tanh(\gamma a\cdot b+r)$。
> - **程式實作**：[[5.2.1 非線性SVM（實作）]]
> 	- 以 `make_moons` 月形資料四路配適：多項式 `LinearSVC`、`SGD`、`SVC(poly)`、`SVC(rbf)`。
> 	- RBF 得 1.0 須以測試集驗證是否過擬合。

---

## W7_SVM 迴歸與多類別分類

> [!info]+ 章節摘要
> [[5.3 SVM迴歸]]
> - **目標翻轉**：分類要間隔內乾淨，迴歸要樣本盡量待在容忍帶內（$\epsilon$-insensitive）。
> - **兩個最佳化式**：Hard 限制 $|y_i-\hat{y}_i|\le\epsilon$；Soft 加上 slack $\xi_i$ 與懲罰 $C\sum\xi_i$。
> - **$C$ 的方向**：$C$ 小則重心壓 $\lVert\mathbf{w}\rVert^2$（模型平坦），$C$ 大則容許 $\mathbf{w}$ 變大（模型不規則）。
> - **非線性化**：多項式核與 RBF 核把直管彎成曲管，kernel trick 免去顯式升維。
> - **程式實作**：[[5.3.1 SVM迴歸（實作）]]
> 	- 線性與非線性資料各跑三路：`LinearSVR`、`SGDRegressor(loss='epsilon_insensitive')`、`SVR`。
> 	- 自訂函數 `find_support_vectors` 圈出管外點，`plot_svm_regression` 畫出模型與容忍帶。
> 
> [[5.4 多類別分類]]
> - **二元不夠用**：原始的 Logistic Regression 與 SVM 是二元分類方法，Softmax 天生多類別。
> - **OvR**：$K$ 類養 $K$ 個「我 vs 其他」模型，預測取最高分，但每模型類別不平衡。
> - **OvO**：兩兩配對養 $K(K-1)/2$ 個模型，預測投票取多數，模型數平方成長。
> - **程式實作**：[[5.4.1 多類別分類（實作）]]
> 	- 以 Iris 三類比較 `OneVsRestClassifier`、`LogisticRegression()`（預設 Softmax）、`OneVsOneClassifier`、`SVC(decision_function_shape='ovo')`。

---

## W8_決策樹：分類與迴歸

> [!info]+ 章節摘要
> [[6.1 決策樹分類]]
> - **分類邏輯**：每個節點用一個特徵與閾值切兩半，葉節點以多數類別回答。
> - **分割準則**：Gini 不純度 $g_j=1-\sum_k p_{j,k}^2$ 與加權成本 $J=\frac{m_{jl}}{m_j}g_{jl}+\frac{m_{jr}}{m_j}g_{jr}$，取最小者。
> - **模型體質**：CART 二元樹、貪婪切分、特徵不需標準化；邊界為直角且對資料敏感。
> - **程式實作**：[[6.1.1 決策樹分類（實作）]]
> 	- 以 `DecisionTreeClassifier(max_depth=2)` 配適 Iris，用 `plot_tree` 畫樹、`predict_proba` 讀葉節點比例。
> 	- 以網格預測畫出直角決策界線。
> 
> [[6.2 決策樹迴歸]]
> - **預測邏輯**：葉節點輸出葉內 $y$ 平均，模型是階梯函數。
> - **分割準則**：以加權 MSE 取代 Gini，$mse_j=\frac{1}{m_j}\sum_i(y_i-\bar y_j)^2$。
> - **同等骨架**：CART、貪婪、特徵重要性與正則化皆與分類樹相同；但不能外推。
> - **程式實作**：[[6.2.1 決策樹迴歸（實作）]]
> 	- 以 `DecisionTreeRegressor(max_depth=2)` 配適 U 形資料。
> 	- 自訂函數 `plot_regression_predictions` 畫出四段階梯。

---

## W9_集成學習：Bagging 與隨機森林

> [!info]+ 章節摘要
> [[7.1 集成學習]]
> - **一句話**：集合多個模型的預測再一起決定，靠的是成員之間的「多樣性」。
> - **分類**：
> 	- 硬投票：多數決，只數標籤。
> 	- 軟投票：平均各類機率，需要 `predict_proba`。
> - **迴歸**：集成迴歸把各模型數值平均，$\hat y=\frac{1}{K}\sum_i\hat y_i$。
> - **程式實作**：[[7.1.1 集成學習（實作）]]
> 	- `make_moons(noise=0.4)` 上硬投票 0.824 略勝最佳成員 SVC 的 0.816；軟投票 0.816。
> 	- 迴歸用三個不合適的成員，集成 $R^2$ 只有 0.455（成員不準，集成救不回來）。
>
> [[7.2 Bagging]]
> - **全名**：Bootstrap Aggregating，可放回抽樣訓練多個同型模型，再投票或平均。
> - **超參數**：
> 	- 樣本抽不抽、放不放回：`bootstrap`。
> 	- 特徵抽不抽、放不放回：`bootstrap_features`。
> 	- `max_samples`、`max_features`。
> - **方法**：
> 	- 樣本取法：`Bagging`（有放回）、`Pasting`（無放回）。
> 	- 特徵取法：`Random Subspaces`（只抽特徵）、`Random Patches`（樣本＋特徵）。
> - **OOB**：每棵樹漏掉的樣本可當免費驗證集，$\text{OOB Score}=\frac{1}{K}\sum_i\text{score}_i$；前提是 `bootstrap=True`。
> - **程式實作**：[[7.2.1 Bagging（實作）]]
> 	- 單棵樹訓練 1.0、測試 0.808；500 棵 Bagging 變 0.941／0.896，OOB 0.909。
> 	- 決策界線從鋸齒半島變成較平滑的直角階梯。
>
> [[7.3 隨機森林]]
> - **與 Bagging 的差別**：樣本隨機之外，**每個節點再抽一次特徵**，樹與樹更不相關。
> - **特徵重要性**：$Imp(x_l)=\frac{1}{n_{tree}}\sum_i imp_i(x_l)$，單棵樹內以 $V_{ij}$（分類用 Gini、迴歸用 MSE）正規化。
> - **Extra Trees**：連切分閾值都用隨機抽，用一點偏差換更低的變異。
> - **程式實作**：[[7.3.1 隨機森林（實作）]]
> 	- `RandomForestClassifier(n_estimators=500, max_leaf_nodes=16)`：訓練 0.957、OOB 0.909、測試 0.88。
> 	- 迴歸 U 形資料 $R^2$：訓練 0.942、OOB 0.875、測試 0.916；單一特徵使 `feature_importances_` 必為 `[1.]`。

> [!success] [[加州房價完整流程（實作）]]

---

## W10_集成學習：Boosting 與 Stacking

> [!info]+ 章節摘要
> [[7.4 AdaBoost]]
> - **Boosting**：序列式集成，集合多個 weak learner，每個模型依前一個模型的錯誤來修正。
> - **公式**：
> 	- 初始權重 $\frac{1}{m}$
> 	- 加權錯誤率 $\epsilon^{(t)}$
> 	- 模型權重 $\alpha^{(t)}=\eta\log\frac{1-\epsilon}{\epsilon}$
> 	- 猜錯權重乘 $e^{\alpha}$ 後正規化。
> - **預測**：把同類別的 $\alpha$ 加總，取最大者；$\alpha$ 越大，該模型的票越重。
> - **程式實作**：[[7.4.1 AdaBoost（實作）]]
> 	- `AdaBoostClassifier` 200 棵 depth-1 樹：訓練 0.936、測試 0.896。
> 	- `AdaBoostRegressor` 200 棵 depth-3 樹：訓練 0.900、測試 0.902。
>
> [[7.5 Gradient Boosting]]
> - **殘差學習**：$y^{(t+1)}=y^{(t)}-\eta\,\hat y^{(t)}$，下一棵樹專學上一輪留下的殘差。
> - **預測**：$\hat y=\sum_{t=1}^{N}\eta\,\hat y^{(t)}$，把每棵樹的輸出乘上學習率後加起來。
> - **N 的兩難**：$N$ 太少欠擬合、$N$ 太多過擬合；用 validation MSE 最小處做 early stopping。
> - **XGBoost**：Extreme Gradient Boosting，加入正則化控制過擬合。
> - **程式實作**：[[7.5.1 Gradient Boosting（實作）]]
> 	- 迴歸 20 棵樹測試 0.862；early stopping 選 92 棵，測試 0.916。
> 	- 分類 1000 棵樹訓練 1.0、測試 0.856；early stopping 選 19 棵，測試 0.872。
>
> [[7.6 Stacking]]
> - **Stacking**：用一個 blender 學會「怎麼投票」，而不是固定多數決或平均。
> - **兩層結構**：
> 	- 第一層 K 個 base models 產生預測。
> 	- 第二層把這些預測當特徵訓練 meta-model。
> - **防洩漏**：meta-features 必須來自 base models 沒看過的資料（hold-out 或 out-of-fold CV）。
> - **程式實作**：[[7.6.1 Stacking（實作）]]
> 	- Iris 分類：RandomForest＋LinearSVC pipeline，blender 用 LogisticRegression，測試 0.974。
> 	- 糖尿病迴歸：Ridge＋LinearSVR，blender 用 RandomForestRegressor，測試 $R^2=0.263$。

---

## W11_機器學習專案實例：迴歸與分類

> [!info]+ 章節摘要
> 資料分析步驟：
> 1. 資料處理（取得／切分／檢視／清理）
> 2. 模型訓練（選擇／調參／驗證解釋）
> 3. 發佈模型
> 
> [[10.1 迴歸實例（實作）]]
> - **資料**：加州房價 `housing.csv`，20640 筆 × 10 欄，`total_bedrooms` 缺 207 筆、`ocean_proximity` 5 類。
> - **前處理**：`ColumnTransformer` 兩分支（`num`＝`SimpleImputer(median)`＋`StandardScaler`、`cat`＝`OneHotEncoder`），$8+5=13$ 欄。
> - **選模**：三模型比交叉驗證 $R^2$——線性 0.645、決策樹 0.647（訓練分數 1.0 是假象）、隨機森林 **0.820**。
> - **調參與驗證**：`RandomizedSearchCV` 選出 `max_features=6, n_estimators=141`；測試集 $R^2=0.825$。
> - **解釋與交付**：13 個 `feature_importances_` 中 `median_income` 佔 0.411；前處理＋模型焊成一條 `Pipeline`，`joblib.dump` 成 `final_model_reg.pkl`。
> 
> [[10.2 分類實例（實作）]]
> - **資料**：MNIST 手寫數字 1000 筆，$28\times28=784$ 個像素、值域 0～255、標籤為字串 `'0'`～`'9'`。
> - **切分**：`train_test_split` 加 `stratify=y` 保住類別比例，切出 700／300。
> - **選模**：`SGDClassifier(loss='log_loss')` 0.839、`SVC` 0.837、隨機森林 **0.880**（樹模型吃原始像素、免標準化）。
> - **調參與驗證**：`GridSearchCV` 13 組選出 `bootstrap=False, max_features=8, n_estimators=300`；測試 accuracy **0.8867**。
> - **解釋與交付**：混淆矩陣對角線歸零看錯誤熱區（8→3 最亮）；784 個重要性 `reshape(28,28)` 成熱圖，亮區集中在中央；`joblib.dump` 成 `final_model_clf.pkl`。

> [!success] [[決策樹與隨機森林調參（實作）]]

---

## W12_降維：PCA、Kernel PCA 與 LLE

> [!info]+ 章節摘要
> [[8.1 降維]]
> - **定義**：把 $n$ 個特徵**轉換**成 $d$ 個新特徵（$d<n$），不是單純刪欄位。
> - **優點**：訓練變快、去噪、避免過擬合；**缺點**：損失資訊、降太低會欠擬合。
> - **路線**：投影（PCA、Kernel PCA）、流形學習（LLE）。
> 
> [[8.2 PCA]]
> - **做法**：找 $d$ 組方向 $W_d$，投影後變異最大；$Z_d=XW_d$。
> - **SVD**：$X=U\Sigma V^{T}$，$V$ 的每一欄是一組 $w$，$s_k^2$ 與投影變異成正比。
> - **選維度**：累積 explained variance ratio 達 0.95 → MNIST 784 維取 154 維。
> - **重建**：$X^{*}=Z_dW_d^{T}$，誤差 $\frac{1}{m}\sum\sum(x_{ij}-x_{ij}^{*})^2$。
> - **程式實作**：[[8.2.1 PCA（實作）]]
> 	- `PCA(n_components=0.95)` → 154 維、累積變異 0.9503，`inverse_transform` 重建。
> 	- 大資料改用 `svd_solver='randomized'`，記憶體不足改用 `IncrementalPCA(batch_size=700)`。
> 
> [[8.3 Kernel PCA]]
> - **核心**：先升維再線性投影，對原空間就是非線性投影；kernel trick 免去顯式升維。
> - **重建**：非線性只能求近似 **pre-image** $x^{\#}$，與原始資料差很多。
> - **選 kernel**：
> 	- supervised 看下游 accuracy（RBF 0.045 → 訓練分數 0.913）
> 	- unsupervised 看 pre-image error（29.74）。
> - **程式實作**：[[8.3.1 Kernel PCA（實作）]]
> 	- swiss roll 1000 筆，Pipeline＋`GridSearchCV` 選出 `rbf`、$\gamma=0.045$，CV accuracy 0.903。
> 	- `mean_squared_error(x, xp)` = 29.74。
> 
> [[8.4 LLE]]
> - **定位**：流形學習，把瑞士卷攤平。
> - **作法**：
> 	- **第一步**：以 $k$ 個最近鄰的線性組合重建 $x_i$，$w_{ij}=0$ 除鄰居外、$\sum_j w_{ij}=1$。
> 	- **第二步**：固定 $W$，找低維 $Z$ 讓同樣的局部重建關係最小。
> - **限制**：沒有 `inverse_transform`；只有近似 `transform`；對 $k$ 敏感。
> - **程式實作**：[[8.4.1 LLE（實作）]]
> 	- `LocallyLinearEmbedding(n_components=2, n_neighbors=8, random_state=1)`。
> 	- 同一份 swiss roll 攤平後顏色順序連續，局部關係完整保留。

---

## W13_非監督式學習：分群

> [!info]+ 章節摘要
> [[9.1 分群]]
> - **定位**：非監督式學習只有 $x$、沒有 $y$。
> - **四大應用**：降維、分群、異常偵測、密度估計。
> - **分類 vs 分群**：分類看答案打分數，分群只能看「這樣分合不合理」；群編號本身沒有語意。
> - **演算法**：K-Means（中心＋距離）、DBSCAN（密度＋連通）、Gaussian Mixtures（機率）。
> 
> [[9.2 K-means]]
> - **循環**：放 $k$ 個中心 → 分派最近樣本 → 中心搬到群平均，重複到收斂。
> - **目標函數**：$\text{Inertia}=\sum_j\sum_{x_i\in C^{(j)}}\lVert x_i-\mu^{(j)}\rVert^2$；對 $\mu$ 微分得 $\mu=\text{群平均}$。
> - **局部最小**：只保證 local minimum，跑 `n_init` 次取 Inertia 最小。
> - **選 $k$**：
> 	- Inertia 肘部法（主觀）。
> 	- Silhouette $s_i=\frac{b_i-a_i}{\max(a_i,b_i)}$（取最大）。
> - **罩門**：大小不同、密度不同、非球形；特徵必須標準化。
> - **Hard / Soft**：`predict` 給群號，`transform` 給距離，soft 特徵可當非線性降維。
> - **程式實作**：[[9.2.1 K-means（實作）]]
> 	- `make_blobs` 產生 2000 筆三群，`KMeans(n_clusters=3, n_init=10)`：Inertia 356.96。
> 	- 肘部法與 Silhouette 都指向 $k=3$（0.6274）；畫出每群輪廓係數橫條圖。
> 
> [[9.3 DBSCAN]]
> - **名詞**：ε 鄰域（半徑 $\epsilon$ 的圓）、core instance（圓內 ≥ `min_samples`，含自己）、anomaly（不是 core 也沒被 core 圈到）。
> - **分群規則**：核心點牽手連通成一群；邊界點可入群但不能擴張；接不上的標 `-1`。
> - **優勢**：不用給 $k$、任意形狀、能找離群；代價是對 `eps`／`min_samples` 與密度差異敏感。
> - **程式實作**：[[9.3.1 DBSCAN（實作）]]
> 	- `make_moons(1000, noise=0.05)`，`DBSCAN(eps=0.07, min_samples=5)`：2 群、9 個異常、948 個核心點。
> 	- 沒有 `predict`，改用核心點訓練 `Pipeline(StandardScaler, SVC(poly, degree=3))` 補預測。

> [!success] [[降維前後比較（實作）]]

---

## W14_非監督式學習：Gaussian Mixtures 與分群應用

> [!info]+ 章節摘要
> [[9.4 Gaussian mixtures]]
> - **生成模型**：$z_i\sim\text{Categorical}(\pi_1,\dots,\pi_k)$ 先抽群，$x_i\mid z_i=k\sim N(\mu_k,\Sigma_k)$ 再從該群抽點。
> - **概似函數**：$p(x_i)=\sum_k\pi_k N(x_i\mid\mu_k,\Sigma_k)$，$L=\prod_i p(x_i)$；目標是最大化 $L$。
> - **EM**：E 步算每筆樣本屬於每群的責任 $\gamma_{ik}$，M 步用責任加權重估 $\pi,\mu,\Sigma$，疊代到收斂；只保證局部最佳，要跑 `n_init`。
> - **Covariance type**：full／tied／diag／spherical，參數由多到少；只有 full 貼得住斜橢圓。
> - **選 $k$**：BIC $=p\ln m-2\ln\hat L$、AIC $=2p-2\ln\hat L$，越小越好；likelihood 隨 $k$ 單調上升，不能單看它。
> - **異常偵測**：`score_samples` 是 log 密度，低密度點可視為 anomaly（取 4% 百分位）。
> - **適用性**：只適合橢圓形群；半月形資料會用一堆小橢圓硬湊。
> 
> [[9.4.1 Gaussian mixtures（實作）]]
> - **資料**：`make_blobs` 造 1000 筆斜橢圓＋300 筆圓，共 1300 筆二維。
> - **配適**：`GaussianMixture(n_components=3, n_init=10, covariance_type='full', random_state=1)`。
> - **讀參數**：`weights_`（$\hat\pi$）、`means_`（$\hat\mu$）、`covariances_`（$\hat\Sigma$）；列序會隨版本重排。
> - **三種輸出**：`score_samples` 給 log 密度、`predict` 給 hard 群號、`predict_proba` 給 soft 機率。
> - **選 $k$**：掃 $k=1\dots9$，BIC 與 AIC 都在 $k=3$ 最低（BIC 8615、AIC 8527）。
> - **異常**：`np.percentile(densities, 4)` 標出 52 筆（4%）。
> 
> [[10.3 分群應用（實作）]]
> - **應用 1 圖像分割**：`img.reshape(-1, 3)` 把 427×640 圖片變成 273280 筆 RGB 樣本；`KMeans(n_clusters=2)` 後用 `cluster_centers_[labels_]` 重畫成兩色。
> - **應用 2 特徵前處理**：`KMeans(n_clusters=40).fit_transform(x_train)` 把 64 維像素變成 40 維「到中心距離」，Logistic Regression 從 0.9533 升到 0.9689。
> - **Pipeline ＋ GridSearchCV**：`kmeans__n_clusters` 調 20～100，選出 60（老師用的舊版選 80），測試 0.9733。
> - **應用 3 半監督式**：K-means 50 群，`argmin(x_dist, axis=0)` 找 50 個代表人工標籤，再用 `labels_ == i` 傳播給 1347 筆，測試 0.9222（老師用的舊版 0.9311）。
> - **最大陷阱**：`y_rep` 綁在群編號上，換版本會錯位；直接照抄老師的陣列實測只有 0.0911。
