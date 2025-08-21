export function flowStep(DEM, floodDepth, rows, cols, flowRate = 0.5) {
  const newDepth = floodDepth.map((r) => [...r]);
  const neighbors = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  const velocityX = Array.from({ length: rows }, () => Array(cols).fill(0));
  const velocityZ = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const h = DEM[i][j] + floodDepth[i][j];
      let totalDiff = 0;
      const lower = [];
      for (const [di, dj] of neighbors) {
        const ni = i + di,
          nj = j + dj;
        if (ni < 0 || ni >= rows || nj < 0 || nj >= cols) continue;
        const nh = DEM[ni][nj] + floodDepth[ni][nj];
        if (h > nh) {
          totalDiff += h - nh;
          lower.push([ni, nj, nh, di, dj]);
        }
      }
      if (totalDiff === 0) continue;
      for (const [ni, nj, nh, di, dj] of lower) {
        const flow = ((h - nh) / totalDiff) * floodDepth[i][j] * flowRate;
        newDepth[i][j] -= flow;
        newDepth[ni][nj] += flow;
        velocityX[i][j] += flow * di;
        velocityZ[i][j] += flow * dj;
      }
    }
  }
  return { newDepth, velocityX, velocityZ };
}
