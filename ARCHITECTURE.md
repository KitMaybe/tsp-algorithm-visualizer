# プロジェクト構造図

```
tsp-javascript/
│
├── index.html                        # HTMLメインファイル
├── style.css                         # スタイルシート
├── app.js                            # メインコントローラ（非同期可）
│
├── Edge.js                           # 辺クラス（Java: Edge.java）
├── TSPInstance.js                    # TSP問題インスタンス（Java: TSPInstance.java）
├── TSPCanvas.js                      # キャンバス描画（Java: TSPCanvas.java）
│
├── TSPAlgorithm.js                   # アルゴリズム基底クラス
│
├── TSP3OptAlgorithm.js               # 3-opt実装（Java: TSP3oDemo.java）
├── TSP2OptAlgorithm.js               # 2-opt実装（Java: TSP2oDemo.java）
├── TSPNearestNeighborAlgorithm.js    # NN法実装（Java: TSPnnDemo.java）
├── TSPInsertionAlgorithm.js          # 挿入法実装（Java: TSPinDemo.java）
│
└── README.md                         # ドキュメント
```

## アーキテクチャ図

```
┌─────────────────────────────────────────────────────────┐
│                   index.html (UI層)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │   Controls   │  │   Canvas     │  │  Status Panel  │ │
│  │   (buttons)  │  │  (graphics)  │  │   (messages)   │ │
│  └──────────────┘  └──────────────┘  └────────────────┘ │
└─────────────────────────────────────────────────────────┘
                            ▲
                            │ DOMイベント
                            │
┌─────────────────────────────────────────────────────────┐
│              app.js (TSPDemoController)                  │
│         メインコントローラー・イベント処理層             │
│  ┌────────────────────────────────────────────────────┐ │
│  │  - 各アルゴリズムの管理                              │ │
│  │  - UIイベントハンドリング                            │ │
│  │  - 状態管理                                          │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
                            ▲
                            │ 委譲
                            │
┌─────────────────────────────────────────────────────────┐
│               TSPAlgorithm (抽象基底)                     │
│          アルゴリズム共通インターフェース                 │
│  ┌────────────────────────────────────────────────────┐ │
│  │  + newProblem(size)                                │ │
│  │  + runStep(): Promise<boolean>                     │ │
│  │  + run(): Promise<void>                            │ │
│  │  + solve(): Promise<number>                        │ │
│  │  + reset()                                         │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
     ▲                 ▲                 ▲                ▲
     │                 │                 │                │
     │ 継承            │ 継承            │ 継承          │ 継承
     │                 │                 │                │
┌────────────┐  ┌──────────────┐  ┌────────────┐  ┌────────────────┐
│ TSP3Opt... │  │ TSP2Opt...   │  │  TSPNN...  │  │  TSPInsertion..│
│Algorithm   │  │ Algorithm    │  │  Algorithm │  │  Algorithm     │
│            │  │              │  │            │  │                │
│ (3-opt)    │  │ (2-opt)      │  │ (NN法)     │  │ (挿入法)       │
└────────────┘  └──────────────┘  └────────────┘  └────────────────┘
     │                 │                 │                │
     └─────────────────┴─────────────────┴────────────────┘
                            ▲
                            │ 使用
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
    ┌───────────┐                        ┌──────────────┐
    │  TSPCanvas│                        │ TSPInstance  │
    │ (描画層)  │                        │ (問題・解法) │
    │           │                        │              │
    │ - repaint │                        │ - distance   │
    │ - drawLink│                        │ - solve      │
    │ - markNode│                        │ - niInsertion│
    └───────────┘                        └──────────────┘
        ▲                                       ▲
        │ 使用                                  │ 使用
        │                                       │
        └─────────────────┬─────────────────────┘
                          │
                      ┌────────┐
                      │  Edge  │
                      │ (辺)   │
                      └────────┘
```

## データフロー

```
1. ユーザーがボタンクリック
   │
   ▼
2. app.js (TSPDemoController) がイベントを受け取る
   │
   ▼
3. 対応するアルゴリズムインスタンス (TSPAlgorithm の具体実装) を呼び出す
   │
   ▼
4. アルゴリズムが runStep() を実行
   │
   ├─ TSPInstance で計算処理
   │  ├─ distance()：距離計算
   │  ├─ convex_hull()：初期ツアー生成
   │  ├─ niInsertion()：挿入法
   │  └─ 改善アルゴリズム実行
   │
   └─ TSPCanvas で描画
      ├─ drawLink()：辺描画
      ├─ markNode()：ノード描画
      └─ repaint()：再描画
   │
   ▼
5. 状態更新・UI表示
   │
   ▼
6. 非同期実行の場合、次のステップへ（go to 4）
```

## 実行フロー（3-opt の例）

```
[新規ボタン]
   │
   ├─ TSP3OptAlgorithm.newProblem(size)
   │  └─ TSPInstance で新規問題生成 & ランダム配置
   │
   ├─ TSPCanvas.showNodes()
   │  └─ キャンバスに頂点表示
   │
   └─ ステータス更新："新規問題を生成しました..."

[ステップボタン] ✕ N回
   │
   ├─ runStep() 呼び出し
   │
   ├─ if nConnection == 0:
   │  ├─ 初期ツアー作成（ランダムまたはNN法）
   │  ├─ TSPCanvas.drawLink() で辺表示
   │  └─ 戻り値: true（次のステップへ）
   │
   ├─ if nConnection > 0 && e1 == -1:
   │  ├─ 2-opt改善の最高利得エッジペアを探索
   │  ├─ 見つかった場合：selected edges を黄色表示
   │  ├─ 見つからない場合：3-opt探索へ
   │  └─ 戻り値: true/false
   │
   ├─ if e1 != -1 && e2 != -1:
   │  ├─ 2-opt移動を実行（辺の入替）
   │  ├─ TSPCanvas.eraseAllLinks()
   │  ├─ 新しいツアーを青で再描画
   │  └─ 戻り値: true（次のステップへ）
   │
   └─ ステータス更新："ツアー長さ = X.XX"

[実行ボタン]
   │
   └─ await runStep() をループ実行（速度設定に従う）

[最適解ボタン]
   │
   └─ TSPInstance.solve()
      ├─ niInsertion()：初期上界
      ├─ nnInsertion()：別の初期ツアー
      ├─ branchbound()：分枝限定法
      │  ├─ heldKarp()：下界計算
      │  └─ 再帰的分枝処理
      └─ 最適ツアーを赤で表示
```

## 主要な設計パターン

### 1. オブジェクト指向設計
- **クラス化**: 各機能を独立したクラスに分割
- **継承**: TSPAlgorithm を基底とした具体実装
- **カプセル化**: private プロパティ/メソッド

### 2. MVC パターン
- **Model**: TSPInstance（問題・アルゴリズム）
- **View**: TSPCanvas（描画）
- **Controller**: TSPDemoController（app.js）

### 3. Strategy パターン
- TSPAlgorithm が戦略インターフェース
- 具体的なアルゴリズムが実装

### 4. 非同期処理
- async/await で段階的実行を実現
- UI応答性を維持

## テスト方法

1. ブラウザで index.html を開く
2. 各アルゴリズムを選択
3. 頂点数を選択すると、その頂点数で新しい問題が生成される
4. 「新規」ボタンで同じ頂点数の新規問題を生成
5. 「ステップ」で1ステップ実行
6. 「実行」で自動実行
7. 「最適解」で最適解計算
