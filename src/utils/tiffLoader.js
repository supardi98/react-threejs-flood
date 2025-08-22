import * as GeoTIFF from "geotiff";

export async function loadTiff(url, paksaHeight) {
  const tiff = await GeoTIFF.fromUrl(url);
  const img = await tiff.getImage();
  const raster = await img.readRasters();
  const width = img.getWidth();
  const height = img.getHeight();
  const arr1D = raster[0];
  const dx = img.getResolution()[0]; // pixel size in x direction

  console.log(
    `Loaded TIFF: ${url}, Width: ${width}, Height: ${height}, Resolution: ${dx}`
  );

  // reshape ke 2D
  const arr2D = Array.from({ length: height }, (_, y) =>
    paksaHeight
      ? Array.from({ length: width }, () => paksaHeight)
      : Array.from({ length: width }, (_, x) => arr1D[y * width + x])
  );

  const rows = height;
  const cols = width;

  let maxDEM = -Infinity;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (arr2D[y][x] > maxDEM) maxDEM = arr2D[y][x];
    }
  }
  const scaleY = Math.min(cols, rows) / 100;
  // const scaleY = 1;

  return { data: arr2D, width, height, dx, maxDEM, scaleY };
}
