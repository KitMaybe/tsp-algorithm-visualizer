/**
 * TSP 3-opt algorithm implementation
 */

class TSP3OptAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.randomCheckbox = true;
    this.select = false;
    this.first2opt = true;
    this.e1 = -1;
    this.e2 = -1;
    this.e3 = -1;
    this.op1234 = -1;
  }

  /**
   * Reset algorithm for new problem
   */
  reset() {
    super.reset();
    this.select = false;
    this.first2opt = true;
    this.e1 = -1;
    this.e2 = -1;
    this.e3 = -1;
    this.op1234 = -1;
    return this;
  }

  /**
   * Perform one optimization step
   */
  async runStep() {
    if (this.nConnection === 0) {
      // Initialize tour
      this.nConnection = this.n;

      if (this.randomCheckbox) {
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
      this.first2opt = true;
      return true;
    }

    if (this.select) {
      this.select = false;
      this.e1 = -1;
      this.e2 = -1;
      this.e3 = -1;
      this.op1234 = -1;

      let dmax = 0;
      let d = 0;

      // 2-opt improvements
      for (let i = 0; i < this.n - 2; i++) {
        for (let j = i + 2; j < this.n; j++) {
          if (i === 0 && j === this.n - 1) continue;
          d = this.connection[i].length + this.connection[j].length;
          d -= this.tsp.distance(this.connection[i].from, this.connection[j].from) +
            this.tsp.distance(this.connection[i].to, this.connection[j].to);

          if (d > dmax + 1e-12) {
            this.e1 = i;
            this.e2 = j;
            dmax = d;
            this.op1234 = 0;
          }
        }
      }

      // Redraw links
      for (let i = 0; i < this.nConnection; i++) {
        this.canvas.drawLink(this.connection[i].from, this.connection[i].to, '#0000ff');
        this.canvas.markNode(this.connection[i].from, '#0000ff');
        this.canvas.markNode(this.connection[i].to, '#0000ff');
      }

      if (this.e1 === -1) {
        // No 2-opt improvement found, try 3-opt
        if (this.first2opt) {
          this.first2opt = false;
        }

        for (let i = 0; i < this.n - 4; i++) {
          for (let j = i + 2; j < this.n - 2; j++) {
            for (let l = j + 2; l < this.n; l++) {
              if (i === 0 && l === this.n - 1) continue;
              const d = this.connection[i].length + this.connection[j].length + this.connection[l].length;

              const d1 = d - (this.tsp.distance(this.connection[i].from, this.connection[j].from) +
                this.tsp.distance(this.connection[i].to, this.connection[l].from) +
                this.tsp.distance(this.connection[j].to, this.connection[l].to));

              const d2 = d - (this.tsp.distance(this.connection[i].from, this.connection[j].to) +
                this.tsp.distance(this.connection[i].to, this.connection[l].to) +
                this.tsp.distance(this.connection[j].from, this.connection[l].from));

              const d3 = d - (this.tsp.distance(this.connection[i].from, this.connection[j].to) +
                this.tsp.distance(this.connection[i].to, this.connection[l].from) +
                this.tsp.distance(this.connection[j].from, this.connection[l].to));

              const d4 = d - (this.tsp.distance(this.connection[i].from, this.connection[l].from) +
                this.tsp.distance(this.connection[i].to, this.connection[j].to) +
                this.tsp.distance(this.connection[j].from, this.connection[l].to));

              [d1, d2, d3, d4].forEach((improvement, index) => {
                if (improvement > dmax + 1e-12) {
                  this.e1 = i;
                  this.e2 = j;
                  this.e3 = l;
                  this.op1234 = index + 1;
                  dmax = improvement;
                }
              });
            }
          }
        }

        if (this.e1 === -1) return false;
        for (const edge of [this.e1, this.e2, this.e3]) {
          this.canvas.drawLink(this.connection[edge].from, this.connection[edge].to, '#ffff00');
        }
        return true;
      } else {
        // Show selected edges for 2-opt
        this.canvas.drawLink(this.connection[this.e1].from, this.connection[this.e1].to, '#ffff00');
        this.canvas.drawLink(this.connection[this.e2].from, this.connection[this.e2].to, '#ffff00');
        return true;
      }
    }

    // Apply 2-opt move
    if (this.op1234 === 0) {
      this.apply2Opt(this.e1, this.e2);
      this.redrawTour();
      this.select = true;
      return true;
    }

    // Apply 3-opt move
    if (this.e1 !== -1 && this.e2 !== -1 && this.e3 !== -1) {
      this.apply3Opt(this.e1, this.e2, this.e3, this.op1234);
      this.redrawTour();
      this.select = true;
      return true;
    }

    return false;
  }

  /**
   * Apply 2-opt improvement
   */
  apply2Opt(e1, e2) {
    const f1 = this.connection[e1].from;
    const t1 = this.connection[e1].to;
    const f2 = this.connection[e2].from;
    const t2 = this.connection[e2].to;

    this.reverseTourSegment(e1 + 1, e2 - 1);
    this.connection[e1].set(f1, f2, this.tsp.distance(f1, f2));
    this.connection[e2].set(t1, t2, this.tsp.distance(t1, t2));
  }

  /**
   * Apply 3-opt improvement
   */
  apply3Opt(e1, e2, e3, op) {
    const nodes = this.connection.map(edge => edge.from);
    const first = nodes.slice(e1 + 1, e2 + 1);
    const second = nodes.slice(e2 + 1, e3 + 1);

    if (op === 1 || op === 2) first.reverse();
    if (op === 1 || op === 4) second.reverse();
    const middle = op === 1 ? [...first, ...second] : [...second, ...first];
    nodes.splice(e1 + 1, e3 - e1, ...middle);

    for (let i = 0; i < this.n; i++) {
      const from = nodes[i];
      const to = nodes[(i + 1) % this.n];
      this.connection[i].set(from, to, this.tsp.distance(from, to));
    }
  }

  /**
   * Set whether to use random or nearest neighbor initial tour
   */
  setRandomStart(isRandom) {
    this.randomCheckbox = isRandom;
    return this;
  }

  /**
   * Get algorithm name
   */
  getName() {
    return '3-opt Exchange Improving Heuristic';
  }
}

