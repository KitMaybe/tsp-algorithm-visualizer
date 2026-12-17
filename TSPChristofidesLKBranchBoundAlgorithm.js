/**
 * Runs Christofides and Lin-Kernighan before exact branch-and-bound search
 */
class TSPChristofidesLKBranchBoundAlgorithm extends TSPChristofidesLKAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.solved = false;
    this.initialTour = null;
  }

  reset() {
    super.reset();
    this.solved = false;
    this.initialTour = null;
    if (this.tsp) {
      this.tsp.solutionValid = false;
      this.tsp.cancel = false;
    }
    return this;
  }

  async runStep() {
    if (this.phase === 'exact-complete') return false;

    if (this.phase === 'branchbound') {
      this.status = '強化1-tree下界を用いて分枝限定法を実行中...';
      const edges = Array.from({ length: this.n }, () => new Edge(0, 0, 0));
      const length = this.tsp.solve(edges, {
        initialTour: this.initialTour,
        strongOneTree: true
      });

      this.connection = edges;
      this.nConnection = this.n;
      this.redrawTour();
      this.solved = true;
      this.phase = 'exact-complete';
      this.status = `最適解を求めました。長さ: ${length.toFixed(4)}`;
      return false;
    }

    const continuing = await super.runStep();
    if (!continuing && this.phase === 'complete') {
      this.initialTour = this.connection.map(edge => new Edge(edge.from, edge.to, edge.length));
      this.phase = 'branchbound';
      this.status = `Christofides+LK初期上界: ${this.getTourLength().toFixed(4)}`;
      return true;
    }
    return continuing;
  }

  getResultLabel() {
    return this.solved ? '最適ツアーの長さ' : super.getResultLabel();
  }

  getName() {
    return 'Christofides + Lin-Kernighan + Branch and Bound';
  }
}
