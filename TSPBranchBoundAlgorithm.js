/**
 * UI adapter for the exact branch-and-bound solver in TSPInstance
 */
class TSPBranchBoundAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.solved = false;
    this.initialTour = null;
    this.strongOneTree = false;
    this.status = '分枝限定法で最適解を計算します。';
  }

  reset() {
    super.reset();
    this.solved = false;
    this.initialTour = null;
    this.strongOneTree = false;
    this.status = '分枝限定法で最適解を計算します。';
    return this;
  }

  async runStep() {
    if (this.solved) return false;

    this.status = '分枝限定法で最適解を計算中...';
    const edges = Array.from({ length: this.n }, () => new Edge(0, 0, 0));
    const length = this.tsp.solve(edges, {
      initialTour: this.initialTour,
      strongOneTree: this.strongOneTree
    });

    this.connection = edges;
    this.nConnection = this.n;
    for (const edge of edges) {
      this.canvas.drawLink(edge.from, edge.to, '#0000ff');
    }

    this.solved = true;
    this.status = `最適解を求めました。長さ: ${length.toFixed(4)}`;
    return false;
  }

  getResultLabel() {
    return '最適ツアーの長さ';
  }

  getStatus() {
    return this.status;
  }

  getName() {
    return 'Branch and Bound Exact Solver';
  }
}
