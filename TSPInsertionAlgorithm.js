/**
 * TSP Insertion algorithm implementation
 */

class TSPInsertionAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.cheapest = true;
  }

  /**
   * Reset algorithm
   */
  reset() {
    super.reset();
    return this;
  }

  /**
   * Perform one step
   */
  async runStep() {
    if (this.nConnection === 0) {
      // Run the full insertion algorithm
      const length = this.tsp.niInsertion(this.connection, this.cheapest);

      // Draw the resulting tour
      for (let i = 0; i < this.n; i++) {
        this.canvas.drawLink(this.connection[i].from, this.connection[i].to, '#0000ff');
      }

      this.nConnection = this.n;
      return false; // Algorithm complete in one step
    }

    return false;
  }

  /**
   * Set cheapest insertion mode
   */
  setCheapest(isCheapest) {
    this.cheapest = isCheapest;
    return this;
  }

  /**
   * Get algorithm name
   */
  getName() {
    const mode = this.cheapest ? 'Cheapest' : 'Farthest';
    return `${mode} Insertion Heuristic`;
  }
}

