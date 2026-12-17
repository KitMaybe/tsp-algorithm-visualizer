/**
 * Runs 2-opt and Lin-Kernighan before exact branch-and-bound search
 */
class TSP2OptLKBranchBoundAlgorithm extends TSPBranchBoundAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.twoOpt = new TSP2OptAlgorithm(this.canvas);
    this.lk = new TSPLinKernighanAlgorithm(this.canvas);
    this.randomStart = true;
    this.phase = 'two-opt';
    this.status = '2-opt法で初期ツアーを改善します。';
  }

  reset() {
    super.reset();
    this.phase = 'two-opt';
    this.strongOneTree = true;
    this.initialTour = null;
    if (this.tsp) {
      this.tsp.solutionValid = false;
      this.tsp.cancel = false;
    }

    this.twoOpt.reset();
    this.twoOpt.n = this.n;
    this.twoOpt.tsp = this.tsp;
    this.twoOpt.connection = Array.from({ length: this.n }, () => new Edge(0, 0, 0));
    this.twoOpt.setRandomStart(this.randomStart);
    this.lk.reset();
    this.lk.n = this.n;
    this.lk.tsp = this.tsp;
    this.connection = this.twoOpt.connection;
    this.status = '2-opt法で初期ツアーを改善します。';
    return this;
  }

  async runStep() {
    if (this.phase === 'two-opt') {
      const continuing = await this.twoOpt.runStep();
      this.connection = this.twoOpt.connection;
      this.nConnection = this.twoOpt.nConnection;
      this.status = `2-opt法: ${this.twoOpt.getTourLength().toFixed(4)}`;
      if (!continuing) this.startLinKernighan();
      return true;
    }

    if (this.phase === 'lk') {
      const continuing = await this.lk.runStep();
      this.connection = this.lk.connection;
      this.nConnection = this.lk.nConnection;
      this.status = `LK法: ${this.lk.getStatus()}`;
      if (!continuing) {
        this.initialTour = this.lk.connection.map(edge =>
          new Edge(edge.from, edge.to, edge.length));
        this.phase = 'branchbound';
        this.status = `2-opt+LK初期上界: ${this.lk.getTourLength().toFixed(4)}`;
      }
      return true;
    }

    if (this.phase === 'branchbound') {
      this.status = '強化1-tree下界を用いて分枝限定法を実行中...';
      const continuing = await super.runStep();
      this.phase = 'complete';
      return continuing;
    }

    return false;
  }

  startLinKernighan() {
    this.lk.reset();
    this.lk.n = this.n;
    this.lk.tsp = this.tsp;
    this.lk.connection = this.twoOpt.connection.map(edge =>
      new Edge(edge.from, edge.to, edge.length));
    this.lk.nConnection = this.twoOpt.nConnection;
    this.lk.initialized = true;
    this.lk.redrawTour();
    this.connection = this.lk.connection;
    this.nConnection = this.lk.nConnection;
    this.phase = 'lk';
    this.status = `2-opt完了。LK法を開始します。長さ: ${this.getTourLength().toFixed(4)}`;
  }

  async solve() {
    this.reset();
    const startTime = performance.now();
    try {
      while (await this.runStep()) {}
      return this.getTourLength();
    } finally {
      this.calculationTimeMs += performance.now() - startTime;
    }
  }

  setMaxDepth(depth) {
    this.lk.setMaxDepth(depth);
    return this;
  }

  setRandomStart(isRandom) {
    this.randomStart = isRandom;
    this.twoOpt.setRandomStart(isRandom);
    return this;
  }

  getName() {
    return '2-opt + Lin-Kernighan + Branch and Bound';
  }
}
