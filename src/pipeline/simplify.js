import { distanceSquared, perpendicularDistanceSquared } from "../utils/geometry.js";

export function simplificationTolerance(detail) {
  return Math.max(0.8, 5.2 - detail / 18);
}

export function simplifyPath(points, tolerance) {
  if (points.length <= 2) return points;

  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  simplifySection(points, 0, points.length - 1, tolerance * tolerance, keep);

  const simplified = points.filter((_, index) => keep[index]);
  return removeDuplicatePoints(simplified);
}

function simplifySection(points, start, end, toleranceSq, keep) {
  if (end <= start + 1) return;

  let maxDist = 0;
  let index = start;

  for (let i = start + 1; i < end; i++) {
    const d = perpendicularDistanceSquared(points[i], points[start], points[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }

  if (maxDist > toleranceSq) {
    keep[index] = 1;
    simplifySection(points, start, index, toleranceSq, keep);
    simplifySection(points, index, end, toleranceSq, keep);
  }
}

function removeDuplicatePoints(points) {
  return points.filter((point, index) => {
    if (index === 0) return true;
    return distanceSquared(point, points[index - 1]) > 0;
  });
}
