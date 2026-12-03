class TSPChristofidesAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.phase = 'mst';
    this.status = '';
  }

  reset() {
    super.reset();
    this.canvas.eraseAllSpecialLinks();
    this.phase = 'mst';
    this.status = '最小全域木の辺を選択中...';
    this.groups = Array.from({ length: this.n }, (_, i) => i);
    this.matching = [];
    this.matchIndex = 0;
    this.tour = [];
    return this;
  }

  async runStep() {
    if (this.phase === 'mst') {
      this.addMstEdge();
      if (this.nConnection === this.n - 1) {
        this.prepareMatching();
        this.phase = 'matching';
        this.status = '最小全域木が完成しました。マッチングを表示します。';
      }
      return true;
    }

    if (this.phase === 'matching') {
      const edge = this.matching[this.matchIndex++];
      this.canvas.drawSpecialLink(edge.from, edge.to, '#00ffff');
      this.status = `マッチングを表示中... (${this.matchIndex}/${this.matching.length})`;
      if (this.matchIndex === this.matching.length) {
        this.prepareTour();
        this.phase = 'tour';
        this.nConnection = 0;
      }
      return true;
    }

    if (this.phase === 'tour') {
      const from = this.tour[this.nConnection];
      const to = this.tour[this.nConnection + 1];
      this.canvas.drawLink(from, to, '#ff0000');
      this.canvas.markNode(from, '#0000ff');
      this.canvas.markNode(to, '#ff0000');
      this.connection[this.nConnection].set(from, to, this.tsp.distance(from, to));
      this.nConnection++;
      this.status = `ツアーを構築中... (${this.nConnection}/${this.n})`;
      if (this.nConnection === this.n) {
        this.phase = 'complete';
        this.status = `ツアーが完成しました。長さ: ${this.getTourLength().toFixed(4)}`;
        return false;
      }
      return true;
    }
    return false;
  }

  addMstEdge() {
    let from = -1;
    let to = -1;
    let best = Infinity;
    for (let i = 0; i < this.n; i++) {
      for (let j = i + 1; j < this.n; j++) {
        const distance = this.tsp.distance(i, j);
        if (this.groups[i] !== this.groups[j] && distance < best) {
          from = i;
          to = j;
          best = distance;
        }
      }
    }
    if (from === -1) throw new Error('最小全域木の辺を選択できませんでした。');
    const previousGroup = this.groups[to];
    const newGroup = this.groups[from];
    for (let i = 0; i < this.n; i++) {
      if (this.groups[i] === previousGroup) this.groups[i] = newGroup;
    }
    if (this.nConnection > 0) {
      const previous = this.connection[this.nConnection - 1];
      this.canvas.drawLink(previous.from, previous.to, '#0000ff');
    }
    this.connection[this.nConnection].set(from, to, best);
    this.nConnection++;
    this.canvas.drawLink(from, to, this.nConnection === this.n - 1 ? '#0000ff' : '#ffff00');
    this.status = `最小全域木を構築中... (${this.nConnection}/${this.n - 1})`;
  }

  prepareMatching() {
    const degree = new Array(this.n).fill(0);
    for (let i = 0; i < this.nConnection; i++) {
      degree[this.connection[i].from]++;
      degree[this.connection[i].to]++;
    }
    const oddNodes = [];
    for (let i = 0; i < this.n; i++) {
      if (degree[i] % 2 !== 0) oddNodes.push(i);
    }
    const costs = oddNodes.map(from =>
      oddNodes.map(to => Math.trunc(1000000 * this.tsp.distance(from, to))));
    const mates = new WeightedMatch(costs).weightedMatch(true);
    for (let i = 0; i < oddNodes.length; i++) {
      const mate = mates[i + 1] - 1;
      if (mate < 0 || mate >= oddNodes.length || mate === i || mates[mate + 1] !== i + 1) {
        throw new Error('完全マッチングを計算できませんでした。');
      }
      if (i < mate) this.matching.push({ from: oddNodes[i], to: oddNodes[mate] });
    }
  }

  prepareTour() {
    const edges = this.connection.slice(0, this.nConnection).concat(this.matching);
    const eulerTour = new GraphUtility().findEulerTour(this.n, edges);
    const visited = new Array(this.n).fill(false);
    this.tour = [];
    for (const node of eulerTour) {
      if (!visited[node]) {
        visited[node] = true;
        this.tour.push(node);
      }
    }
    if (this.tour.length !== this.n) throw new Error('全頂点を通るツアーを構築できませんでした。');
    this.tour.push(this.tour[0]);
  }

  getStatus() {
    return this.status;
  }

  getName() {
    return 'Christofides Algorithm';
  }
}
