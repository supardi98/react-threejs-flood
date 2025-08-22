// flowStep yang mempertimbangkan dx + tanki multi-cell
export function flowStep(
  DEM, // { data, width, height, dx, ... }
  tankiList, // array of Tanki
  pumpList,
  floodDepth, // 2D array [m]
  _rainPerStep, // [mm] untuk 1 timestep
  _timestep, // dalam menit
  lulcCoeff, // mapping kelas LULC -> koef
  LULC, // { data: 2D array kelas }
  flowRate = 0.5 // 0..1
) {
  // salin DEM & depth
  const rows = DEM.height;
  const cols = DEM.width;
  const dx = DEM.dx || 1; // [m] sisi cell
  const cellArea = dx * dx; // [m²]

  const demData = DEM.data.map((r) => [...r]);
  const newDepth = floodDepth.map((r) => [...r]);
  const delta = Array.from({ length: rows }, () => Array(cols).fill(0));
  const velocityX = Array.from({ length: rows }, () => Array(cols).fill(0));
  const velocityZ = Array.from({ length: rows }, () => Array(cols).fill(0));

  const rainPerStep = _rainPerStep;
  const timestep = _timestep; // jadi 1 menit

  // for (let menit = 0; menit < _timestep; menit++) {
  //   const rainPerStep = _rainPerStep / _timestep;
  //   const timestep = 1; // jadi 1 menit

  // ==== 0) Bangun mask tanki per-cell (pakai world meter -> index grid) ====
  // tankMask[r][c] = index tanki di tankiList atau -1 jika tidak ada
  const tankMask = Array.from({ length: rows }, () => Array(cols).fill(-1));
  for (let tIndex = 0; tIndex < tankiList.length; tIndex++) {
    const t = tankiList[tIndex];

    // bounding box tanki dalam index grid
    const minCol = Math.max(0, Math.floor((t.x - t.l / 2) / dx));
    const maxCol = Math.min(cols - 1, Math.floor((t.x + t.l / 2) / dx));
    const minRow = Math.max(0, Math.floor((t.z - t.w / 2) / dx));
    const maxRow = Math.min(rows - 1, Math.floor((t.z + t.w / 2) / dx));

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        // kalau overlap multi tanki, ambil yang pertama saja (atau pilih aturanmu)
        if (tankMask[r][c] === -1) tankMask[r][c] = tIndex;
        if (t.tankiTertanam) demData[r][c] = -1; // tandai "void" bila tertanam
      }
    }
  }

  // ==== 1) Tambahkan HUJAN ====
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const coeff = lulcCoeff[LULC.data[i][j]] ?? 0.5;
      const rainDepth_m = (rainPerStep * coeff) / 1000.0; // mm -> m
      const rainVolume_m3 = rainDepth_m * cellArea; // m * m² = m³

      const tIndex = tankMask[i][j];
      if (tIndex >= 0) {
        // Cell ini ditutupi tanki → hujan masuk tanki dulu
        const t = tankiList[tIndex];
        const overflow = t.addRainfall((rainPerStep / 1000) * cellArea); // m³
        if (overflow > 0) {
          newDepth[i][j] += overflow / cellArea; // balik ke depth [m]
        }
      } else {
        // Tidak ada tanki → langsung jadi genangan
        newDepth[i][j] += rainVolume_m3 / cellArea; // [m]
      }
    }
  }

  // ==== 2) (Opsional) Tanki tertanam menyerap dari cell yang ia tutupi ====
  for (let tIndex = 0; tIndex < tankiList.length; tIndex++) {
    const t = tankiList[tIndex];
    if (!t.tankiTertanam) continue;

    // bounding box tanki (index grid)
    const minCol = Math.max(0, Math.floor((t.x - t.l / 2) / dx));
    const maxCol = Math.min(cols - 1, Math.floor((t.x + t.l / 2) / dx));
    const minRow = Math.max(0, Math.floor((t.z - t.w / 2) / dx));
    const maxRow = Math.min(rows - 1, Math.floor((t.z + t.w / 2) / dx));

    let absorbedRate = t.absorbedRate; // misalnya 0..1 (fraksi)
    let available = t.capacity - t.currentVolume;
    if (available <= 0) continue;

    for (let i = minRow; i <= maxRow && available > 0; i++) {
      for (let j = minCol; j <= maxCol && available > 0; j++) {
        if (tankMask[i][j] !== tIndex) continue;
        const volCell = Math.max(0, newDepth[i][j]) * cellArea; // m³
        if (volCell <= 0) continue;

        // fallback ke koefisien LULC kalau tanki tidak punya absorbedRate sendiri
        if (absorbedRate < 0) {
          const coeff = lulcCoeff[LULC.data[i][j]] ?? 0.0;
          const rainDepth_m = (rainPerStep * coeff) / 1000.0; // mm -> m
          const rainVolume_m3 = rainDepth_m * cellArea; // m * m² = m³
          absorbedRate = rainVolume_m3;
        }

        const absorbed = Math.min(volCell, available) * absorbedRate;
        newDepth[i][j] -= absorbed / cellArea; // kurangi kedalaman
        t.currentVolume += absorbed;
        available -= absorbed;
      }
    }
  }

  // ==== 3) Aliran antar cell (pakai buffer delta untuk konservasi) ====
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

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const h = demData[i][j] + newDepth[i][j];
      let totalDiff = 0;
      const lower = [];

      for (const [di, dj] of neighbors) {
        const ni = i + di,
          nj = j + dj;
        if (ni < 0 || ni >= rows || nj < 0 || nj >= cols) continue;
        const nh = demData[ni][nj] + newDepth[ni][nj];
        if (h > nh) {
          const diff = h - nh;
          totalDiff += diff;
          lower.push([ni, nj, diff, di, dj]);
        }
      }
      if (totalDiff <= 0) continue;

      // jumlah depth yang boleh keluar dari cell ini (skala oleh flowRate)
      const outflowDepth = newDepth[i][j] * flowRate;
      if (outflowDepth <= 0) continue;

      for (const [ni, nj, diff, di, dj] of lower) {
        const share = (diff / totalDiff) * outflowDepth;
        delta[i][j] -= share;
        delta[ni][nj] += share;

        // "velocity" sederhana berbasis arah & besaran aliran (unit pseudo)
        velocityX[i][j] += share * dj; // perhatian: dj memetakan sumbu X (kolom)
        velocityZ[i][j] += share * di; // di memetakan sumbu Z (baris)
      }
    }
  }

  // terapkan delta
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      newDepth[i][j] += delta[i][j];
      if (newDepth[i][j] < 0) newDepth[i][j] = 0;
    }
  }

  // ==== 4) Sinkronisasi visual: cell tanki tertanam pakai depth tanki ====
  for (let tIndex = 0; tIndex < tankiList.length; tIndex++) {
    const t = tankiList[tIndex];
    if (!t.tankiTertanam) continue;
    const tankFillLevel = t.getFillLevel(); // m

    const minCol = Math.max(0, Math.floor((t.x - t.l / 2) / dx));
    const maxCol = Math.min(cols - 1, Math.floor((t.x + t.l / 2) / dx));
    const minRow = Math.max(0, Math.floor((t.z - t.w / 2) / dx));
    const maxRow = Math.min(rows - 1, Math.floor((t.z + t.w / 2) / dx));

    for (let i = minRow; i <= maxRow; i++) {
      for (let j = minCol; j <= maxCol; j++) {
        if (tankMask[i][j] !== tIndex) continue;
        // jika mau menampilkan isi tanki sebagai permukaan air di cell:
        if (tankFillLevel < 1) {
          newDepth[i][j] = 0;
          continue;
        }
      }
    }
  }

  for (const pump of pumpList) {
    const iFrom = Math.floor(pump.from.z / dx);
    const jFrom = Math.floor(pump.from.x / dx);
    const iTo = Math.floor(pump.to.z / dx);
    const jTo = Math.floor(pump.to.x / dx);

    if (
      iFrom < 0 ||
      iFrom >= rows ||
      jFrom < 0 ||
      jFrom >= cols ||
      iTo < 0 ||
      iTo >= rows ||
      jTo < 0 ||
      jTo >= cols
    )
      continue;

    const fromDepth = newDepth[iFrom][jFrom];
    const toDepth = newDepth[iTo][jTo];
    if (fromDepth <= 0) continue;

    const dtMinutes = timestep;
    const pumped = pump.pumpStep(fromDepth, toDepth, cellArea, dtMinutes);

    // update cell
    newDepth[iFrom][jFrom] -= pumped / cellArea;
    newDepth[iTo][jTo] += pumped / cellArea;
  }
  // }

  return { newDepth, velocityX, velocityZ };
}
