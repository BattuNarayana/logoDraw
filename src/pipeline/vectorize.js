export function detectEdges({ width, height, gray }, detail, style = "lineart") {
  const edges = new Uint8Array(width * height);
  const magnitudes = new Float32Array(width * height);
  const threshold = 160 - detail * 1.7;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gx =
        -gray[i - width - 1] -
        gray[i - 1] * 2 -
        gray[i + width - 1] +
        gray[i - width + 1] +
        gray[i + 1] * 2 +
        gray[i + width + 1];
      const gy =
        -gray[i - width - 1] -
        gray[i - width] * 2 -
        gray[i - width + 1] +
        gray[i + width - 1] +
        gray[i + width] * 2 +
        gray[i + width + 1];
      magnitudes[i] = Math.hypot(gx, gy);
    }
  }

  for (let i = 0; i < magnitudes.length; i++) {
    edges[i] = magnitudes[i] >= threshold ? 1 : 0;
  }

  return pruneSparseNoise(edges, width, height, style);
}

export function traceEdgePaths(edges, width, height) {
  const paths = [];
  const visitedEdges = new Set();
  const maxPaths = 2600;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const start = toIndex(x, y, width);
      if (!edges[start] || degree(edges, width, height, start) === 2) continue;

      for (const next of neighbors(edges, width, height, start)) {
        if (visitedEdges.has(edgeKey(start, next))) continue;
        const path = followChain(edges, width, height, visitedEdges, start, next);
        if (path.length >= 5) paths.push(path);
        if (paths.length >= maxPaths) return paths;
      }
    }
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const start = toIndex(x, y, width);
      if (!edges[start]) continue;

      const next = neighbors(edges, width, height, start).find((candidate) => !visitedEdges.has(edgeKey(start, candidate)));
      if (next === undefined) continue;

      const path = followChain(edges, width, height, visitedEdges, start, next);
      if (path.length >= 5) paths.push(path);
      if (paths.length >= maxPaths) return paths;
    }
  }

  return paths;
}

export function traceConnectedEdgePaths(edges, width, height) {
  const visited = new Uint8Array(edges.length);
  const paths = [];
  const maxPaths = 2200;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const start = y * width + x;
      if (!edges[start] || visited[start]) continue;

      const path = floodTrace(edges, visited, width, height, x, y);
      if (path.length >= 6) paths.push(orderPathGreedy(path));
      if (paths.length >= maxPaths) return paths;
    }
  }

  return paths;
}

function pruneSparseNoise(edges, width, height, style) {
  const cleaned = new Uint8Array(edges.length);
  const minNeighbors = 1;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      if (!edges[i]) continue;

      let neighbors = 0;
      for (let yy = -1; yy <= 1; yy++) {
        for (let xx = -1; xx <= 1; xx++) {
          if (xx === 0 && yy === 0) continue;
          neighbors += edges[i + yy * width + xx];
        }
      }
      cleaned[i] = neighbors >= minNeighbors ? 1 : 0;
    }
  }

  return cleaned;
}

function floodTrace(edges, visited, width, height, x, y) {
  const path = [];
  const stack = [[x, y]];
  visited[y * width + x] = 1;

  while (stack.length && path.length < 1400) {
    const [cx, cy] = stack.pop();
    path.push({ x: cx, y: cy });

    for (const [nx, ny] of pointNeighbors(cx, cy)) {
      if (nx <= 0 || ny <= 0 || nx >= width - 1 || ny >= height - 1) continue;
      const ni = ny * width + nx;
      if (!edges[ni] || visited[ni]) continue;
      visited[ni] = 1;
      stack.push([nx, ny]);
    }
  }

  return path;
}

function orderPathGreedy(points) {
  if (points.length < 3) return points;

  const remaining = points.slice();
  const ordered = [remaining.shift()];

  while (remaining.length) {
    const last = ordered[ordered.length - 1];
    let bestIndex = 0;
    let bestDist = Infinity;
    const limit = Math.min(remaining.length, 96);

    for (let i = 0; i < limit; i++) {
      const d = pointDistanceSquared(last, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIndex = i;
      }
    }

    ordered.push(remaining.splice(bestIndex, 1)[0]);
  }

  return ordered;
}

function pointNeighbors(x, y) {
  return [
    [x + 1, y],
    [x, y + 1],
    [x - 1, y],
    [x, y - 1],
    [x + 1, y + 1],
    [x - 1, y + 1],
    [x + 1, y - 1],
    [x - 1, y - 1],
  ];
}

function pointDistanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function followChain(edges, width, height, visitedEdges, start, next) {
  const path = [toPoint(start, width), toPoint(next, width)];
  let previous = start;
  let current = next;
  visitedEdges.add(edgeKey(previous, current));

  while (path.length < 1200) {
    const candidates = neighbors(edges, width, height, current)
      .filter((candidate) => candidate !== previous)
      .filter((candidate) => !visitedEdges.has(edgeKey(current, candidate)));

    if (!candidates.length) break;

    const currentDegree = degree(edges, width, height, current);
    if (currentDegree !== 2 && path.length > 2) break;

    const candidate = chooseForwardNeighbor(previous, current, candidates, width);
    visitedEdges.add(edgeKey(current, candidate));
    previous = current;
    current = candidate;
    path.push(toPoint(current, width));

    if (current === start) break;
  }

  return path;
}

function chooseForwardNeighbor(previous, current, candidates, width) {
  if (candidates.length === 1) return candidates[0];

  const prev = toPoint(previous, width);
  const curr = toPoint(current, width);
  const vx = curr.x - prev.x;
  const vy = curr.y - prev.y;
  let best = candidates[0];
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    const point = toPoint(candidate, width);
    const score = vx * (point.x - curr.x) + vy * (point.y - curr.y);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
}

function neighbors(edges, width, height, index) {
  const point = toPoint(index, width);
  const result = [];

  for (let yy = -1; yy <= 1; yy++) {
    for (let xx = -1; xx <= 1; xx++) {
      if (xx === 0 && yy === 0) continue;
      const x = point.x + xx;
      const y = point.y + yy;
      if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1) continue;
      const candidate = toIndex(x, y, width);
      if (edges[candidate]) result.push(candidate);
    }
  }

  return result;
}

function degree(edges, width, height, index) {
  return neighbors(edges, width, height, index).length;
}

function edgeKey(a, b) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function toIndex(x, y, width) {
  return y * width + x;
}

function toPoint(index, width) {
  return { x: index % width, y: Math.floor(index / width) };
}
