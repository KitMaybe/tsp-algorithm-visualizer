/**
 * Variable-depth Lin-Kernighan local search for the TSP
 */
class TSPLinKernighanAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.randomStart = true;
    this.maxDepthSetting = 5;
    this.initialized = false;
    this.pendingTour = null;
    this.pendingRemovedEdges = [];
    this.status = '初期ツアーを構築します。';
  }

  setMaxDepth(depth) {
    this.maxDepthSetting = Math.max(2, Math.floor(depth));
    return this;
  }

  reset() {
    super.reset();
    this.initialized = false;
    this.pendingTour = null;
    this.pendingRemovedEdges = [];
    this.status = '初期ツアーを構築します。';
    return this;
  }

  async runStep() {
    if (!this.initialized) {
      if (this.randomStart) {
        for (let i = 0; i < this.n; i++) {
          const next = (i + 1) % this.n;
          this.connection[i].set(i, next, this.tsp.distance(i, next));
        }
      } else {
        this.tsp.nnInsertion(this.connection);
      }

      this.initialized = true;
      this.nConnection = this.n;
      this.redrawTour();
      this.status = `初期ツアーを作成しました。長さ: ${this.getTourLength().toFixed(4)}`;
      return true;
    }

    if (this.pendingTour) {
      this.connection = this.pendingTour;
      this.pendingTour = null;
      this.pendingRemovedEdges = [];
      this.nConnection = this.n;
      this.redrawTour();
      this.status = `LK法で改善しました。長さ: ${this.getTourLength().toFixed(4)}`;
      return true;
    }

    const move = this.findImprovingMove();
    if (!move) {
      this.status = `改善がなくなりました。ツアー長さ: ${this.getTourLength().toFixed(4)}`;
      return false;
    }

    this.pendingTour = move.tour;
    this.pendingRemovedEdges = move.removedEdges;
    for (const [from, to] of move.removedEdges) {
      this.canvas.drawLink(from, to, '#ffff00');
    }
    this.status = `${move.removedEdges.length}-opt改善候補を表示中...`;
    return true;
  }

  findImprovingMove() {
    if (this.n < 4) return null;

    const tourNeighbors = Array.from({ length: this.n }, () => []);
    const tourEdgeKeys = new Set();
    for (let i = 0; i < this.nConnection; i++) {
      const { from, to } = this.connection[i];
      tourNeighbors[from].push(to);
      tourNeighbors[to].push(from);
      tourEdgeKeys.add(this.edgeKey(from, to));
    }

    const candidateLimit = Math.min(8, this.n - 1);
    const candidates = Array.from({ length: this.n }, (_, from) =>
      Array.from({ length: this.n }, (_, to) => to)
        .filter(to => to !== from)
        .sort((a, b) =>
          this.tsp.distance(from, a) - this.tsp.distance(from, b) || a - b)
        .slice(0, candidateLimit)
    );
    const maxDepth = Math.min(this.maxDepthSetting, Math.floor(this.n / 2));
    const epsilon = 1e-12;

    for (let t1 = 0; t1 < this.n; t1++) {
      for (const t2 of tourNeighbors[t1]) {
        const removedKeys = new Set([this.edgeKey(t1, t2)]);
        const removedEdges = [[t1, t2]];
        const addedEdges = [];
        const usedNodes = new Set([t1, t2]);

        const extend = (endpoint, gain, depth) => {
          for (const t3 of candidates[endpoint]) {
            if (usedNodes.has(t3) || tourEdgeKeys.has(this.edgeKey(endpoint, t3))) continue;

            const gainAfterAdd = gain - this.tsp.distance(endpoint, t3);
            if (gainAfterAdd <= epsilon) continue;

            usedNodes.add(t3);
            addedEdges.push([endpoint, t3]);

            for (const t4 of tourNeighbors[t3]) {
              const removedKey = this.edgeKey(t3, t4);
              if (usedNodes.has(t4) || removedKeys.has(removedKey)) continue;

              const gainAfterRemove = gainAfterAdd + this.tsp.distance(t3, t4);
              if (gainAfterRemove <= epsilon) continue;

              usedNodes.add(t4);
              removedKeys.add(removedKey);
              removedEdges.push([t3, t4]);

              const closingGain = gainAfterRemove - this.tsp.distance(t4, t1);
              if (closingGain > epsilon) {
                const tour = this.reconnectTour(removedKeys, [...addedEdges, [t4, t1]]);
                if (tour) {
                  return {
                    tour,
                    removedEdges: removedEdges.map(edge => edge.slice()),
                    gain: closingGain
                  };
                }
              }

              if (depth + 1 < maxDepth) {
                const move = extend(t4, gainAfterRemove, depth + 1);
                if (move) return move;
              }

              removedEdges.pop();
              removedKeys.delete(removedKey);
              usedNodes.delete(t4);
            }

            addedEdges.pop();
            usedNodes.delete(t3);
          }

          return null;
        };

        const move = extend(t2, this.tsp.distance(t1, t2), 1);
        if (move) return move;
      }
    }

    return null;
  }

  reconnectTour(removedKeys, addedEdges) {
    const neighbors = Array.from({ length: this.n }, () => []);
    const edgeKeys = new Set();

    const addEdge = (from, to) => {
      const key = this.edgeKey(from, to);
      if (edgeKeys.has(key)) return false;
      edgeKeys.add(key);
      neighbors[from].push(to);
      neighbors[to].push(from);
      return true;
    };

    for (let i = 0; i < this.nConnection; i++) {
      const { from, to } = this.connection[i];
      if (!removedKeys.has(this.edgeKey(from, to)) && !addEdge(from, to)) return null;
    }
    for (const [from, to] of addedEdges) {
      if (!addEdge(from, to)) return null;
    }
    if (neighbors.some(nodeNeighbors => nodeNeighbors.length !== 2)) return null;

    const nodes = [0];
    const visited = new Set(nodes);
    let previous = -1;
    let current = 0;

    for (let i = 0; i < this.n; i++) {
      const next = neighbors[current].find(node => node !== previous);
      if (next === undefined) return null;

      if (i === this.n - 1) {
        if (next !== 0 || visited.size !== this.n) return null;
      } else {
        if (next === 0 || visited.has(next)) return null;
        nodes.push(next);
        visited.add(next);
        previous = current;
        current = next;
      }
    }

    const tour = nodes.map((from, i) => {
      const to = nodes[(i + 1) % this.n];
      return new Edge(from, to, this.tsp.distance(from, to));
    });
    const oldLength = this.connection.reduce((sum, edge) => sum + edge.length, 0);
    const newLength = tour.reduce((sum, edge) => sum + edge.length, 0);
    return newLength < oldLength - 1e-12 ? tour : null;
  }

  edgeKey(from, to) {
    return from < to ? `${from}:${to}` : `${to}:${from}`;
  }

  setRandomStart(isRandom) {
    this.randomStart = isRandom;
    return this;
  }

  getStatus() {
    return this.status;
  }

  getName() {
    return 'Lin-Kernighan Heuristic';
  }
}
