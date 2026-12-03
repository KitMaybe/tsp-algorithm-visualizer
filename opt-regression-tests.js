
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

  const branchPoints = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const branchTsp = new TSPInstance(branchPoints.length, 0);
  branchTsp.x = branchPoints.map(point => point[0]);
  branchTsp.y = branchPoints.map(point => point[1]);
  branchTsp.dist = branchPoints.map((a, i) => branchPoints.map((b, j) =>
    i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
  const branchbound = Object.create(TSPBranchBoundAlgorithm.prototype);
  branchbound.n = branchPoints.length;
  branchbound.tsp = branchTsp;
  branchbound.canvas = { drawLink() {}, markNode() {}, eraseAllLinks() {} };
  branchbound.connection = [];
  branchbound.nConnection = 0;
  branchbound.solved = false;
  branchbound.status = '';
  assert(await branchbound.runStep() === false, 'Branch-and-bound should finish in one step');
  assert(branchbound.solved, 'Branch-and-bound should mark the exact solve as complete');
  assertTour(branchbound);
  assert(Math.abs(branchbound.getTourLength() - 2) < 1e-10,
    'Branch-and-bound must display the exact square-tour length');
  assert(branchbound.getResultLabel() === '最適ツアーの長さ',
    'Branch-and-bound must label its result as optimal');
  results.push('branch-and-bound exact solve passed');

  const crossingPoints = [[0, 0], [1, 1], [0, 1], [1, 0]];
  const combinedTsp = new TSPInstance(crossingPoints.length, 0);
  combinedTsp.x = crossingPoints.map(point => point[0]);
  combinedTsp.y = crossingPoints.map(point => point[1]);
  combinedTsp.dist = crossingPoints.map((a, i) => crossingPoints.map((b, j) =>
    i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
  const testCanvas = Object.create(TSPCanvas.prototype);
  testCanvas.drawLink = () => {};
  testCanvas.markNode = () => {};
  testCanvas.markAllNodes = () => {};
  testCanvas.eraseAllLinks = () => {};

  const initialUpperBound = (2 * Math.SQRT2 + 2) / Math.sqrt(crossingPoints.length);
  let receivedImprovedTour = false;
  const solveWithOptions = combinedTsp.solve.bind(combinedTsp);
  combinedTsp.solve = (edges, options) => {
    assert(options.strongOneTree, 'Combined solver must enable the strengthened 1-tree bound');
    assert(combinedTsp.isValidTour(options.initialTour),
      'Combined solver must pass a valid 2-opt+LK tour as the initial upper bound');
    const upperBound = options.initialTour.reduce((sum, edge) =>
      sum + combinedTsp.distance(edge.from, edge.to), 0) / Math.sqrt(combinedTsp.n);
    assert(upperBound < initialUpperBound - 1e-12,
      '2-opt+LK must improve the initial crossing tour before exact search');
    receivedImprovedTour = true;
    return solveWithOptions(edges, options);
  };

  const combined = new TSP2OptLKBranchBoundAlgorithm(testCanvas);
  combined.n = crossingPoints.length;
  combined.tsp = combinedTsp;
  combined.reset();
  let steps = 0;
  while (await combined.runStep()) {
    steps++;
    assert(steps < 1000, 'Combined solver should reach branch-and-bound');
  }
  assert(receivedImprovedTour, 'Combined solver must invoke exact search with its heuristic tour');
  assert(combined.solved, 'Combined solver must complete the exact search');
  assert(Math.abs(combined.getTourLength() - 2) < 1e-10,
    'Combined solver must return the exact square-tour length');
  results.push('2-opt+LK initial bound and strengthened branch-and-bound passed');

  const improvedPoints = [
    [0.990527356043458, 0.7833862097468227], [0.16684680292382836, 0.9107047582510859],
    [0.07379586156457663, 0.2925387497525662], [0.29849986312910914, 0.7207429532427341],
    [0.9003143347799778, 0.9541676153894514], [0.08607409941032529, 0.7263889445457608],
    [0.793988005258143, 0.120520283235237], [0.26052010571584105, 0.46503463317640126],
    [0.008855922147631645, 0.13988075940869749], [0.2571227350272238, 0.45658916258253157],
    [0.3119156612083316, 0.6520407709758729]
  ];
  const improvedTsp = new TSPInstance(improvedPoints.length, 0);
  improvedTsp.x = improvedPoints.map(point => point[0]);
  improvedTsp.y = improvedPoints.map(point => point[1]);
  improvedTsp.dist = improvedPoints.map((a, i) => improvedPoints.map((b, j) =>
    i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
  const visibleEdges = new Map();
  const edgeKey = (from, to) => `${Math.min(from, to)}:${Math.max(from, to)}`;
  testCanvas.eraseAllLinks = () => visibleEdges.clear();
  testCanvas.drawLink = (from, to, color) => visibleEdges.set(edgeKey(from, to), color);
  const improved = new TSP2OptLKBranchBoundAlgorithm(testCanvas);
  improved.n = improvedPoints.length;
  improved.tsp = improvedTsp;
  improved.reset();
  steps = 0;
  while (improved.phase !== 'branchbound') {
    assert(await improved.runStep(), 'Heuristic phases must reach branch-and-bound');
    assert(++steps < 1000, 'Heuristic phases should terminate');
  }
  const heuristicLength = improved.getTourLength();
  assert(await improved.runStep() === false, 'Exact search should complete');
  assert(improved.getTourLength() < heuristicLength - 1e-8,
    'Exact search must improve the heuristic tour in this case');
  const resultEdges = new Set(improved.connection.map(edge => edgeKey(edge.from, edge.to)));
  assert(visibleEdges.size === improved.n && resultEdges.size === improved.n &&
    [...resultEdges].every(key => visibleEdges.get(key) === '#0000ff'),
    'The canvas must show only the final exact tour');
  results.push('exact tour replaces the heuristic tour on the canvas');

  const strongPoints = [
    [0.08, 0.1], [0.86, 0.15], [0.91, 0.8],
    [0.12, 0.91], [0.33, 0.54], [0.7, 0.45]
  ];
  const strongTsp = new TSPInstance(strongPoints.length, 0);
  strongTsp.x = strongPoints.map(point => point[0]);
  strongTsp.y = strongPoints.map(point => point[1]);
  strongTsp.dist = strongPoints.map((a, i) => strongPoints.map((b, j) =>
    i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
  const strongInitialTour = strongPoints.map((_, i) => {
    const to = (i + 1) % strongPoints.length;
    return new Edge(i, to, strongTsp.distance(i, to));
  });
  const strongInitialLength = strongInitialTour.reduce((sum, edge) => sum + edge.length, 0) /
    Math.sqrt(strongPoints.length);
  let exactRawLength = Infinity;
  const visit = (node, visited, length) => {
    if (visited.size === strongPoints.length) {
      exactRawLength = Math.min(exactRawLength, length + strongTsp.distance(node, 0));
      return;
    }
    for (let next = 1; next < strongPoints.length; next++) {
      if (!visited.has(next)) {
        visited.add(next);
        visit(next, visited, length + strongTsp.distance(node, next));
        visited.delete(next);
      }
    }
  };
  visit(0, new Set([0]), 0);
  let initialBoundPreserved = false;
  let rootStrongBound = null;
  const originalBranchBound = strongTsp.branchbound.bind(strongTsp);
  strongTsp.branchbound = (edges, access, strongOneTree) => {
    if (strongTsp.initialBranch) {
      initialBoundPreserved = Math.abs(strongTsp.bestLength - strongInitialLength) < 1e-10;
    }
    return originalBranchBound(edges, access, strongOneTree);
  };
  const originalStrengthenedBound = strongTsp.heldKarpStrengthened.bind(strongTsp);
  strongTsp.heldKarpStrengthened = (...args) => {
    const bound = originalStrengthenedBound(...args);
    if (rootStrongBound === null) rootStrongBound = bound;
    return bound;
  };
  const strongEdges = Array.from({ length: strongPoints.length }, () => new Edge(0, 0, 0));
  const strongLength = strongTsp.solve(strongEdges, {
    initialTour: strongInitialTour,
    strongOneTree: true
  });
  const exactLength = exactRawLength / Math.sqrt(strongPoints.length);
  assert(initialBoundPreserved, 'The supplied tour length must seed the branch-and-bound upper bound');
  assert(rootStrongBound <= exactLength + 1e-10,
    'Strengthened 1-tree bound must not exceed the exact tour length');
  assert(Math.abs(strongLength - exactLength) < 1e-10,
    'Strengthened branch-and-bound must match exhaustive search');
  results.push('strengthened 1-tree bound and six-node exact search passed');

  return results;
}
