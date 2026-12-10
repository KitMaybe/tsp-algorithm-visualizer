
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

  const switchCanvas = Object.create(TSPCanvas.prototype);
  switchCanvas.showNodes = problem => { switchCanvas.problem = problem; };
  switchCanvas.eraseAllLinks = () => {};
  switchCanvas.markAllNodes = () => {};
  switchCanvas.drawLink = () => {};
  switchCanvas.markNode = () => {};
  const switchProblem = new TSPInstance(4, 0);
  const originalCoordinates = JSON.stringify([switchProblem.x, switchProblem.y, switchProblem.dist]);
  const firstAlgorithm = new TSP2OptAlgorithm(switchCanvas).setProblem(switchProblem);
  await firstAlgorithm.runFast();
  switchProblem.solutionValid = true;
  switchProblem.cancel = true;
  const secondAlgorithm = new TSPBranchBoundAlgorithm(switchCanvas).setProblem(switchProblem);
  assert(secondAlgorithm.tsp === switchProblem && switchCanvas.problem === switchProblem &&
    JSON.stringify([switchProblem.x, switchProblem.y, switchProblem.dist]) === originalCoordinates,
    'Switching algorithms must preserve the problem coordinates and distances');
  assert(secondAlgorithm.runnable && secondAlgorithm.nConnection === 0 &&
    secondAlgorithm.calculationTimeMs === 0 && !switchProblem.solutionValid && !switchProblem.cancel,
    'Switching algorithms must reset execution and the exact-solver cache');
  await secondAlgorithm.runFast();
  assert(secondAlgorithm.nConnection === switchProblem.n && secondAlgorithm.getTourLength() > 0 &&
    switchProblem.solutionValid,
    'The newly selected exact solver must run on the preserved problem');
  firstAlgorithm.setProblem(switchProblem);
  assert(firstAlgorithm.runnable && firstAlgorithm.nConnection === 0 && firstAlgorithm.calculationTimeMs === 0,
    'Returning to an earlier algorithm must start it again on the current problem');
  results.push('algorithm switch preserves the problem and resets solver state');

  const fastProbe = Object.create(TSPAlgorithm.prototype);
  fastProbe.runnable = true;
  fastProbe.calculationTimeMs = 100;
  fastProbe.animationSpeed = 60000;
  let probeSteps = 0;
  fastProbe.runStep = async () => {
    const until = performance.now() + 3;
    while (performance.now() < until) {}
    return ++probeSteps < 3;
  };
  const originalTimeout = window.setTimeout;
  try {
    window.setTimeout = () => { throw new Error('Fast run must not wait for animation'); };
    await fastProbe.runFast();
  } finally {
    window.setTimeout = originalTimeout;
  }
  assert(probeSteps === 3 && !fastProbe.runnable && !fastProbe.running,
    'Fast run must finish all steps without animation waits');
  assert(fastProbe.calculationTimeMs >= 109,
    'Fast run must continuously add elapsed execution time to previous calculation time');

  const fastOpt = createAlgorithm(TSP2OptAlgorithm, points);
  const steppedOpt = createAlgorithm(TSP2OptAlgorithm, points);
  fastOpt.runnable = true;
  fastOpt.calculationTimeMs = 0;
  await fastOpt.runStep();
  await steppedOpt.runStep();
  await fastOpt.runFast();
  while (await steppedOpt.runStep()) {}
  assertTour(fastOpt);
  assert(Math.abs(fastOpt.getTourLength() - steppedOpt.getTourLength()) < 1e-10,
    'Fast run must resume the current tour and match ordinary steps');
  results.push('fast execution and continuous timing passed');

  const fastNearest = createAlgorithm(TSPNearestNeighborAlgorithm, points);
  fastNearest.visited = new Array(points.length).fill(false);
  fastNearest.currentNode = 0;
  fastNearest.runnable = true;
  fastNearest.calculationTimeMs = 0;
  await fastNearest.runFast();
  assertTour(fastNearest);
  assert(!fastNearest.runnable, 'Nearest-neighbor fast run must finish');
  results.push('nearest-neighbor fast execution passed');

  const benchmarkPoints = [[0, 0], [1, 1], [0, 1], [1, 0]];
  const benchmarkSource = new TSPInstance(benchmarkPoints.length, 0);
  benchmarkSource.x = benchmarkPoints.map(point => point[0]);
  benchmarkSource.y = benchmarkPoints.map(point => point[1]);
  benchmarkSource.dist = benchmarkPoints.map((a, i) => benchmarkPoints.map((b, j) =>
    i === j ? 10 : Math.hypot(a[0] - b[0], a[1] - b[1])));
  benchmarkSource.cancel = true;
  benchmarkSource.solutionValid = true;
  benchmarkSource.bestLength = 123;
  const benchmarkCanvas = Object.create(TSPCanvas.prototype);
  benchmarkCanvas.eraseAllLinks = () => {};
  benchmarkCanvas.markAllNodes = () => {};
  benchmarkCanvas.drawLink = () => {};
  benchmarkCanvas.markNode = () => {};
  const benchmarkOpt = await runBenchmarkAlgorithm(TSP2OptAlgorithm, benchmarkSource, benchmarkCanvas, true);
  const benchmarkExact = await runBenchmarkAlgorithm(TSPBranchBoundAlgorithm, benchmarkSource, benchmarkCanvas, true);
  assert(Math.abs(benchmarkOpt.length - 2) < 1e-10 && Math.abs(benchmarkExact.length - 2) < 1e-10,
    'Benchmark must use the same coordinates and independently compute the exact solution');
  assert(benchmarkOpt.timeMs >= 0 && benchmarkExact.timeMs >= 0,
    'Benchmark must report calculation times');
  assert(benchmarkSource.solutionValid && benchmarkSource.cancel && benchmarkSource.bestLength === 123,
    'Benchmark must not modify or reuse the original problem solver state');
  let observedInitialTour;
  class BenchmarkProbe extends TSPAlgorithm {
    setRandomStart(randomStart) { observedInitialTour = randomStart; }
    async runStep() {
      this.tsp.x[0] = 100;
      this.tsp.dist[0][1] = 100;
      for (let i = 0; i < this.n; i++) this.connection[i].set(i, (i + 1) % this.n, 1);
      this.nConnection = this.n;
      return false;
    }
  }
  await runBenchmarkAlgorithm(BenchmarkProbe, benchmarkSource, benchmarkCanvas, false);
  assert(observedInitialTour === false, 'Benchmark must pass the selected initial tour setting');
  assert(benchmarkSource.x[0] === 0 && benchmarkSource.dist[0][1] === Math.SQRT2,
    'Benchmark must copy coordinates and distance rows');
  class InvalidBenchmarkProbe extends TSPAlgorithm {
    async runStep() { return false; }
  }
  let rejectedInvalidTour = false;
  try {
    await runBenchmarkAlgorithm(InvalidBenchmarkProbe, benchmarkSource, benchmarkCanvas, false);
  } catch (error) {
    rejectedInvalidTour = /巡回路/.test(error.message);
  }
  assert(rejectedInvalidTour, 'Benchmark must report an invalid tour as an error');
  results.push('benchmark isolates solver state and uses the same problem');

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

  for (const heldKarpPoints of [
    [[0, 0], [1, 0], [0, 1]],
    [[0, 0], [1, 0], [1, 1], [0, 1]],
    [[0.08, 0.1], [0.86, 0.15], [0.91, 0.8], [0.12, 0.91], [0.33, 0.54], [0.7, 0.45], [0.2, 0.3]]
  ]) {
    const algorithm = createAlgorithm(TSPHeldKarpAlgorithm, heldKarpPoints);
    algorithm.canvas.markAllNodes = () => {};
    algorithm.tsp.solve = () => { throw new Error('Held-Karp must not use branch-and-bound'); };
    algorithm.solved = false;
    let best = Infinity;
    const visit = (node, remaining, length) => {
      if (remaining.length === 0) {
        best = Math.min(best, length + algorithm.tsp.distance(node, 0));
        return;
      }
      for (const next of remaining) {
        visit(next, remaining.filter(value => value !== next),
          length + algorithm.tsp.distance(node, next));
      }
    };
    visit(0, heldKarpPoints.slice(1).map((_, i) => i + 1), 0);

    assert(await algorithm.runStep() === false, 'Held-Karp should finish in one step');
    assertTour(algorithm);
    assert(Math.abs(algorithm.getTourLength() - best / Math.sqrt(algorithm.n)) < 1e-10,
      'Held-Karp tour must match exhaustive search');
    assert(algorithm.canvas.draws === algorithm.n, 'Held-Karp must draw the complete tour');
    algorithm.reset();
    algorithm.animationSpeed = 0;
    await algorithm.run();
    assertTour(algorithm);
    assert(Math.abs(algorithm.getTourLength() - best / Math.sqrt(algorithm.n)) < 1e-10,
      'Held-Karp must also find the optimum after reset and continuous execution');
    results.push(`${algorithm.n}-node Held-Karp exact tour passed`);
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
