import { distanceSquared } from "../utils/geometry.js";

export function optimizeTraversal(paths) {
  const remaining = paths
    .map((points, index) => ({ id: index, points }))
    .filter((entry) => entry.points.length >= 2);
  const ordered = [];
  let cursor = { x: 0, y: 0 };
  let penTravel = 0;

  while (remaining.length) {
    let bestIndex = 0;
    let bestReverse = false;
    let bestDist = Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const points = remaining[i].points;
      const first = points[0];
      const last = points[points.length - 1];
      const dFirst = distanceSquared(cursor, first);
      const dLast = distanceSquared(cursor, last);

      if (dFirst < bestDist) {
        bestDist = dFirst;
        bestIndex = i;
        bestReverse = false;
      }

      if (dLast < bestDist) {
        bestDist = dLast;
        bestIndex = i;
        bestReverse = true;
      }
    }

    const [next] = remaining.splice(bestIndex, 1);
    const points = bestReverse ? next.points.slice().reverse() : next.points;
    penTravel += Math.sqrt(bestDist);
    ordered.push(points);
    cursor = points[points.length - 1];
  }

  return { paths: ordered, penTravel };
}
