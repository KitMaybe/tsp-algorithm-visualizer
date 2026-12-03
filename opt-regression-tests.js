
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function createAlgorithm(Algorithm, points, nearest = false) {
  const algorithm = Object.create(Algorithm.prototype);
  const distance = (a, b) => Math.hypot(
    points[a][0] - points[b][0], points[a][1] - points[b][1]
  );
  algorithm.n = points.length;
  algorithm.nConnection = 0;
  algorithm.connection = points.map(() => new Edge(0, 0, 0));
  algorithm.tsp = {
    distance,
    nnInsertion(edges) {
      const remaining = new Set(points.map((_, i) => i).slice(1));
      let from = 0;
      for (let i = 0; i < points.length - 1; i++) {
        const to = [...remaining].reduce((best, node) =>
          distance(from, node) < distance(from, best) ? node : best);
        edges[i].set(from, to, distance(from, to));
        remaining.delete(to);
        from = to;
      }
      edges[points.length - 1].set(from, 0, distance(from, 0));
    }
  };
  algorithm.canvas = {
    draws: 0,
    drawLink() { this.draws++; },
    markNode() {},
    eraseAllLinks() {}
  };
  algorithm.randomStart = !nearest;
  algorithm.randomCheckbox = !nearest;
  algorithm.select = false;
  algorithm.first2opt = true;
  return algorithm;
}

function assertTour(algorithm) {
  const edges = algorithm.connection;
  assert(new Set(edges.map(edge => edge.from)).size === algorithm.n, 'Tour must visit each node once');
  for (let i = 0; i < algorithm.n; i++) {
    const edge = edges[i];
    assert(edge.to === edges[(i + 1) % algorithm.n].from, 'Tour edges must form a cycle');
    assert(Math.abs(edge.length - algorithm.tsp.distance(edge.from, edge.to)) < 1e-10,
      'Edge length must match its endpoints');
  }
}

async function runOptRegressionTests() {
  const points = [
    [0, 0], [1, 1], [0, 1], [1, 0], [0.2, 0.7],
    [0.8, 0.3], [0.4, 0.9], [0.7, 0.8], [0.1, 0.4], [0.6, 0.1]
  ];
  const results = [];

  for (const Algorithm of [TSP2OptAlgorithm, TSP3OptAlgorithm]) {
    for (const nearest of [false, true]) {
      const algorithm = createAlgorithm(Algorithm, points, nearest);
      assert(await algorithm.runStep(), 'Initial tour should allow another step');
      assert(algorithm.canvas.draws >= points.length, 'Initial tour must be drawn');
      assertTour(algorithm);
      const initialLength = algorithm.getTourLength();
      let previousLength = initialLength;
      let finished = false;
      for (let step = 0; step < 500; step++) {
        const continuing = await algorithm.runStep();
        assertTour(algorithm);
        const length = algorithm.getTourLength();
        assert(length <= previousLength + 1e-10, 'A step must not increase tour length');
        previousLength = length;
        if (!continuing) {
          finished = true;
          break;
        }
      }
      assert(finished, 'Algorithm must terminate');
      if (!nearest) assert(previousLength < initialLength - 1e-8, 'Crossing tour should improve');
      for (let i = 0; i < algorithm.n - 2; i++) {
        for (let j = i + 2; j < algorithm.n; j++) {
          if (i === 0 && j === algorithm.n - 1) continue;
          const a = algorithm.connection[i];
          const b = algorithm.connection[j];
          assert(a.length + b.length <= algorithm.tsp.distance(a.from, b.from) +
            algorithm.tsp.distance(a.to, b.to) + 1e-10, 'Finished tour must be 2-opt optimal');
        }
      }
      if (Algorithm === TSP3OptAlgorithm) {
        for (let i = 0; i < algorithm.n - 4; i++) {
          for (let j = i + 2; j < algorithm.n - 2; j++) {
            for (let k = j + 2; k < algorithm.n; k++) {
              if (i === 0 && k === algorithm.n - 1) continue;
              const [a, b, c] = [algorithm.connection[i], algorithm.connection[j], algorithm.connection[k]];
              const d = algorithm.tsp.distance;
              const oldLength = a.length + b.length + c.length;
              const alternatives = [
                d(a.from, b.from) + d(a.to, c.from) + d(b.to, c.to),
                d(a.from, b.to) + d(a.to, c.to) + d(b.from, c.from),
                d(a.from, b.to) + d(a.to, c.from) + d(b.from, c.to),
                d(a.from, c.from) + d(a.to, b.to) + d(b.from, c.to)
              ];
              assert(alternatives.every(length => oldLength <= length + 1e-10),
                'Finished tour must be 3-opt optimal');
            }
          }
        }
      }
      results.push(`${Algorithm.name}: ${nearest ? 'nearest' : 'random'} passed`);
    }
  }

  for (let op = 1; op <= 4; op++) {
    const algorithm = createAlgorithm(TSP3OptAlgorithm, points);
    await algorithm.runStep();
    const before = algorithm.connection.map(edge => edge.clone());
    const [a, b, c] = [before[1], before[4], before[7]];
    const d = algorithm.tsp.distance;
    const expected = [
      d(a.from, b.from) + d(a.to, c.from) + d(b.to, c.to),
      d(a.from, b.to) + d(a.to, c.to) + d(b.from, c.from),
      d(a.from, b.to) + d(a.to, c.from) + d(b.from, c.to),
      d(a.from, c.from) + d(a.to, b.to) + d(b.from, c.to)
    ][op - 1];
    const originalLength = algorithm.getTourLength();
    algorithm.apply3Opt(1, 4, 7, op);
    assertTour(algorithm);
    assert(Math.abs(algorithm.getTourLength() -
      (originalLength + (-a.length - b.length - c.length + expected) / Math.sqrt(algorithm.n))) < 1e-10,
      `3-opt case ${op} must match its evaluated move`);
    results.push(`3-opt case ${op} passed`);
  }

  for (const points of [
    [[0, 0], [1, 0], [1, 1], [0, 1]],
    [[0.08, 0.1], [0.86, 0.15], [0.91, 0.8], [0.12, 0.91], [0.33, 0.54], [0.7, 0.45]]
  ]) {
    const n = points.length;
    const tsp = new TSPInstance(n, 0);
    tsp.x = points.map(point => point[0]);
    tsp.y = points.map(point => point[1]);
    tsp.dist = points.map((a, i) => points.map((b, j) =>
      i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
    const solver = createAlgorithm(TSP2OptAlgorithm, points);
    solver.tsp = tsp;
    solver.canvas.markAllNodes = () => {};
    await solver.runStep();
    const expectedInitial = solver.connection.reduce((sum, edge) => sum + edge.length, 0) / Math.sqrt(n);
    assert(Math.abs(solver.getTourLength() - expectedInitial) < 1e-10,
      'Tour length must use the same normalization as the optimal solution');

    const optimum = await solver.solve();
    const renderedLength = solver.connection.reduce((sum, edge) => sum + edge.length, 0) / Math.sqrt(n);
    assert(Math.abs(optimum - renderedLength) < 1e-10, 'Optimal length must match the displayed edges');
    assert(Math.abs(solver.getTourLength() - optimum) < 1e-10,
      'Optimal and algorithm tour lengths must be comparable');

    const cache = new Map();
    function shortest(node, remaining) {
      if (!remaining) return tsp.distance(node, 0);
      const key = `${node},${remaining}`;
      if (cache.has(key)) return cache.get(key);
      let best = Infinity;
      for (let i = 1; i < n; i++) {
        if (remaining & (1 << i)) {
          best = Math.min(best, tsp.distance(node, i) + shortest(i, remaining & ~(1 << i)));
        }
      }
      cache.set(key, best);
      return best;
    }
    const expectedOptimal = shortest(0, ((1 << n) - 1) & ~1) / Math.sqrt(n);
    assert(Math.abs(optimum - expectedOptimal) < 1e-10, 'Optimal length must match exhaustive search');
    assert(Math.abs(await solver.solve() - optimum) < 1e-10, 'Cached optimal length must remain consistent');
    results.push(`${n}-node optimal and displayed lengths passed`);
  }
  return results;
}
