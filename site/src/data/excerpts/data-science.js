// 觀念小節旁的程式碼摘錄。
// 格式：'觀念編號': { '觀念小節標題': [['實作小節標題', 第幾段程式碼, …], …] }
// 程式碼直接取自實作筆記，標題改名或段落不見時，會提醒並略過那一段。檔名要和課程的 id 相同。
export default {
  '2.1.1': { '正規方程': [['3. LSM 模型訓練（Model Training）', 1]] },
  '2.1.2': {
    '特徵縮放（Feature Scaling）': [['2. 特徵標準化（Feature Scaling）', 1]],
    '隨機梯度下降（Stochastic GD）': [['3. SGD 模型訓練（Model Training）', 1]],
  },
  '2.2': {
    '多項式迴歸（Polynomial Regression）': [['3.1 多項式展開（`PolynomialFeatures`）', 1]],
    '求解': [['4. 配適模型（Model Fitting）', 1]],
  },
  '2.3': {
    'Ridge Regression（L2）': [['4.1.1 Closed-form', 1]],
    'Lasso Regression（L1）': [['4.2.1 Coordinate Descent', 1]],
    'Elastic Net（彈性網路）': [['4.3.1 Coordinate Descent', 1]],
  },
  '3.1': {
    '核心概念': [['1.2 LogisticRegression()', 1]],
    '判斷函數（Threshold）': [['1.4 Decision boundary', 1]],
    '最佳化：梯度下降法': [['1.3 SGDClassifier()', 1]],
  },
  '3.2': { '核心概念': [['1.2 LogisticRegression()', 1]] },
  '3.3': {
    '混淆矩陣（Confusion Matrix）': [['3. Metrics', 1]],
    '閾值調整與權衡（Precision/Recall Trade-off）': [['5. Adjust Threshold', 1]],
    'PR 曲線（Precision-Recall Curve）': [['6. PR Curve', 1]],
    'ROC 曲線（Receiver Operating Characteristic Curve）': [['7. ROC Curve', 1]],
  },
  '4.3': {
    '網格搜尋（Grid Search）': [['設定超參數網格', 1], ['執行 GridSearchCV 訓練', 1]],
    '隨機搜尋（Random Search）': [['設定隨機搜尋參數分布', 1], ['執行 RandomizedSearchCV 訓練', 1]],
  },
  '5.1': { '損失函數': [['1.1 LinearSVC()', 1]] },
  '5.2': {
    '多項式特徵（Polynomial Features）': [['1. 多項式特徵＋LinearSVC()', 1]],
    '相似度特徵（Similarity Features）': [["4. SVC(kernel='rbf')：相似度路線", 1]],
    '核技巧（Kernel Trick）': [["3. SVC(kernel='poly')：kernel trick 上場", 1]],
  },
  '5.3': {
    '$\\epsilon$（epsilon）': [['1. LinearSVR()', 1]],
    '非線性支持向量迴歸（Nonlinear SVM Regression）': [["4. SVR(kernel='rbf')", 1]],
  },
  '5.4': {
    '一對其餘（One-vs-Rest, OvR）': [['OneVsRestClassifier()', 1]],
    '一對一（One-vs-One, OvO）': [['OneVsOneClassifier()', 1]],
  },
  '6.1': {
    '實例演示': [['1. DecisionTreeClassifier()', 1]],
    '特徵重要性（Feature Importance）': [['4.1 Feature importances', 1]],
  },
  '6.2': { 'Mean Squared Error（MSE）': [['1. DecisionTreeRegressor()', 1]] },
  '7.1': {
    'Hard Voting Classifier': [['2. Hard Voting Classifier', 2]],
    'Soft Voting Classifier': [['4. Soft Voting Classifier', 1]],
    'Ensemble for Regression': [['2. VotingRegressor()', 2]],
  },
  '7.2': {
    '運作機制': [['3. BaggingClassifier()', 1]],
    'Out-of-Bag Evaluation（袋外評估）': [['4. OOB score', 1]],
  },
  '7.3': {
    '隨機森林多了什麼？': [['1.3 RandomForestClassifier()', 1]],
    '特徵重要性': [['1.4 Feature importances', 1]],
    'Extra Trees（Extremely Randomized Trees）': [['2. ExtraTreesClassifier()', 1]],
  },
  '7.4': { '核心機制': [['1.3 AdaBoostClassifier()', 1]] },
  '7.5': {
    '核心想法': [['1.2 GradientBoostingRegressor()', 1]],
    'Early Stopping': [['1.3 Early stopping：找最佳樹數', 1]],
  },
  '7.6': {
    '訓練 Base model': [['1.3 第一層：兩個 base models', 1]],
    '訓練 Meta model': [['1.4 第二層：StackingClassifier', 1]],
  },
  '8.2': {
    '解釋變異比（Explained variance ratio）': [['2.1 fit_transform', 1], ['2.2 降維結果', 2]],
    '重建（Reconstruction）': [['2.3 Reconstruction', 1]],
  },
  '8.3': {
    'Kernel trick': [['2.1 fit_transform', 1]],
    '重建：Pre-image': [['2.3 Reconstruction（pre-image）', 1]],
    '監督式方法': [['3.3 執行搜尋', 1]],
  },
  '8.4': { 'Step 1：找局部線性關係': [['2.1 fit_transform', 1]] },
  '9.2': {
    '演算法流程': [['2. KMeans 分析', 1]],
    '目標函數：Inertia': [['2. KMeans 分析', 2]],
    '方法一：Inertia（搭配肘部法）': [['5. Select k（Inertia）', 1]],
    '方法二：Silhouette（輪廓係數）': [['6.2 整批的輪廓分數', 1]],
    '其他 K-means': [['4. MiniBatchKMeans()', 1]],
    'Hard clustering 與 Soft clustering': [['2.1 Hard prediction：`predict()`', 1], ['2.2 Soft prediction：`transform()`', 1]],
  },
  '9.3': {
    'Core instance（核心點）': [['2. DBSCAN 分群', 2]],
    '超參數': [['2. DBSCAN 分群', 1]],
  },
  '9.4': {
    'EM 演算法': [['2. 配適模型', 1]],
    'E 步在算什麼：責任（responsibility）': [['4.2 Soft：`predict_proba()`', 1]],
    '選 $k$ 與 covariance type：BIC 與 AIC': [['7.1 單一模型的 BIC/AIC', 1, 2]],
    'Anomaly Detection：低密度就是異常': [['6. 異常偵測', 1]],
  },
}
