# TSP Demo - JavaScript版

Java版TSPデモアプリケーションをJavaScriptに変換したプロジェクトです。
クラス分け、ファイル分け、UI表示など、すべてJavaの設計に倣って実装されています。

## ファイル構成

### コアアルゴリズムクラス

#### `Edge.js`
- **対応するJavaクラス**: `Edge.java`
- **役割**: グラフの辺を表すクラス
- **主要メソッド**:
  - `constructor(from, to, length)`: 辺の生成
  - `hasNode(nodeId)`: ノードを含むかチェック
  - `swap()`: 両端を入れ替え
  - `compare(other)`: 長さで比較
  - `clone()`: コピー

#### `TSPInstance.js`
- **対応するJavaクラス**: `TSPInstance.java`
- **役割**: TSP問題のインスタンス管理と解法アルゴリズム
- **主要メソッド**:
  - `newProblem()`: 新しい問題を生成
  - `distance(i, j)`: ノード間の距離を取得
  - `convex_hull()`: 凸包を求めるヒューリスティック
  - `niInsertion()`: ノード挿入法
  - `nnInsertion()`: 最近近傍法
  - `oneTree()`: 1-木弛緩法
  - `heldKarp()`: Held-Karp下界
  - `heldKarpStrengthened()`: 適応的劣勾配更新による強化Held-Karp下界
  - `branchbound()`: 分枝限定法
  - `solve()`: 最適解を求める

#### `TSPCanvas.js`
- **対応するJavaクラス**: `TSPCanvas.java`
- **役割**: キャンバス上のグラフィック描画
- **主要メソッド**:
  - `showNodes()`: ノード表示
  - `markNode()`: ノードのマーク
  - `drawLink()`: 辺の描画
  - `drawSpecialLink()`: 特殊な辺の描画
  - `eraseLink()`: 辺の消去
  - `repaint()`: 再描画

### アルゴリズム実装

#### `TSPAlgorithm.js`
- **役割**: アルゴリズムの基底クラス
- **主要メソッド**:
  - `newProblem(size)`: 新規問題生成
  - `reset()`: リセット
  - `runStep()`: 1ステップ実行（サブクラスが実装）
  - `run()`: 連続実行
  - `solve()`: 最適解を求める

#### `TSPBranchBoundAlgorithm.js`
- `TSPInstance.solve()` の分枝限定法をアルゴリズム選択から実行するアダプター
- Held-Karp下界を用いた既存の厳密解法で最適ツアーを求める

#### `TSP2OptLKBranchBoundAlgorithm.js`
- 2-opt法で初期ツアーを改善し、続けてLK法で改善したツアーを分枝限定法の初期上界に使用
- 適応的な劣勾配更新で強化したHeld-Karp 1-tree下界により分枝限定探索を行う
- ヒューリスティックの初期上界を使いますが、最終結果は厳密解です

#### `TSP3OptAlgorithm.js`
- **対応するJavaクラス**: `TSP3oDemo.java`
- **役割**: 3-opt交換改善法の実装
- **特徴**:
  - 2-optで改善不可能になるまで2-opt実行
  - その後3-optを試みる
  - 段階的な可視化対応

#### `TSPLinKernighanAlgorithm.js`
- 可変深さの辺交換でツアーを改善するLK法のヒューリスティック
- 最近傍候補を使った深さ5までの探索を行い、改善辺を段階表示

#### `TSP2OptAlgorithm.js`
- **対応するJavaクラス**: `TSP2oDemo.java`
- **役割**: 2-opt交換改善法の実装
- **特徴**:
  - シンプルな2つのエッジ交換
  - 段階的改善を表示

#### `TSPNearestNeighborAlgorithm.js`
- **対応するJavaクラス**: `TSPnnDemo.java`
- **役割**: 最近近傍法の実装
- **特徴**:
  - 貪欲的にツアーを構築
  - 各ステップで最も近いノードを追加

#### `TSPInsertionAlgorithm.js`
- **対応するJavaクラス**: `TSPinDemo.java`
- **役割**: ノード挿入法の実装
- **特徴**:
  - 最安挿入 vs 最遠挿入の2つのモード

#### `TSPChristofidesAlgorithm.js`
- **対応するJavaクラス**: `TSPchrisDemo.java`
- **役割**: Christofides法の実装
- **特徴**: 最小全域木、奇数次数頂点の最小重み完全マッチング、オイラー閉路、ショートカットの順にツアーを構築

#### `TSPChristofides2OptAlgorithm.js`
- Christofides法で構築したツアーを初期解として、同じ問題に2-optを適用

#### `TSPChristofidesLKAlgorithm.js`
- Christofides法で構築したツアーを初期解として、LK法で改善

#### `WeightedMatch.js` と `GraphUtility.js`
- Java版の同名クラスに対応し、それぞれ最小重み完全マッチングとオイラー閉路の探索を担当
- マッチングの重みはJava版と同じく距離を100万倍して整数化
- オイラー閉路の探索では、多重辺を識別するために辺ごとのIDを使用

### UI・制御

#### `app.js`
- **対応するJavaクラス**: `TSPDemo.java`
- **役割**: メインコントローラクラス
- **主要メソッド**:
  - `initialize()`: 初期化
  - `onNewProblem()`: 新規問題ボタンハンドラ
  - `onReset()`: リセットボタンハンドラ
  - `onStep()`: ステップボタンハンドラ
  - `onRun()`: 実行ボタンハンドラ
  - `onSolve()`: 最適解ボタンハンドラ
  - `updateStatus()`: ステータス表示更新

#### `index.html`
- **役割**: アプリケーションのHTML構造
- **コンポーネント**:
  - ヘッダー（タイトル、説明）
  - 左パネル（操作ボタン、設定）
  - キャンバス領域（グラフィック表示）
  - ステータスパネル（結果表示）

#### `style.css`
- **役割**: デザインとレイアウト
- **特徴**:
  - レスポンシブデザイン
  - グラデーション背景
  - ダークモード対応可能

## クラス構造の対応表

| 要素 | Javaファイル | JavaScriptファイル | 説明 |
|------|------------|------------------|------|
| 辺クラス | Edge.java | Edge.js | グラフの辺を表現 |
| 問題インスタンス | TSPInstance.java | TSPInstance.js | TSP問題と解法アルゴリズム |
| 描画キャンバス | TSPCanvas.java | TSPCanvas.js | グラフィックス描画 |
| アルゴリズム基底 | (対応なし) | TSPAlgorithm.js | アルゴリズムの共通基底 |
| 3-opt実装 | TSP3oDemo.java | TSP3OptAlgorithm.js | 3-opt交換改善法 |
| 2-opt実装 | TSP2oDemo.java | TSP2OptAlgorithm.js | 2-opt交換改善法 |
| NN実装 | TSPnnDemo.java | TSPNearestNeighborAlgorithm.js | 最近近傍法 |
| 挿入法実装 | TSPinDemo.java | TSPInsertionAlgorithm.js | ノード挿入法 |
| Christofides法 | TSPchrisDemo.java | TSPChristofidesAlgorithm.js | 木とマッチングから巡回路を構築 |
| 完全マッチング | WeightedMatch.java | WeightedMatch.js | 最小重み完全マッチング |
| グラフ操作 | GraphUtility.java | GraphUtility.js | オイラー閉路探索 |
| メインUI | TSPDemo.java | app.js | UI制御とイベントハンドリング |

## 使用方法

### ブラウザで実行
`index.html` をブラウザで直接開きます。ローカルサーバーやインターネット接続は不要です。

### 操作
アルゴリズムを変更するか、頂点数に3以上の整数を入力すると、新しい問題が生成されます。頂点数に上限はありませんが、増やすほど必要メモリと計算時間が急増します。2-optと3-optでは、初期ツアーを選択してから「ステップ」または「実行」を押してください。
分枝限定法を選択すると、「ステップ」または「実行」で既存の厳密解法を実行します。探索全体が1回の処理として実行され、最適ツアーが表示されます。頂点数が大きい場合、計算に時間がかかります。
「2-opt + LK + 分枝限定法」は、2-optとLKの各改善を段階表示した後、改善後ツアーを初期上界に設定して強化1-tree下界を使った厳密探索を行います。
Christofides法は、アルゴリズムの一覧から選択し、「ステップ」または「実行」で進めます。「Christofides法 + 2-opt」はツアーの構築後に自動的に2-optへ移ります。いずれも初期ツアーの設定は使用しません。

1. **新規**: 新しい問題インスタンスを生成
2. **リセット**: 現在の実行をリセット
3. **ステップ**: 1ステップ実行
4. **実行**: 自動的に完了まで実行
5. **最適解**: 分枝限定法で最適解を求める（時間がかかる可能性あり）

2-optと3-optの完了後は、「リセット」で同じ問題を再実行できます。連続実行中は他の操作が無効になります。
ツアーの長さと最適解の長さは、どちらもJava版と同じく辺の長さの合計を頂点数の平方根で割り、小数点以下4桁で表示します。
計算時間はアルゴリズムの処理時間を秒単位で表示し、アニメーションの待ち時間は含みません。ステップ実行では累積し、新規問題またはリセットで初期化します。

### 回帰テスト
`opt-regression-tests.html` をブラウザで直接開きます。

### 描画の回帰テスト
`canvas-regression-tests.html` をブラウザで直接開きます。

### Christofides法の回帰テスト
`christofides-regression-tests.html` をブラウザで直接開きます。

### LK法の回帰テスト
`lk-regression-tests.html` をブラウザで直接開きます。

## 色の意味
- **緑**: ノード
- **青**: 確定した辺
- **黄**: 現在選択中の辺
- **水色**: 奇数次数頂点のマッチング
- **赤**: 新しく追加された辺

## アルゴリズムの説明

### 3-opt交換改善法
3つのエッジを入れ替えることでツアーを改善する方法。2-optより複雑だが、より良い改善が期待できます。

### LK法（Lin-Kernighan法）
初期ツアーから、改善利得を保つ交互の辺交換列を可変深さで探索します。この実装は最近傍8候補、最大深さ5に探索を制限したヒューリスティックです。

### 2-opt交換改善法
2つのエッジを入れ替えることでツアーを改善する方法。シンプルで実装が簡単。

### Christofides法
最小全域木と最小重み完全マッチングを結合し、オイラー閉路をショートカットして巡回路を求めます。

### 最近近傍法
出発点から最も近い未訪問ノードを次々と訪問する貪欲法。高速だが最適解の品質は低い可能性。

### ノード挿入法
凸包から始めて、最も挿入コストが小さい（または遠い）ノードを順に挿入。

## 設計の特徴

### Java設計の継承
- **クラス分け**: 各機能を独立したクラスに分割
- **ファイル分け**: 1クラス1ファイル
- **継承構造**: `TSPAlgorithm`を基底クラスとした複数の実装クラス
- **カプセル化**: プライベートメソッド/プロパティの使用

### JavaScriptへの適応
- **読み込み**: HTMLのscriptタグで依存順に読み込み
- **非同期処理**: asyncでアニメーション対応
- **クラス構文**: ES6 classで Java的な構造を維持
- **イベント駆動**: HTML5イベントの活用

## 拡張性

新しいアルゴリズムを追加する場合：

```javascript
// 新しいアルゴリズムクラスを作成
class NewAlgorithm extends TSPAlgorithm {
  async runStep() {
    // 1ステップの処理を実装
  }
  
  getName() {
    return 'アルゴリズム名';
  }
}

// app.js の initialize() で登録
this.algorithms['new'] = new NewAlgorithm(this.canvas);

// HTMLの select に option を追加
```

## 動作環境
- モダンブラウザ（ES6サポート必須）
- Chrome, Firefox, Safari, Edge の最新版

## 参考
- 元のJava版: TSP Demo by Stephan Mertens
- 改造版: 2006年, 陳@電大

## ライセンス
元のコードと同様のライセンス下で提供
