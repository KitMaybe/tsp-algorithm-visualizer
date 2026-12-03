class TSPChristofides2OptAlgorithm extends TSPChristofidesAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.twoOpt = new TSP2OptAlgorithm(this.canvas);
  }

  async runStep() {
    if (this.phase === '2opt') {
      const continuing = await this.twoOpt.runStep();
      this.status = `2-opt ${continuing ? '実行中' : '完了'}。ツアーの長さ: ${this.getTourLength().toFixed(4)}`;
      if (!continuing) this.phase = 'complete';
      return continuing;
    }

    if (this.phase === 'complete') return false;

    const continuing = await super.runStep();
    if (continuing) return true;

    this.twoOpt.n = this.n;
    this.twoOpt.tsp = this.tsp;
    this.twoOpt.connection = this.connection;
    this.twoOpt.reset();
    this.twoOpt.nConnection = this.nConnection;
    this.canvas.eraseAllSpecialLinks();
    this.twoOpt.redrawTour();
    this.phase = '2opt';
    this.status = `Christofidesツアーが完成しました。2-optを開始します。長さ: ${this.getTourLength().toFixed(4)}`;
    return true;
  }

  getName() {
    return 'Christofides Algorithm + 2-opt';
  }
}
