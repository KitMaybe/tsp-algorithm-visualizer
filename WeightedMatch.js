/**
 * Minimum-weight perfect matching for a complete graph.
 * Based on the Gabow/Edmonds implementation in WeightedMatch.java by Peter Cappello.
 */
class WeightedMatch {
  constructor(costs) {
    this.costs = costs;
    this.lastEdge = new Array(3).fill(0);
  }

  weightedMatch(minimizeWeight = true) {
    this.input(this.costs);
    this.initialize(this.costs, minimizeWeight);

    while (true) {
      this.delta = 0;
      for (this.v = 1; this.v <= this.V; this.v++) {
        if (this.mate[this.v] === this.dummyEdge) {
          this.pointer(this.dummyVertex, this.v, this.dummyEdge);
        }
      }

      while (true) {
        this.i = 1;
        for (let j = 2; j <= this.V; j++) {
          if (this.nextDelta[this.i] > this.nextDelta[j]) this.i = j;
        }
        this.delta = this.nextDelta[this.i];
        if (this.delta === this.lastDelta) {
          this.setBounds();
          this.unpairAll();
          for (this.i = 1; this.i <= this.V; this.i++) {
            this.mate[this.i] = this.end[this.mate[this.i]];
            if (this.mate[this.i] === this.dummyVertex) this.mate[this.i] = 0;
          }
          return this.mate;
        }
        this.v = this.base[this.i];
        if (this.link[this.v] >= 0) {
          if (this.pair()) break;
        } else {
          const w = this.bmate(this.v);
          if (this.link[w] < 0) this.pointer(this.v, w, this.oppEdge(this.nextEdge[this.i]));
          else this.unpair(this.v, w);
        }
      }
      this.lastDelta -= this.delta;
      this.setBounds();
      const g = this.oppEdge(this.e);
      this.rematch(this.bend(this.e), g);
      this.rematch(this.bend(g), this.e);
    }
  }

  bend(e) { return this.base[this.end[e]]; }
  blink(v) { return this.base[this.end[this.link[v]]]; }
  bmate(v) { return this.base[this.end[this.mate[v]]]; }
  oppEdge(e) { return (e - this.V) % 2 === 0 ? e - 1 : e + 1; }
  slack(e) { return this.y[this.end[e]] + this.y[this.end[this.oppEdge(e)]] - this.weight[e]; }

  input(costs) {
    this.V = costs.length;
    this.E = this.V * (this.V - 1) / 2;
    const size = this.V + 2 * this.E + 2;
    this.a = new Array(size).fill(0);
    this.end = new Array(size).fill(0);
    this.weight = new Array(size).fill(0);
  }

  initialize(costs, minimizeWeight) {
    this.setUp(costs);
    this.dummyVertex = this.V + 1;
    this.dummyEdge = this.V + 2 * this.E + 1;
    this.end[this.dummyEdge] = this.dummyVertex;

    let maxWeight = -Infinity;
    let minWeight = Infinity;
    for (let i = 0; i < this.V; i++) {
      for (let j = i + 1; j < this.V; j++) {
        const cost = 2 * costs[i][j];
        maxWeight = Math.max(maxWeight, cost);
        minWeight = Math.min(minWeight, cost);
      }
    }
    if (minimizeWeight) {
      if (this.V % 2 !== 0) throw new Error('完全マッチングには偶数個の頂点が必要です。');
      maxWeight += 2;
      for (let i = this.V + 1; i <= this.V + 2 * this.E; i++) {
        this.weight[i] = maxWeight - this.weight[i];
      }
      maxWeight -= minWeight;
    }
    this.lastDelta = Math.trunc(maxWeight / 2);

    const size = this.V + 2;
    this.mate = new Array(size).fill(0);
    this.link = new Array(size).fill(0);
    this.base = new Array(size).fill(0);
    this.nextVertex = new Array(size).fill(0);
    this.lastVertex = new Array(size).fill(0);
    this.y = new Array(size).fill(0);
    this.nextDelta = new Array(size).fill(0);
    this.nextEdge = new Array(size).fill(0);
    this.nextPair = new Array(this.V + 2 * this.E + 2).fill(0);
    for (this.i = 1; this.i <= this.V + 1; this.i++) {
      this.mate[this.i] = this.nextEdge[this.i] = this.dummyEdge;
      this.nextVertex[this.i] = 0;
      this.link[this.i] = -this.dummyEdge;
      this.base[this.i] = this.lastVertex[this.i] = this.i;
      this.y[this.i] = this.nextDelta[this.i] = this.lastDelta;
    }
  }

  setUp(costs) {
    let currentEdge = this.V + 2;
    for (let i = this.V; i >= 1; i--) {
      for (let j = i - 1; j >= 1; j--) {
        const cost = 2 * costs[i - 1][j - 1];
        this.weight[currentEdge - 1] = this.weight[currentEdge] = cost;
        this.end[currentEdge - 1] = i;
        this.end[currentEdge] = j;
        this.a[currentEdge] = this.a[i];
        this.a[i] = currentEdge;
        this.a[currentEdge - 1] = this.a[j];
        this.a[j] = currentEdge - 1;
        currentEdge += 2;
      }
    }
  }

  insertPair() {
    const deltaE = Math.trunc(this.slack(this.e) / 2);
    this.nextPoint = this.nextPair[this.pairPoint];
    for (; this.end[this.nextPoint] < this.neighbor; this.nextPoint = this.nextPair[this.nextPoint]) {
      this.pairPoint = this.nextPoint;
    }
    if (this.end[this.nextPoint] === this.neighbor) {
      if (deltaE >= Math.trunc(this.slack(this.nextPoint) / 2)) return;
      this.nextPoint = this.nextPair[this.nextPoint];
    }
    this.nextPair[this.pairPoint] = this.e;
    this.pairPoint = this.e;
    this.nextPair[this.e] = this.nextPoint;
    if (this.nextDelta[this.newBase] > deltaE) this.nextDelta[this.newBase] = deltaE;
  }

  linkPath(e) {
    for (this.v = this.bend(e); this.v !== this.newBase; this.v = this.bend(e)) {
      const u = this.bmate(this.v);
      this.link[u] = this.oppEdge(e);
      this.nextVertex[this.newLast] = this.v;
      this.nextVertex[this.lastVertex[this.v]] = u;
      this.newLast = this.lastVertex[u];
      this.i = this.v;
      do {
        this.base[this.i] = this.newBase;
        this.i = this.nextVertex[this.i];
      } while (this.i !== this.dummyVertex);
      e = this.link[this.v];
    }
  }

  mergePairs(v) {
    this.nextDelta[v] = this.lastDelta;
    this.pairPoint = this.dummyEdge;
    for (this.f = this.nextEdge[v]; this.f !== this.dummyEdge;) {
      this.e = this.f;
      this.neighbor = this.end[this.e];
      this.f = this.nextPair[this.f];
      if (this.base[this.neighbor] !== this.newBase) this.insertPair();
    }
  }

  pair() {
    this.e = this.nextEdge[this.v];
    while (this.slack(this.e) !== 2 * this.delta) this.e = this.nextPair[this.e];
    let w = this.bend(this.e);
    this.link[this.bmate(w)] = -this.e;
    let u = this.bmate(this.v);
    while (this.link[u] !== -this.e) {
      this.link[u] = -this.e;
      if (this.mate[w] !== this.dummyEdge) {
        const temp = this.v;
        this.v = w;
        w = temp;
      }
      this.v = this.blink(this.v);
      u = this.bmate(this.v);
    }
    if (u === this.dummyVertex && this.v !== w) return true;
    this.newLast = this.newBase = this.v;
    this.oldFirst = this.nextVertex[this.v];
    this.linkPath(this.e);
    this.linkPath(this.oppEdge(this.e));
    this.nextVertex[this.newLast] = this.oldFirst;
    if (this.lastVertex[this.newBase] === this.newBase) this.lastVertex[this.newBase] = this.newLast;
    this.nextPair[this.dummyEdge] = this.dummyEdge;
    this.mergePairs(this.newBase);
    this.i = this.nextVertex[this.newBase];
    do {
      this.mergePairs(this.i);
      this.i = this.nextVertex[this.lastVertex[this.i]];
      this.scan(this.i, 2 * this.delta - this.slack(this.mate[this.i]));
      this.i = this.nextVertex[this.lastVertex[this.i]];
    } while (this.i !== this.oldFirst);
    return false;
  }

  pointer(u, v, e) {
    this.link[u] = -this.dummyEdge;
    this.nextVertex[this.lastVertex[u]] = this.nextVertex[this.lastVertex[v]] = this.dummyVertex;
    let i;
    let del;
    if (this.lastVertex[u] !== u) {
      i = this.mate[this.nextVertex[u]];
      del = Math.trunc(-this.slack(i) / 2);
    } else {
      del = this.lastDelta;
    }
    for (i = u; i !== this.dummyVertex; i = this.nextVertex[i]) {
      this.y[i] += del;
      this.nextDelta[i] += del;
    }
    if (this.link[v] < 0) {
      this.link[v] = e;
      this.nextPair[this.dummyEdge] = this.dummyEdge;
      this.scan(v, this.delta);
    } else {
      this.link[v] = e;
    }
  }

  rematch(firstMate, e) {
    this.mate[firstMate] = e;
    this.nextE = -this.link[firstMate];
    while (this.nextE !== this.dummyEdge) {
      e = this.nextE;
      this.f = this.oppEdge(e);
      firstMate = this.bend(e);
      this.secondMate = this.bend(this.f);
      this.nextE = -this.link[firstMate];
      this.link[firstMate] = -this.mate[this.secondMate];
      this.link[this.secondMate] = -this.mate[firstMate];
      this.mate[firstMate] = this.f;
      this.mate[this.secondMate] = e;
    }
  }

  scan(x, del) {
    this.newBase = this.base[x];
    this.stopScan = this.nextVertex[this.lastVertex[x]];
    for (; x !== this.stopScan; x = this.nextVertex[x]) {
      this.y[x] += del;
      this.nextDelta[x] = this.lastDelta;
      this.pairPoint = this.dummyEdge;
      for (this.e = this.a[x]; this.e !== 0; this.e = this.a[this.e]) {
        this.neighbor = this.end[this.e];
        const u = this.base[this.neighbor];
        if (this.link[u] < 0) {
          if (this.link[this.bmate(u)] < 0 || this.lastVertex[u] !== u) {
            const delE = this.slack(this.e);
            if (this.nextDelta[this.neighbor] > delE) {
              this.nextDelta[this.neighbor] = delE;
              this.nextEdge[this.neighbor] = this.e;
            }
          }
        } else if (u !== this.newBase) {
          this.insertPair();
        }
      }
    }
    this.nextEdge[this.newBase] = this.nextPair[this.dummyEdge];
  }

  setBounds() {
    for (this.v = 1; this.v <= this.V; this.v++) {
      if (this.link[this.v] < 0 || this.base[this.v] !== this.v) {
        this.nextDelta[this.v] = this.lastDelta;
        continue;
      }
      this.link[this.v] = -this.link[this.v];
      this.i = this.v;
      while (this.i !== this.dummyVertex) {
        this.y[this.i] -= this.delta;
        this.i = this.nextVertex[this.i];
      }
      this.f = this.mate[this.v];
      if (this.f !== this.dummyEdge) {
        this.i = this.bend(this.f);
        const del = this.slack(this.f);
        while (this.i !== this.dummyVertex) {
          this.y[this.i] -= del;
          this.i = this.nextVertex[this.i];
        }
      }
      this.nextDelta[this.v] = this.lastDelta;
    }
  }

  unlink(oldBase) {
    this.i = this.newBase = this.nextVertex[oldBase];
    this.nextBase = this.nextVertex[this.lastVertex[this.newBase]];
    this.e = this.link[this.nextBase];
    for (let j = 1; j <= 2; j++) {
      do {
        this.nxtEdge = this.oppEdge(this.link[this.newBase]);
        for (let k = 1; k <= 2; k++) {
          this.link[this.newBase] = -this.link[this.newBase];
          do {
            this.base[this.i] = this.newBase;
            this.i = this.nextVertex[this.i];
          } while (this.i !== this.nextBase);
          this.newBase = this.nextBase;
          this.nextBase = this.nextVertex[this.lastVertex[this.newBase]];
        }
      } while (this.link[this.nextBase] === this.nxtEdge);
      if (j === 1) {
        this.lastEdge[1] = this.nxtEdge;
        this.nxtEdge = this.oppEdge(this.e);
        if (this.link[this.nextBase] === this.nxtEdge) continue;
      }
      break;
    }
    this.lastEdge[2] = this.nxtEdge;
    if (this.base[this.lastVertex[oldBase]] === oldBase) {
      this.nextVertex[oldBase] = this.newBase;
    } else {
      this.nextVertex[oldBase] = this.dummyVertex;
      this.lastVertex[oldBase] = oldBase;
    }
  }

  unpair(oldBase, oldMate) {
    this.unlink(oldBase);
    const newbase = this.bmate(oldMate);
    if (newbase !== oldBase) {
      this.link[oldBase] = -this.dummyEdge;
      this.rematch(newbase, this.mate[oldBase]);
      this.link[this.secondMate] = this.f === this.lastEdge[1] ? -this.lastEdge[2] : -this.lastEdge[1];
    }
    let e = this.link[oldMate];
    let u = this.bend(this.oppEdge(e));
    if (u === newbase) {
      this.pointer(newbase, oldMate, e);
      return;
    }
    this.link[this.bmate(u)] = -e;
    do {
      e = -this.link[u];
      this.v = this.bmate(u);
      this.pointer(u, this.v, -this.link[this.v]);
      u = this.bend(e);
    } while (u !== newbase);
    this.pointer(newbase, oldMate, this.oppEdge(e));
  }

  unpairAll() {
    for (this.v = 1; this.v <= this.V; this.v++) {
      if (this.base[this.v] !== this.v || this.lastVertex[this.v] === this.v) continue;
      this.nextU = this.v;
      this.nextVertex[this.lastVertex[this.nextU]] = this.dummyVertex;
      while (true) {
        const u = this.nextU;
        this.nextU = this.nextVertex[this.nextU];
        this.unlink(u);
        if (this.lastVertex[u] !== u) {
          this.f = this.lastEdge[2] === this.oppEdge(this.e) ? this.lastEdge[1] : this.lastEdge[2];
          this.nextVertex[this.lastVertex[this.bend(this.f)]] = u;
        }
        this.newBase = this.bmate(this.bmate(u));
        if (this.newBase !== this.dummyVertex && this.newBase !== u) {
          this.link[u] = -this.dummyEdge;
          this.rematch(this.newBase, this.mate[u]);
        }
        while (this.lastVertex[this.nextU] === this.nextU && this.nextU !== this.dummyVertex) {
          this.nextU = this.nextVertex[this.nextU];
        }
        if (this.lastVertex[this.nextU] === this.nextU && this.nextU === this.dummyVertex) break;
      }
    }
  }
}
