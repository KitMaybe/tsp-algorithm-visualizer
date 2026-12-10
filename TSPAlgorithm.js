/**
 * TSPAlgorithm base class with common algorithm functionality
 */

class TSPAlgorithm {
  constructor(canvasElement) {
    this.canvas = canvasElement instanceof TSPCanvas ? canvasElement : new TSPCanvas(canvasElement);
    this.tsp = null;
    this.connection = [];
    this.nConnection = 0;
    this.n = 0;
    this.running = false;
    this.runnable = false;
    this.calculationTimeMs = 0;
    this.animationSpeed = 300; // milliseconds
    this.nodeColor = '#00ff00';
    this.copyright = '(C) 2006, 陳@電大 based on (C) 1999, Stephan.Mertens@Physik.Uni-Magdeburg.DE';
  }

  /**
   * Create new problem instance
   */
  newProblem(size) {
    const minDistance = this.canvas.getMinimumDistance();
    return this.setProblem(new TSPInstance(size, minDistance));
  }

  setProblem(problem) {
    this.tsp = problem;
    this.n = problem.n;
    this.tsp.solutionValid = false;
    this.tsp.cancel = false;
    this.connection = new Array(this.n);
    for (let i = 0; i < this.n; i++) {
      this.connection[i] = new Edge(0, 0, 0.0);
    }
    this.canvas.showNodes(this.tsp, this.nodeColor);
    this.reset();
    return this;
  }

  /**
   * Reset algorithm state
   */
  reset() {
    this.nConnection = 0;
    this.calculationTimeMs = 0;
    this.canvas.eraseAllLinks();
    this.canvas.markAllNodes(this.nodeColor);
    this.runnable = this.tsp !== null;
    return this;
  }

  reverseTourSegment(start, end) {
    while (start < end) {
      const first = this.connection[start];
      this.connection[start] = this.connection[end];
      this.connection[end] = first;
      this.connection[start].swap();
      this.connection[end].swap();
      start++;
      end--;
    }
    if (start === end) this.connection[start].swap();
  }

  redrawTour() {
    this.canvas.eraseAllLinks();
    for (let i = 0; i < this.nConnection; i++) {
      const edge = this.connection[i];
      this.canvas.drawLink(edge.from, edge.to, '#0000ff');
      this.canvas.markNode(edge.from, '#0000ff');
      this.canvas.markNode(edge.to, '#0000ff');
    }
  }

  /**
   * Calculate tour length
   */
  getTourLength() {
    let result = 0;
    for (let i = 0; i < this.nConnection; i++) {
      result += this.connection[i].length;
    }
    return this.n === 0 ? 0 : result / Math.sqrt(this.n);
  }

  /**
   * Run algorithm step by step
   */
  async runStep() {
    throw new Error('runStep() must be implemented by subclass');
  }

  async runStepWithTiming() {
    const startTime = performance.now();
    try {
      return await this.runStep();
    } finally {
      this.calculationTimeMs += performance.now() - startTime;
    }
  }

  /**
   * Run full algorithm with animation
   */
  async run(onProgress = null) {
    this.running = true;
    while (this.running && this.runnable) {
      this.runnable = await this.runStepWithTiming();
      if (onProgress) onProgress();
      await new Promise(resolve => setTimeout(resolve, this.animationSpeed));
    }
    this.running = false;
  }

  async runFast() {
    this.running = true;
    const startTime = performance.now();
    try {
      while (this.running && this.runnable) {
        this.runnable = await this.runStep();
      }
    } finally {
      this.calculationTimeMs += performance.now() - startTime;
      this.running = false;
    }
  }

  /**
   * Stop the algorithm
   */
  stop() {
    this.running = false;
    this.tsp.cancel = true;
  }

  /**
   * Solve optimally
   */
  async solve() {
    this.reset();
    const edges = new Array(this.n);
    for (let i = 0; i < this.n; i++) {
      edges[i] = new Edge(0, 0, 0.0);
    }

    const startTime = performance.now();
    const length = this.tsp.solve(edges);
    this.calculationTimeMs += performance.now() - startTime;

    for (let i = 0; i < this.n; i++) {
      this.connection[i] = edges[i];
      this.canvas.drawLink(this.connection[i].from, this.connection[i].to, '#0000ff');
    }

    this.nConnection = this.n;
    return length;
  }

  /**
   * Set animation speed
   */
  setSpeed(speedMs) {
    this.animationSpeed = speedMs;
    return this;
  }

  /**
   * Get status text
   */
  getStatus() {
    return `Tour length: ${this.getTourLength().toFixed(4)}`;
  }

  getResultLabel() {
    return 'ツアーの長さ';
  }
}

