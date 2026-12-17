class TSPChristofidesLKAlgorithm extends TSPChristofidesAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.lk = new TSPLinKernighanAlgorithm(this.canvas);
  }

  setMaxDepth(depth) {
    this.lk.setMaxDepth(depth);
    return this;
  }

  async runStep() {
    if (this.phase === 'lk') {
      const continuing = await this.lk.runStep();
      this.connection = this.lk.connection;
      this.nConnection = this.lk.nConnection;
      this.status = `LK法 ${continuing ? '実行中' : '完了'}。${this.lk.getStatus()}`;
      if (!continuing) this.phase = 'complete';
      return continuing;
    }

    if (this.phase === 'complete') return false;

    const continuing = await super.runStep();
    if (continuing) return true;

    this.lk.n = this.n;
    this.lk.tsp = this.tsp;
    this.lk.reset();
    this.lk.connection = this.connection;
    this.lk.nConnection = this.nConnection;
    this.lk.initialized = true;
    this.canvas.eraseAllSpecialLinks();
    this.lk.redrawTour();
    this.phase = 'lk';
    this.status = `Christofidesツアーを初期解としてLK法を開始します。長さ: ${this.getTourLength().toFixed(4)}`;
    return true;
  }

  getName() {
    return 'Christofides Algorithm + Lin-Kernighan Heuristic';
  }
}
