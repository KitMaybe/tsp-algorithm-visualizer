/**
 * TSPInstance class for handling TSP problem data and algorithms
 */

class TSPInstance {
  constructor(size, minDistance) {
    this.n = 0;
    this.x = [];
    this.y = [];
    this.dist = [];
    this.bestTour = [];
    this.bestLength = Number.MAX_VALUE;
    this.initialBranch = true;
    this.cancel = false;
    this.solutionValid = false;

    // Constants for access matrix
    this.REQUIRED = 1;
    this.FREE = 0;
    this.EXCLUDED = 2;

    const INFINITE = 10000.0;
    this.INFINITE = INFINITE;

    this.rnd = Math.random;

    this.resize(size);
    this.drawNew(size, minDistance);
  }

  /**
   * Get distance between two nodes
   */
  distance(i, j) {
    return this.dist[i][j];
  }

  /**
   * Resize the problem
   */
  resize(size) {
    this.x = new Array(size);
    this.y = new Array(size);
    this.dist = Array(size).fill(null).map(() => new Array(size));
    this.bestTour = new Array(size);
    for (let i = 0; i < size; i++) {
      this.bestTour[i] = new Edge(0, 0, 0.0);
    }
    this.n = size;
    this.cancel = false;
    this.solutionValid = false;
  }

  /**
   * Draw new random problem instance
   */
  drawNew(size, minDist) {
    if (size !== this.n) {
      this.resize(size);
    }

    this.solutionValid = false;

    this.x[0] = Math.random();
    this.y[0] = Math.random();
    this.dist[0][0] = 10.0;

    let i = 1;
    while (i < this.n) {
      const X = Math.random();
      const Y = Math.random();

      let j = 0;
      for (j = 0; j < i; j++) {
        const dx = this.x[j] - X;
        const dy = this.y[j] - Y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < minDist) break;

        this.dist[i][j] = d;
        this.dist[j][i] = d;
      }

      if (j >= i) {
        this.x[i] = X;
        this.y[i] = Y;
        this.dist[i][i] = 10.0;
        i++;
      }
    }
  }

  /**
   * Calculate angle for convex hull
   */
  theta(x1, y1, x2, y2) {
    let dx = x2 - x1;
    let dy = y2 - y1;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);

    let t = (ax === 0 && ay === 0) ? 0 : dy / (ax + ay);

    if (dx < 0) t = 2 - t;
    else if (dy < 0) t = 4 + t;

    return t * 90;
  }

  /**
   * Convex hull heuristic
   */
  convex_hull(edges) {
    let n_subtour = 0;
    const unlinked = new Array(this.n).fill(true);
    const tour = new Array(this.n);

    // Find lowest point
    let start = 0;
    for (let i = 1; i < this.n; i++) {
      if (this.y[i] < this.y[start]) start = i;
    }

    tour[0] = start;
    n_subtour = 1;

    // Find first point
    let minangle = 360.0;
    let min = start;
    for (let i = 0; i < this.n; i++) {
      if (i !== start) {
        const angle = this.theta(this.x[start], this.y[start], this.x[i], this.y[i]);
        if (angle < minangle) {
          minangle = angle;
          min = i;
        }
      }
    }

    n_subtour = 2;
    tour[1] = min;
    unlinked[min] = false;
    let v = minangle;

    for (;;) {
      minangle = 360.0;
      min = start;
      for (let i = 0; i < this.n; i++) {
        if (unlinked[i]) {
          const angle = this.theta(this.x[tour[n_subtour - 1]], this.y[tour[n_subtour - 1]],
            this.x[i], this.y[i]);
          if (angle > v && angle < minangle) {
            min = i;
            minangle = angle;
          }
        }
      }

      v = minangle;
      if (min === start) break;

      tour[n_subtour] = min;
      n_subtour++;
      unlinked[min] = false;
    }

    unlinked[start] = false;

    for (let i = 0; i < n_subtour; i++) {
      const nextIdx = (i + 1) % n_subtour;
      edges[i].set(tour[i], tour[nextIdx], this.dist[tour[i]][tour[nextIdx]]);
    }

    return n_subtour;
  }

  /**
   * Node insertion heuristic
   */
  niInsertion(edges, cheapest) {
    const nodeVisited = new Array(this.n).fill(false);
    let nConnection = this.convex_hull(edges);

    for (let i = 0; i < nConnection; i++) {
      nodeVisited[edges[i].from] = true;
      nodeVisited[edges[i].to] = true;
    }

    let nodeSelected = -1;
    let insertIn = -1;

    while (nConnection < this.n) {
      if (cheapest) {
        // Select node with minimum insertion cost
        let dmin = this.INFINITE;
        for (let i = 0; i < this.n; i++) {
          if (!nodeVisited[i]) {
            for (let k = 0; k < nConnection; k++) {
              const j1 = edges[k].from;
              const j2 = edges[k].to;
              const d = this.dist[j1][i] + this.dist[i][j2] - edges[k].length;
              if (d < dmin) {
                dmin = d;
                nodeSelected = i;
                insertIn = k;
              }
            }
          }
        }
      } else {
        // Find unvisited node with maximum minimum distance to visited nodes
        let dmaxmin = 0.0;
        for (let i = 0; i < this.n; i++) {
          if (!nodeVisited[i]) {
            let dmin = this.INFINITE;
            for (let k = 0; k < this.n; k++) {
              if (nodeVisited[k]) {
                const d = this.dist[i][k];
                if (d < dmin) dmin = d;
              }
            }
            if (dmin > dmaxmin) {
              dmaxmin = dmin;
              nodeSelected = i;
            }
          }
        }

        // Find edge to insert into
        let dmin = this.INFINITE;
        for (let k = 0; k < nConnection; k++) {
          const j1 = edges[k].from;
          const j2 = edges[k].to;
          const d = this.dist[j1][nodeSelected] + this.dist[nodeSelected][j2] - edges[k].length;
          if (d < dmin) {
            dmin = d;
            insertIn = k;
          }
        }
      }

      // Insert selected node into tour
      nodeVisited[nodeSelected] = true;
      const j1 = edges[insertIn].from;
      const j2 = edges[insertIn].to;
      edges[insertIn].set(j1, nodeSelected, this.dist[j1][nodeSelected]);
      edges[nConnection].set(nodeSelected, j2, this.dist[nodeSelected][j2]);
      nConnection++;
    }

    let result = 0.0;
    for (let k = 0; k < this.n; k++) {
      result += edges[k].length;
    }
    result = result / Math.sqrt(this.n);
    return result;
  }

  /**
   * Nearest neighbor insertion heuristic
   */
  nnInsertion(edges) {
    const visited = new Array(this.n).fill(false);
    let result = 0.0;

    let i = 0;
    visited[i] = true;

    for (let k = 0; k < this.n - 1; k++) {
      let jbest = 0;
      let dmin = this.INFINITE;

      for (let j = 1; j < this.n; j++) {
        if (!visited[j]) {
          if (this.dist[i][j] < dmin) {
            dmin = this.dist[i][j];
            jbest = j;
          }
        }
      }

      edges[k].set(i, jbest, dmin);
      visited[jbest] = true;
      i = jbest;
      result += dmin;
    }

    edges[this.n - 1].set(i, 0, this.dist[i][0]);
    result += this.dist[i][0];
    result = result / Math.sqrt(this.n);
    return result;
  }

  /**
   * One-tree relaxation for Held-Karp bound
   */
  oneTree(pi, edgeList, degree, access) {
    for (let i = 0; i < this.n; i++) degree[i] = 0;

    // Find first edge of MST
    let n1 = 1;
    let n2 = -1;
    let dmin = this.INFINITE;

    for (let i = 2; i < this.n; i++) {
      let d;
      if (access[n1][i] === this.REQUIRED) d = -this.INFINITE;
      else if (access[n1][i] === this.EXCLUDED) d = this.INFINITE;
      else d = this.dist[n1][i] + pi[n1] + pi[i];

      if (d < dmin) {
        n2 = i;
        dmin = d;
      }
    }

    edgeList[0].set(n1, n2, this.dist[n1][n2]);
    degree[n1] = 1;
    degree[n2] = 1;

    // Find remaining edges of MST
    for (let k = 1; k < this.n - 2; k++) {
      dmin = this.INFINITE;
      for (let i = 1; i < this.n; i++) {
        if (degree[i] > 0) {
          for (let j = 1; j < this.n; j++) {
            if (degree[j] === 0) {
              let d;
              if (access[i][j] === this.REQUIRED) d = -this.INFINITE;
              else if (access[i][j] === this.EXCLUDED) d = this.INFINITE;
              else d = this.dist[i][j] + pi[i] + pi[j];

              if (d < dmin) {
                n1 = i;
                n2 = j;
                dmin = d;
              }
            }
          }
        }
      }
      degree[n1]++;
      degree[n2]++;
      edgeList[k].set(n1, n2, this.dist[n1][n2]);
    }

    // Find edges incident to node 0
    let d2min = this.INFINITE;
    dmin = this.INFINITE;
    for (let i = 1; i < this.n; i++) {
      let d;
      if (access[0][i] === this.REQUIRED) d = -this.INFINITE;
      else if (access[0][i] === this.EXCLUDED) d = this.INFINITE;
      else d = this.dist[0][i] + pi[0] + pi[i];

      if (d < dmin) {
        n2 = n1;
        n1 = i;
        d2min = dmin;
        dmin = d;
      } else if (d < d2min) {
        n2 = i;
        d2min = d;
      }
    }

    degree[0] = 2;
    edgeList[this.n - 2].set(0, n1, this.dist[0][n1]);
    edgeList[this.n - 1].set(0, n2, this.dist[0][n2]);
    degree[n1]++;
    degree[n2]++;

    let result = 0.0;
    for (let i = 0; i < this.n; i++) {
      const e = edgeList[i];
      result += e.length + pi[e.from] + pi[e.to] - 2 * pi[i];
    }
    result = result / Math.sqrt(this.n);

    return result;
  }

  /**
   * Held-Karp algorithm for lower bound
   */
  heldKarp(maxit, edgeList, degree, access) {
    const pi = new Array(this.n).fill(0.0);
    const degreeold = new Array(this.n);
    const lambda = 0.97;
    let t = 0.01 * this.oneTree(pi, edgeList, degree, access) * Math.sqrt(this.n);

    for (let k = 1; k < maxit; k++) {
      for (let i = 0; i < this.n; i++) degreeold[i] = degree[i];

      const result = this.oneTree(pi, edgeList, degree, access);

      if (result > this.bestLength) return result;

      let validTour = true;
      for (let i = 0; i < this.n; i++) {
        if (degree[i] !== 2) {
          validTour = false;
          break;
        }
      }

      if (validTour) return result;

      for (let i = 0; i < this.n; i++) {
        if (degree[i] !== 2) {
          pi[i] = pi[i] + t * (0.7 * (degree[i] - 2) + 0.3 * (degreeold[i] - 2));
        }
      }

      t = lambda * t;

      if (this.cancel) break;
    }

    return this.oneTree(pi, edgeList, degree, access);
  }

  /**
   * Strengthened Held-Karp bound using adaptive subgradient ascent
   */
  heldKarpStrengthened(maxit, edgeList, degree, access) {
    const pi = new Array(this.n).fill(0.0);
    const bestEdges = Array.from({ length: this.n }, () => new Edge(0, 0, 0.0));
    const bestDegree = new Array(this.n).fill(0);
    const sqrtN = Math.sqrt(this.n);
    const upperBound = this.bestLength * sqrtN;
    const epsilon = 1e-12;
    let bestBound = -this.INFINITE;
    let stepScale = 1.8;
    let stagnantIterations = 0;

    for (let iteration = 0; iteration < maxit; iteration++) {
      if (this.cancel) break;

      const bound = this.oneTree(pi, edgeList, degree, access);
      let normSquared = 0;
      let isTour = true;
      for (let i = 0; i < this.n; i++) {
        const deviation = degree[i] - 2;
        normSquared += deviation * deviation;
        if (deviation !== 0) isTour = false;
      }

      if (bound > bestBound + epsilon || (isTour && bound >= bestBound - epsilon)) {
        bestBound = bound;
        stagnantIterations = 0;
        for (let i = 0; i < this.n; i++) {
          bestEdges[i].set(edgeList[i].from, edgeList[i].to, edgeList[i].length);
          bestDegree[i] = degree[i];
        }
      } else {
        stagnantIterations++;
      }

      if (isTour || bestBound >= this.bestLength - epsilon || normSquared === 0) break;

      const gap = upperBound - bound * sqrtN;
      if (gap <= epsilon) break;

      const step = stepScale * gap / normSquared;
      for (let i = 0; i < this.n; i++) {
        pi[i] += step * (degree[i] - 2);
      }

      if (stagnantIterations >= Math.max(6, Math.floor(maxit / 8))) {
        stepScale *= 0.5;
        stagnantIterations = 0;
        if (stepScale < 0.1) break;
      }
    }

    for (let i = 0; i < this.n; i++) {
      edgeList[i].set(bestEdges[i].from, bestEdges[i].to, bestEdges[i].length);
      degree[i] = bestDegree[i];
    }
    return bestBound;
  }

  /**
   * Branch and bound algorithm
   */
  branchbound(edges, access, strongOneTree = false) {
    if (this.cancel) return this.bestLength;

    const degree = new Array(this.n);
    const myAccess = Array(this.n).fill(null).map(() => new Array(this.n));
    const nexc = new Array(this.n);
    const requ = new Array(this.n);

    for (let i = 0; i < this.n; i++) {
      for (let j = 0; j < this.n; j++) {
        myAccess[i][j] = access[i][j];
      }
    }

    for (let i = 0; i < this.n; i++) {
      nexc[i] = -1;
      for (let j = 0; j < this.n; j++) {
        if (myAccess[i][j] !== this.EXCLUDED) nexc[i]++;
      }

      requ[i] = 0;
      for (let j = 0; j < this.n; j++) {
        if (myAccess[i][j] === this.REQUIRED) requ[i]++;
      }
    }

    let result;
    if (this.initialBranch) {
      this.initialBranch = false;
      result = strongOneTree
        ? this.heldKarpStrengthened(16 * this.n, edges, degree, myAccess)
        : this.heldKarp(5 * this.n, edges, degree, myAccess);
    } else {
      // Update access information
      let changed = true;
      while (changed) {
        changed = false;
        for (let k = 0; k < this.n; k++) {
          if (requ[k] === 2 && nexc[k] > 2) {
            changed = true;
            for (let j = 0; j < this.n; j++) {
              if (j !== k && myAccess[k][j] === this.FREE) {
                myAccess[k][j] = this.EXCLUDED;
                myAccess[j][k] = this.EXCLUDED;
                nexc[j]--;
                nexc[k]--;
              }
            }
          } else if (requ[k] < 2 && nexc[k] === 2) {
            changed = true;
            for (let j = 0; j < this.n; j++) {
              if (j !== k && myAccess[k][j] === this.FREE) {
                myAccess[k][j] = this.REQUIRED;
                myAccess[j][k] = this.REQUIRED;
                requ[j]++;
                requ[k]++;
              }
            }
          }
        }
      }
      result = strongOneTree
        ? this.heldKarpStrengthened(6 * this.n, edges, degree, myAccess)
        : this.heldKarp(this.n, edges, degree, myAccess);
    }

    if (result >= this.bestLength) return result;

    let validTour = true;
    for (let i = 0; i < this.n; i++) {
      if (degree[i] !== 2) {
        validTour = false;
        break;
      }
    }

    if (validTour) {
      for (let i = 0; i < this.n; i++) {
        this.bestTour[i].set(edges[i].from, edges[i].to, edges[i].length);
      }
      this.bestLength = result;
      return result;
    } else {
      // Find branching node
      let k = 0;
      for (k = 0; k < this.n; k++) {
        if (degree[k] > 2) break;
      }

      // Find first free edge incident to k
      let k1 = -1;
      let kx;
      for (let i = 0; i < this.n; i++) {
        if (edges[i].hasNode(k)) {
          kx = edges[i].from === k ? edges[i].to : edges[i].from;
          if (myAccess[k][kx] === this.FREE) {
            k1 = kx;
            break;
          }
        }
      }

      // Find second free edge incident to k
      let k2 = -1;
      for (let j = 0; j < this.n; j++) {
        if (edges[j].hasNode(k)) {
          kx = edges[j].from === k ? edges[j].to : edges[j].from;
          if (myAccess[k][kx] === this.FREE && kx !== k1) {
            k2 = kx;
            break;
          }
        }
      }

      if (requ[k] === 0) {
        // Branch 1: require both edges
        myAccess[k][k1] = this.REQUIRED;
        myAccess[k1][k] = this.REQUIRED;
        myAccess[k][k2] = this.REQUIRED;
        myAccess[k2][k] = this.REQUIRED;
        this.branchbound(edges, myAccess, strongOneTree);
        myAccess[k][k1] = this.FREE;
        myAccess[k1][k] = this.FREE;
        myAccess[k][k2] = this.FREE;
        myAccess[k2][k] = this.FREE;
      }

      // Branch 2: require (k,k1), exclude (k,k2)
      myAccess[k][k1] = this.REQUIRED;
      myAccess[k1][k] = this.REQUIRED;
      myAccess[k][k2] = this.EXCLUDED;
      myAccess[k2][k] = this.EXCLUDED;
      this.branchbound(edges, myAccess, strongOneTree);
      myAccess[k][k1] = this.FREE;
      myAccess[k1][k] = this.FREE;
      myAccess[k][k2] = this.FREE;
      myAccess[k2][k] = this.FREE;

      // Branch 3: exclude (k,k1)
      myAccess[k][k1] = this.EXCLUDED;
      myAccess[k1][k] = this.EXCLUDED;
      this.branchbound(edges, myAccess, strongOneTree);
      myAccess[k][k1] = this.FREE;
      myAccess[k1][k] = this.FREE;
    }

    return result;
  }

  /**
   * Solve TSP and return tour
   */
  solve(edges, options = {}) {
    options = options || {};
    const initialTour = options.initialTour || null;
    const strongOneTree = Boolean(options.strongOneTree);
    if (initialTour || strongOneTree) this.solutionValid = false;

    if (!this.solutionValid) {
      if (initialTour) {
        if (!this.isValidTour(initialTour)) {
          throw new Error('Initial tour must be a valid Hamiltonian cycle.');
        }
        let length = 0;
        for (let i = 0; i < this.n; i++) {
          const edge = initialTour[i];
          const edgeLength = this.dist[edge.from][edge.to];
          this.bestTour[i].set(edge.from, edge.to, edgeLength);
          length += edgeLength;
        }
        this.bestLength = length / Math.sqrt(this.n);
      } else {
        this.bestLength = this.niInsertion(this.bestTour, true);
        const x = this.niInsertion(edges, false);
        if (x < this.bestLength) {
          this.bestLength = x;
          for (let i = 0; i < this.n; i++) {
            this.bestTour[i].set(edges[i].from, edges[i].to,
              this.dist[edges[i].from][edges[i].to]);
          }
        }
      }

      this.initialBranch = true;
      const access = Array(this.n).fill(null).map(() => new Array(this.n).fill(this.FREE));

      this.branchbound(edges, access, strongOneTree);

      if (!this.cancel) this.solutionValid = true;
    }

    for (let i = 0; i < this.n; i++) {
      edges[i].set(this.bestTour[i].from, this.bestTour[i].to,
        this.dist[this.bestTour[i].from][this.bestTour[i].to]);
    }

    return this.bestLength;
  }

  isValidTour(tour) {
    if (!Array.isArray(tour) || tour.length !== this.n) return false;

    const visited = new Set();
    for (let i = 0; i < this.n; i++) {
      const edge = tour[i];
      const nextEdge = tour[(i + 1) % this.n];
      if (!edge || !nextEdge || !Number.isInteger(edge.from) || !Number.isInteger(edge.to) ||
          edge.from < 0 || edge.from >= this.n || edge.to < 0 || edge.to >= this.n ||
          edge.from === edge.to || edge.to !== nextEdge.from || visited.has(edge.from)) {
        return false;
      }
      visited.add(edge.from);
    }
    return visited.size === this.n;
  }
}

