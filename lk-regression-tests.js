function assertLK(condition, message) {
  if (!condition) throw new Error(message);
}

function createLKAlgorithm(points, nearest = false) {
  const algorithm = Object.create(TSPLinKernighanAlgorithm.prototype);
  const distance = (from, to) => Math.hypot(
    points[from][0] - points[to][0], points[from][1] - points[to][1]
  );
  algorithm.n = points.length;
  algorithm.nConnection = 0;
  algorithm.connection = points.map(() => new Edge(0, 0, 0));
  algorithm.tsp = {
    distance,
    nnInsertion(edges) {
      const visited = new Set([0]);
      let from = 0;
      for (let i = 0; i < points.length - 1; i++) {
        let next = -1;
        for (let node = 0; node < points.length; node++) {
          if (!visited.has(node) &&
            (next === -1 || distance(from, node) < distance(from, next))) {
            next = node;
          }
        }
        edges[i].set(from, next, distance(from, next));
        visited.add(next);
        from = next;
      }
      edges[points.length - 1].set(from, 0, distance(from, 0));
    }
  };
  algorithm.canvas = {
    drawLink() {},
    markNode() {},
    eraseAllLinks() {}
  };
  algorithm.randomStart = !nearest;
  algorithm.maxDepthSetting = 5;
  algorithm.initialized = false;
  algorithm.pendingTour = null;
  algorithm.pendingRemovedEdges = [];
  algorithm.status = '';
  return algorithm;
}

function assertLKTour(algorithm) {
  const edges = algorithm.connection.slice(0, algorithm.nConnection);
  assertLK(edges.length === algorithm.n, 'Tour must contain one edge per node');
  assertLK(new Set(edges.map(edge => edge.from)).size === algorithm.n,
    'Tour must visit each node once');
  for (let i = 0; i < algorithm.n; i++) {
    const edge = edges[i];
    assertLK(edge.to === edges[(i + 1) % algorithm.n].from,
      'Tour edges must form a single cycle');
    assertLK(Math.abs(edge.length - algorithm.tsp.distance(edge.from, edge.to)) < 1e-10,
      'Edge length must match its endpoints');
  }
}

async function runLKRegressionTests() {
  const crossingPoints = [[0, 0], [1, 1], [0, 1], [1, 0]];
  const crossing = createLKAlgorithm(crossingPoints);
  await crossing.runStep();
  assertLKTour(crossing);
  const initialLength = crossing.getTourLength();
  let previousLength = initialLength;
  let finished = false;

  for (let step = 0; step < 100; step++) {
    const continuing = await crossing.runStep();
    assertLKTour(crossing);
    const length = crossing.getTourLength();
    assertLK(length <= previousLength + 1e-10, 'LK step must not increase tour length');
    previousLength = length;
    if (!continuing) {
      finished = true;
      break;
    }
  }

  assertLK(finished, 'LK search must terminate');
  assertLK(previousLength < initialLength - 1e-8, 'LK must improve a crossing tour');

  const variableDepthPoints = [
    [0.5694955685, 0.8472547235], [0.9047738863, 0.9891873214],
    [0.2622093554, 0.2633077067], [0.4965390489, 0.8963559119],
    [0.0602509421, 0.4355163148], [0.0299835252, 0.5632922879],
    [0.3317321776, 0.7390562624], [0.8612734396, 0.4081199334],
    [0.0682886229, 0.3560833971], [0.9525510212, 0.2246985685]
  ];
  const variableDepth = createLKAlgorithm(variableDepthPoints);
  await variableDepth.runStep();
  const variableDepthInitialLength = variableDepth.getTourLength();
  let deeperMove = null;
  for (let step = 0; step < 100; step++) {
    const move = variableDepth.findImprovingMove();
    if (!move) break;
    if (move.removedEdges.length > 2) {
      deeperMove = move;
      break;
    }
    variableDepth.connection = move.tour;
    variableDepth.nConnection = variableDepth.n;
  }
  assertLK(deeperMove !== null, 'LK must find a variable-depth move beyond 2-opt');
  variableDepth.connection = deeperMove.tour;
  variableDepth.nConnection = variableDepth.n;
  assertLKTour(variableDepth);
  assertLK(variableDepth.getTourLength() < variableDepthInitialLength,
    'Variable-depth move must improve the tour');

  const shallow = createLKAlgorithm(variableDepthPoints);
  shallow.setMaxDepth(2);
  await shallow.runStep();
  for (let step = 0; step < 100; step++) {
    const move = shallow.findImprovingMove();
    if (!move) break;
    assertLK(move.removedEdges.length <= 2, 'Depth 2 must not remove more than two edges');
    shallow.connection = move.tour;
    shallow.nConnection = shallow.n;
  }

  const nearest = createLKAlgorithm(crossingPoints, true);
  await nearest.runStep();
  assertLKTour(nearest);
  assertLK(nearest.connection[0].to === 2,
    'Nearest-neighbor initial tour must start from the nearest node');

  return [
    'Crossing tour improves and remains a single valid cycle',
    `Variable-depth move uses ${deeperMove.removedEdges.length} removed edges`,
    'Configurable depth limit is respected',
    'Nearest-neighbor initial tour is supported'
  ];
}
