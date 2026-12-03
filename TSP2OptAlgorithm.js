/**
 * TSP 2-opt algorithm implementation
 */

class TSP2OptAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.randomStart = true;
    this.e1 = -1;
    this.e2 = -1;
    this.select = true;
  }

  /**
   * Reset algorithm
   */
  reset() {
    super.reset();
    this.e1 = -1;
    this.e2 = -1;
    this.select = true;
    return this;
  }

  /**
   * Perform one optimization step
   */
  async runStep() {
    if (this.nConnection === 0) {
      // Initialize tour
      this.nConnection = this.n;

      if (this.randomStart) {
        for (let i = 0; i < this.n; i++) {
          this.connection[i].set(i, (i + 1) % this.n, this.tsp.distance(i, (i + 1) % this.n));
        }
      } else {
        this.tsp.nnInsertion(this.connection);
      }

      for (let i = 0; i < this.nConnection; i++) {
        this.canvas.drawLink(this.connection[i].from, this.connection[i].to, '#0000ff');
        this.canvas.markNode(this.connection[i].from, '#0000ff');
        this.canvas.markNode(this.connection[i].to, '#0000ff');
      }

      this.select = true;
      return true;
    }

    if (!this.select) {
      const f1 = this.connection[this.e1].from;
      const t1 = this.connection[this.e1].to;
      const f2 = this.connection[this.e2].from;
      const t2 = this.connection[this.e2].to;

      this.reverseTourSegment(this.e1 + 1, this.e2 - 1);
      this.connection[this.e1].set(f1, f2, this.tsp.distance(f1, f2));
      this.connection[this.e2].set(t1, t2, this.tsp.distance(t1, t2));
      this.redrawTour();
      this.select = true;
      return true;
    }

    let dmax = 0;
    this.e1 = -1;
    this.e2 = -1;

    for (let i = 0; i < this.n - 2; i++) {
      for (let j = i + 2; j < this.n; j++) {
        if (i === 0 && j === this.n - 1) continue;
        const d = this.connection[i].length + this.connection[j].length;
        const improvement = d - (this.tsp.distance(this.connection[i].from, this.connection[j].from) +
          this.tsp.distance(this.connection[i].to, this.connection[j].to));

        if (improvement > dmax + 1e-12) {
          dmax = improvement;
          this.e1 = i;
          this.e2 = j;
        }
      }
    }

    if (this.e1 === -1) {
      return false; // No improvement found
    }

    this.redrawTour();
    this.select = false;
    this.canvas.drawLink(this.connection[this.e1].from, this.connection[this.e1].to, '#ffff00');
    this.canvas.drawLink(this.connection[this.e2].from, this.connection[this.e2].to, '#ffff00');
    return true;
  }

  /**
   * Set random start preference
   */
  setRandomStart(isRandom) {
    this.randomStart = isRandom;
    return this;
  }

  /**
   * Get algorithm name
   */
  getName() {
    return '2-opt Exchange Improving Heuristic';
  }
}

