function assertChristofides(condition, message) {
  if (!condition) throw new Error(message);
}

function matchingCost(costs, mates) {
  let cost = 0;
  for (let i = 0; i < costs.length; i++) {
    const mate = mates[i + 1] - 1;
    assertChristofides(mate >= 0 && mate < costs.length && mate !== i && mates[mate + 1] === i + 1,
      '完全マッチングではありません');
    if (i < mate) cost += costs[i][mate];
  }
  return cost;
}

function bruteForceMatching(costs) {
  const cache = new Map([[0, 0]]);
  function solve(mask) {
    if (cache.has(mask)) return cache.get(mask);
    let first = 0;
    while (!(mask & (1 << first))) first++;
    const remaining = mask & ~(1 << first);
    let best = Infinity;
    for (let j = first + 1; j < costs.length; j++) {
      if (remaining & (1 << j)) {
        best = Math.min(best, costs[first][j] + solve(remaining & ~(1 << j)));
      }
    }
    cache.set(mask, best);
    return best;
  }
  return solve((1 << costs.length) - 1);
}

function minimumTreeLength(tsp) {
  const visited = new Array(tsp.n).fill(false);
  const nearest = new Array(tsp.n).fill(Infinity);
  nearest[0] = 0;
  let length = 0;
  for (let i = 0; i < tsp.n; i++) {
    let node = -1;
    for (let j = 0; j < tsp.n; j++) {
      if (!visited[j] && (node === -1 || nearest[j] < nearest[node])) node = j;
    }
    visited[node] = true;
    length += nearest[node];
    for (let j = 0; j < tsp.n; j++) {
      if (!visited[j]) nearest[j] = Math.min(nearest[j], tsp.distance(node, j));
    }
  }
  return length;
}

function optimumTourLength(tsp) {
  const cache = new Map();
  function solve(node, mask) {
    if (mask === 0) return tsp.distance(node, 0);
    const key = `${node},${mask}`;
    if (cache.has(key)) return cache.get(key);
    let best = Infinity;
    for (let i = 1; i < tsp.n; i++) {
      if (mask & (1 << i)) {
        best = Math.min(best, tsp.distance(node, i) + solve(i, mask & ~(1 << i)));
      }
    }
    cache.set(key, best);
    return best;
  }
  return solve(0, ((1 << tsp.n) - 1) & ~1);
}

async function runChristofidesTests() {
  let seed = 1234567;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const n of [2, 4, 6, 8, 10, 12]) {
    for (let sample = 0; sample < 40; sample++) {
      const costs = Array.from({ length: n }, () => new Array(n).fill(0));
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          costs[i][j] = costs[j][i] = Math.floor(random() * 100);
        }
      }
      const actual = matchingCost(costs, new WeightedMatch(costs).weightedMatch(true));
      assertChristofides(actual === bruteForceMatching(costs), `最小マッチングが不正です: n=${n}`);
    }
  }
  const n = 40;
  const costs = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) costs[i][j] = costs[j][i] = Math.floor(random() * 1000000);
  }
  matchingCost(costs, new WeightedMatch(costs).weightedMatch(true));
  const equalCosts = Array.from({ length: n }, () => new Array(n).fill(7));
  assertChristofides(matchingCost(equalCosts, new WeightedMatch(equalCosts).weightedMatch(true)) === 140,
    '同じ重みの完全マッチングが不正です');
  const results = ['最小重み完全マッチング: 240例を全探索と比較 passed', '40頂点・同一重みの完全マッチング passed'];

  const parallelTour = new GraphUtility().findEulerTour(2, [
    { from: 0, to: 1 }, { from: 0, to: 1 }
  ]);
  assertChristofides(parallelTour.join(',') === '0,1,0', '多重辺のオイラー閉路が不正です');
  let rejected = false;
  try {
    new GraphUtility().findEulerTour(2, [{ from: 0, to: 1 }]);
  } catch (error) {
    rejected = true;
  }
  assertChristofides(rejected, '奇数次数のグラフは閉路を持ちません');
  rejected = false;
  try {
    new GraphUtility().findEulerTour(4, [
      { from: 0, to: 1 }, { from: 0, to: 1 }, { from: 2, to: 3 }, { from: 2, to: 3 }
    ]);
  } catch (error) {
    rejected = true;
  }
  assertChristofides(rejected, '非連結グラフは閉路を持ちません');
  results.push('多重辺とオイラー閉路の検証 passed');

  const algorithm = new TSPChristofidesAlgorithm(document.getElementById('canvas'));
  try {
    for (const size of [2, 4, 6, 8, 10, 20, 40]) {
      for (let sample = 0; sample < 3; sample++) {
        const x = Array.from({ length: size }, random);
        const y = Array.from({ length: size }, random);
        const tsp = {
          n: size, x, y,
          distance(i, j) { return Math.hypot(x[i] - x[j], y[i] - y[j]); }
        };
        algorithm.n = size;
        algorithm.tsp = tsp;
        algorithm.connection = Array.from({ length: size }, () => new Edge(0, 0, 0));
        algorithm.canvas.showNodes(tsp, '#00ff00');
        algorithm.reset();

        while (algorithm.phase === 'mst') await algorithm.runStep();
        assertChristofides(algorithm.nConnection === size - 1, '最小全域木の辺数が不正です');
        assertChristofides(Math.abs(algorithm.getTourLength() - minimumTreeLength(tsp) / Math.sqrt(size)) < 1e-10,
          '最小全域木の重みが不正です');
        const degree = new Array(size).fill(0);
        for (const edge of algorithm.connection.slice(0, algorithm.nConnection)) {
          degree[edge.from]++;
          degree[edge.to]++;
        }
        const matched = new Set();
        for (const edge of algorithm.matching) {
          assertChristofides(degree[edge.from] % 2 === 1 && degree[edge.to] % 2 === 1 &&
            !matched.has(edge.from) && !matched.has(edge.to), '奇数次数頂点のマッチングが不正です');
          matched.add(edge.from);
          matched.add(edge.to);
        }
        assertChristofides(matched.size === degree.filter(d => d % 2 === 1).length,
          '奇数次数頂点がすべてマッチしていません');
        if (matched.size <= 12) {
          const oddNodes = [...matched].sort((a, b) => a - b);
          const matchingCosts = oddNodes.map(from =>
            oddNodes.map(to => Math.trunc(1000000 * tsp.distance(from, to))));
          const matchingLength = algorithm.matching.reduce((sum, edge) =>
            sum + Math.trunc(1000000 * tsp.distance(edge.from, edge.to)), 0);
          assertChristofides(matchingLength === bruteForceMatching(matchingCosts),
            '奇数次数頂点のマッチングは最小ではありません');
        }

        let steps = 0;
        while (await algorithm.runStep()) {
          steps++;
          assertChristofides(steps <= size * 2, 'ツアーが完成しません');
        }
        assertChristofides(algorithm.phase === 'complete' && algorithm.nConnection === size,
          'ツアーの辺数が不正です');
        const tour = algorithm.connection;
        assertChristofides(new Set(tour.map(edge => edge.from)).size === size, '頂点が重複しています');
        for (let i = 0; i < size; i++) {
          assertChristofides(tour[i].to === tour[(i + 1) % size].from, 'ツアーが連結していません');
        }
        if (size <= 10) {
          assertChristofides(algorithm.getTourLength() <= 1.5 * optimumTourLength(tsp) / Math.sqrt(size) + size * 0.000001,
            'ツアーがChristofides法の近似境界を超えています');
        }
        algorithm.reset();
        assertChristofides(algorithm.phase === 'mst' && algorithm.nConnection === 0 &&
          algorithm.canvas.specialLink.every(row => row.every(value => value === null)),
        'リセットでマッチングが残っています');
      }
      results.push(`${size}頂点の木・マッチング・巡回路・リセット passed`);
    }
  } finally {
    algorithm.canvas.destroy();
  }

  const baseline = new TSPChristofidesAlgorithm(document.getElementById('canvas'));
  const combined = new TSPChristofides2OptAlgorithm(baseline.canvas);
  let improved = 0;
  try {
    for (const size of [10, 20, 40]) {
      for (let sample = 0; sample < 5; sample++) {
        const x = Array.from({ length: size }, random);
        const y = Array.from({ length: size }, random);
        const tsp = {
          n: size, x, y,
          distance(i, j) { return Math.hypot(x[i] - x[j], y[i] - y[j]); }
        };
        for (const solver of [baseline, combined]) {
          solver.n = size;
          solver.tsp = tsp;
          solver.connection = Array.from({ length: size }, () => new Edge(0, 0, 0));
          solver.canvas.showNodes(tsp, '#00ff00');
          solver.reset();
          if (solver === baseline) {
            while (await solver.runStep()) {}
          } else {
            let steps = 0;
            while (solver.phase !== '2opt') {
              assertChristofides(await solver.runStep(), '2-optへの移行前に終了しました');
              assertChristofides(++steps <= size * 3, '2-optへ移行しません');
            }
          }
        }
        const originalLength = baseline.getTourLength();
        assertChristofides(combined.twoOpt.tsp === tsp && combined.tsp === tsp,
          '元の問題が2-optへ引き継がれていません');
        assertChristofides(combined.connection.every((edge, i) =>
          edge.from === baseline.connection[i].from && edge.to === baseline.connection[i].to),
        'Christofidesのツアーが2-optへ引き継がれていません');

        let lastLength = originalLength;
        let steps = 0;
        while (await combined.runStep()) {
          const length = combined.getTourLength();
          assertChristofides(length <= lastLength + 1e-10, '2-optでツアーが長くなりました');
          lastLength = length;
          assertChristofides(++steps < 1000, '2-optが終了しません');
        }
        const finalLength = combined.getTourLength();
        assertChristofides(finalLength <= originalLength + 1e-10, '最終ツアーが改善前より長くなりました');
        if (finalLength < originalLength - 1e-8) improved++;
        const tour = combined.connection;
        assertChristofides(new Set(tour.map(edge => edge.from)).size === size, '頂点が重複しています');
        for (let i = 0; i < size; i++) {
          assertChristofides(tour[i].to === tour[(i + 1) % size].from, 'ツアーが連結していません');
          for (let j = i + 2; j < size; j++) {
            if (i === 0 && j === size - 1) continue;
            assertChristofides(tour[i].length + tour[j].length <=
              tsp.distance(tour[i].from, tour[j].from) + tsp.distance(tour[i].to, tour[j].to) + 1e-10,
            '2-optで改善可能な辺が残っています');
          }
        }
        combined.reset();
        assertChristofides(combined.phase === 'mst' && combined.nConnection === 0,
          '複合アルゴリズムをリセットできません');
      }
      results.push(`${size}頂点のChristofides + 2-opt passed`);
    }
    assertChristofides(improved > 0, '2-optによる改善が確認できません');
    combined.newProblem(10);
    combined.setSpeed(0);
    await combined.run();
    assertChristofides(combined.phase === 'complete' && combined.nConnection === 10,
      '複合アルゴリズムの連続実行が完了しません');
    results.push(`2-optで改善: ${improved}例、連続実行 passed`);
  } finally {
    baseline.canvas.destroy();
  }

  const lkBaseline = new TSPChristofidesAlgorithm(document.getElementById('canvas'));
  const combinedLK = new TSPChristofidesLKAlgorithm(lkBaseline.canvas);
  try {
    for (const size of [4, 8, 12]) {
      const x = Array.from({ length: size }, random);
      const y = Array.from({ length: size }, random);
      const tsp = {
        n: size, x, y,
        distance(i, j) { return Math.hypot(x[i] - x[j], y[i] - y[j]); }
      };

      for (const solver of [lkBaseline, combinedLK]) {
        solver.n = size;
        solver.tsp = tsp;
        solver.connection = Array.from({ length: size }, () => new Edge(0, 0, 0));
        solver.canvas.showNodes(tsp, '#00ff00');
        solver.reset();
        if (solver === lkBaseline) {
          let steps = 0;
          while (await solver.runStep()) {
            assertChristofides(++steps <= size * 3, 'Christofides法が完了しません');
          }
        } else {
          let steps = 0;
          while (solver.phase !== 'lk') {
            assertChristofides(await solver.runStep(), 'LK法へ移行する前に終了しました');
            assertChristofides(++steps <= size * 3, 'LK法へ移行しません');
          }
        }
      }

      const initialLength = lkBaseline.getTourLength();
      assertChristofides(Math.abs(combinedLK.getTourLength() - initialLength) < 1e-10,
        'ChristofidesツアーがLK法へ正しく引き継がれていません');
      assertChristofides(combinedLK.connection.every((edge, i) =>
        edge.from === lkBaseline.connection[i].from && edge.to === lkBaseline.connection[i].to),
      'Christofidesツアーの辺順がLK法への引継ぎで変化しました');

      let previousLength = initialLength;
      let finished = false;
      for (let steps = 0; steps < 1000; steps++) {
        const continuing = await combinedLK.runStep();
        const length = combinedLK.getTourLength();
        assertChristofides(length <= previousLength + 1e-10, 'LK法でツアーが長くなりました');
        previousLength = length;
        if (!continuing) {
          finished = true;
          break;
        }
      }
      assertChristofides(finished && combinedLK.phase === 'complete',
        'Christofides法 + LK法が完了しません');
      assertChristofides(new Set(combinedLK.connection.map(edge => edge.from)).size === size,
        'LK後のツアーで頂点が重複しています');
      for (let i = 0; i < size; i++) {
        assertChristofides(combinedLK.connection[i].to ===
          combinedLK.connection[(i + 1) % size].from, 'LK後のツアーが連結していません');
      }
      combinedLK.reset();
      assertChristofides(combinedLK.phase === 'mst' && combinedLK.nConnection === 0,
        'Christofides法 + LK法をリセットできません');
    }

    combinedLK.newProblem(8);
    combinedLK.setSpeed(0);
    await combinedLK.run();
    assertChristofides(combinedLK.phase === 'complete' && combinedLK.nConnection === 8,
      'Christofides法 + LK法の連続実行が完了しません');
    results.push('Christofides法 + LK法: ツアー引継ぎ・改善・リセット・連続実行 passed');
  } finally {
    lkBaseline.canvas.destroy();
  }

  const exactSolver = new TSPChristofidesLKBranchBoundAlgorithm(document.getElementById('canvas'));
  try {
    for (const size of [5, 8]) {
      const tsp = new TSPInstance(size, 0);
      exactSolver.n = size;
      exactSolver.tsp = tsp;
      exactSolver.connection = Array.from({ length: size }, () => new Edge(0, 0, 0));
      exactSolver.canvas.showNodes(tsp, '#00ff00');
      exactSolver.reset();

      let steps = 0;
      while (exactSolver.phase !== 'branchbound') {
        assertChristofides(await exactSolver.runStep(), '分枝限定法へ移行する前に終了しました');
        assertChristofides(++steps <= 1000, '分枝限定法へ移行しません');
      }
      assertChristofides(tsp.isValidTour(exactSolver.initialTour), '初期上界が有効なツアーではありません');
      assertChristofides(await exactSolver.runStep() === false && exactSolver.solved,
        '分枝限定法が完了しません');
      assertChristofides(Math.abs(exactSolver.getTourLength() -
        optimumTourLength(tsp) / Math.sqrt(size)) < 1e-8, '厳密解の長さが最適値と一致しません');
      exactSolver.reset();
      assertChristofides(exactSolver.phase === 'mst' && !exactSolver.solved,
        'Christofides法 + LK + 分枝限定法をリセットできません');
    }
    results.push('Christofides法 + LK + 分枝限定法: 初期上界・厳密解・リセット passed');
  } finally {
    exactSolver.canvas.destroy();
  }

  return results;
}
