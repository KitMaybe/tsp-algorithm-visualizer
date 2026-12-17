async function runBenchmarkAlgorithm(Algorithm, source, canvas, randomStart, lkMaxDepth) {
  const problem = new TSPInstance(3, 0);
  problem.resize(source.n);
  problem.x = source.x.slice();
  problem.y = source.y.slice();
  problem.dist = source.dist.map(row => row.slice());

  const algorithm = new Algorithm(canvas);
  algorithm.n = problem.n;
  algorithm.tsp = problem;
  algorithm.connection = Array.from({ length: problem.n }, () => new Edge(0, 0, 0));
  if (algorithm.setRandomStart) algorithm.setRandomStart(randomStart);
  if (algorithm.setMaxDepth && lkMaxDepth !== undefined) algorithm.setMaxDepth(lkMaxDepth);
  algorithm.reset();
  await algorithm.runFast();

  const neighbors = Array.from({ length: problem.n }, () => []);
  if (algorithm.nConnection !== problem.n) throw new Error('有効な巡回路を生成できませんでした。');
  for (const edge of algorithm.connection.slice(0, algorithm.nConnection)) {
    if (!Number.isInteger(edge.from) || !Number.isInteger(edge.to) ||
        edge.from < 0 || edge.from >= problem.n || edge.to < 0 || edge.to >= problem.n ||
        edge.from === edge.to) {
      throw new Error('有効な巡回路を生成できませんでした。');
    }
    neighbors[edge.from].push(edge.to);
    neighbors[edge.to].push(edge.from);
  }
  if (neighbors.some(list => list.length !== 2)) throw new Error('有効な巡回路を生成できませんでした。');
  const visited = new Set([0]);
  const pending = [0];
  while (pending.length) {
    for (const node of neighbors[pending.pop()]) {
      if (!visited.has(node)) {
        visited.add(node);
        pending.push(node);
      }
    }
  }
  if (visited.size !== problem.n) throw new Error('有効な巡回路を生成できませんでした。');

  const length = algorithm.getTourLength();
  if (!Number.isFinite(length)) throw new Error('巡回路長を計算できませんでした。');
  return { length, timeMs: algorithm.calculationTimeMs };
}
