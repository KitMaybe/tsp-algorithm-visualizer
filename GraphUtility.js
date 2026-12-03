class GraphUtility {
  findEulerTour(nodeCount, edges) {
    const adjacency = Array.from({ length: nodeCount }, () => []);
    edges.forEach((edge, id) => {
      adjacency[edge.from].push({ to: edge.to, id });
      adjacency[edge.to].push({ to: edge.from, id });
    });

    if (adjacency.some(neighbors => neighbors.length % 2 !== 0)) {
      throw new Error('オイラー閉路を作るには全頂点の次数が偶数である必要があります。');
    }

    const used = new Array(edges.length).fill(false);
    const positions = new Array(nodeCount).fill(0);
    const stack = [0];
    const tour = [];
    while (stack.length) {
      const node = stack[stack.length - 1];
      const neighbors = adjacency[node];
      while (positions[node] < neighbors.length && used[neighbors[positions[node]].id]) {
        positions[node]++;
      }
      if (positions[node] === neighbors.length) {
        tour.push(stack.pop());
      } else {
        const edge = neighbors[positions[node]++];
        used[edge.id] = true;
        stack.push(edge.to);
      }
    }
    if (tour.length !== edges.length + 1) {
      throw new Error('木とマッチングが連結していません。');
    }
    return tour.reverse();
  }
}
