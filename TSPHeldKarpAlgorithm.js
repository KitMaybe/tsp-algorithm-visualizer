/**
 * Held-Karp dynamic programming exact solver
 */
class TSPHeldKarpAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.solved = false;
  }

  reset() {
    super.reset();
    this.solved = false;
    return this;
  }

  async runStep() {
    if (this.solved) return false;

    const bits = Array.from({ length: this.n }, (_, i) =>
      i === 0 ? 0n : 1n << BigInt(i - 1));
    const initialCosts = new Float64Array(this.n).fill(Infinity);
    initialCosts[0] = 0;
    let costs = new Map([[0n, initialCosts]]);
    const parents = new Map();

    for (let size = 0; size < this.n - 1; size++) {
      const nextCosts = new Map();
      for (const [mask, paths] of costs) {
        for (let from = 0; from < this.n; from++) {
          if (!Number.isFinite(paths[from])) continue;
          for (let to = 1; to < this.n; to++) {
            if ((mask & bits[to]) !== 0n) continue;

            const nextMask = mask | bits[to];
            let nextPaths = nextCosts.get(nextMask);
            if (!nextPaths) {
              nextPaths = new Float64Array(this.n).fill(Infinity);
              nextCosts.set(nextMask, nextPaths);
              parents.set(nextMask, new Int32Array(this.n).fill(-1));
            }
            const length = paths[from] + this.tsp.distance(from, to);
            if (length < nextPaths[to]) {
              nextPaths[to] = length;
              parents.get(nextMask)[to] = from;
            }
          }
        }
      }
      costs = nextCosts;
    }

    let mask = (1n << BigInt(this.n - 1)) - 1n;
    const finalPaths = costs.get(mask);
    let bestLength = Infinity;
    let last = -1;
    for (let node = 1; node < this.n; node++) {
      const length = finalPaths[node] + this.tsp.distance(node, 0);
      if (length < bestLength) {
        bestLength = length;
        last = node;
      }
    }
    if (last === -1) throw new Error('Held-Karp法で巡回路を構築できませんでした。');

    const reversed = [];
    while (last !== 0) {
      reversed.push(last);
      const previous = parents.get(mask)[last];
      mask ^= bits[last];
      last = previous;
    }
    const tour = [0, ...reversed.reverse()];
    this.connection = tour.map((from, i) => {
      const to = tour[(i + 1) % this.n];
      return new Edge(from, to, this.tsp.distance(from, to));
    });
    this.nConnection = this.n;
    this.redrawTour();
    this.solved = true;
    return false;
  }

  getResultLabel() {
    return '最適ツアーの長さ';
  }

  getName() {
    return 'Held-Karp Dynamic Programming';
  }
}
