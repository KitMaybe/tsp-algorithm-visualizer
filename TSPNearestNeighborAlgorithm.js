/**
 * TSP Nearest Neighbor algorithm implementation
 */

class TSPNearestNeighborAlgorithm extends TSPAlgorithm {
  constructor(canvasElement) {
    super(canvasElement);
    this.visited = [];
    this.currentNode = 0;
  }

  /**
   * Reset algorithm
   */
  reset() {
    super.reset();
    this.visited = new Array(this.n).fill(false);
    this.currentNode = 0;
    return this;
  }

  /**
   * Perform one step (add one edge)
   */
  async runStep() {
    if (this.nConnection === 0 && !this.visited[0]) {
      this.visited[0] = true;
      this.currentNode = 0;
      return true;
    }

    if (this.nConnection >= this.n) {
      return false; // Complete
    }

    // Find nearest unvisited node
    let nearest = -1;
    let minDist = Number.MAX_VALUE;

    for (let i = 0; i < this.n; i++) {
      if (!this.visited[i]) {
        const d = this.tsp.distance(this.currentNode, i);
        if (d < minDist) {
          minDist = d;
          nearest = i;
        }
      }
    }

    if (nearest === -1) {
      // All visited, return to start
      this.connection[this.nConnection].set(this.currentNode, 0, this.tsp.distance(this.currentNode, 0));
    } else {
      this.connection[this.nConnection].set(this.currentNode, nearest, minDist);
      this.visited[nearest] = true;
      this.currentNode = nearest;
    }

    this.canvas.drawLink(
      this.connection[this.nConnection].from,
      this.connection[this.nConnection].to,
      '#ff0000'
    );

    this.nConnection++;
    return this.nConnection < this.n;
  }

  /**
   * Get algorithm name
   */
  getName() {
    return 'Nearest Neighbor Heuristic';
  }
}

