import numpy as np
import rasterio
from rasterio.transform import from_origin

# --- Ukuran grid ---
rows, cols = 20, 20

# --- Buat DEM alami ---
np.random.seed(42)
base = np.linspace(1, 10, cols)  # gradient
dem_data = np.tile(base, (rows,1))  # gradient horizontal
dem_data += np.random.rand(rows, cols) * 2  # noise ±2

# --- Buat LULC berdasarkan DEM + patch random ---
lulc_data = np.zeros((rows, cols), dtype=np.uint8)

for i in range(rows):
    for j in range(cols):
        if dem_data[i,j] > 8:
            lulc_data[i,j] = 1  # forest
        elif dem_data[i,j] < 3:
            lulc_data[i,j] = 4  # water
        elif np.random.rand() < 0.3:
            lulc_data[i,j] = 3  # agriculture
        else:
            lulc_data[i,j] = 2  # urban

# --- Transform (top-left corner = 0,0, pixel size = 1) ---
transform = from_origin(0, rows, 1, 1)

# --- Simpan DEM.tif ---
with rasterio.open(
    "dem_natural.tif",
    "w",
    driver="GTiff",
    height=rows,
    width=cols,
    count=1,
    dtype=dem_data.dtype,
    crs="+proj=latlong",
    transform=transform,
) as dst:
    dst.write(dem_data, 1)

# --- Simpan LULC.tif ---
with rasterio.open(
    "lulc_natural.tif",
    "w",
    driver="GTiff",
    height=rows,
    width=cols,
    count=1,
    dtype=lulc_data.dtype,
    crs="+proj=latlong",
    transform=transform,
) as dst:
    dst.write(lulc_data, 1)

print("File dem_natural.tif dan lulc_natural.tif berhasil dibuat!")


# import numpy as np
# import rasterio
# from rasterio.transform import from_origin

# # --- Buat DEM data (20x20) ---
# dem_data = np.array([
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3],
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3],
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3],
#     [2,2,3,3,4,4,4,5,5,5,5,6,6,6,6,6,5,5,4,4],
#     [2,2,3,3,4,4,4,5,5,5,5,6,6,6,6,6,5,5,4,4],
#     [3,3,4,4,5,5,5,6,6,6,6,7,7,7,7,7,6,6,5,5],
#     [3,3,4,4,5,5,5,6,6,6,6,7,7,7,7,7,6,6,5,5],
#     [4,4,5,5,6,6,6,7,7,7,7,8,8,8,8,8,7,7,6,6],
#     [4,4,5,5,6,6,6,7,7,7,7,8,8,8,8,8,7,7,6,6],
#     [5,5,6,6,7,7,7,8,8,8,8,9,9,9,9,9,8,8,7,7],
#     [5,5,6,6,7,7,7,8,8,8,8,9,9,9,9,9,8,8,7,7],
#     [4,4,5,5,6,6,6,7,7,7,7,8,8,8,8,8,7,7,6,6],
#     [4,4,5,5,6,6,6,7,7,7,7,8,8,8,8,8,7,7,6,6],
#     [3,3,4,4,5,5,5,6,6,6,6,7,7,7,7,7,6,6,5,5],
#     [3,3,4,4,5,5,5,6,6,6,6,7,7,7,7,7,6,6,5,5],
#     [2,2,3,3,4,4,4,5,5,5,5,6,6,6,6,6,5,5,4,4],
#     [2,2,3,3,4,4,4,5,5,5,5,6,6,6,6,6,5,5,4,4],
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3],
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3],
#     [1,1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,4,4,3,3]
# ], dtype=np.float32)

# # --- Buat LULC data (20x20) ---
# lulc_data = np.array([
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [0,0,0,0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [3,3,3,3,3,3,3,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [4,4,4,4,4,4,4,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [4,4,4,4,4,4,4,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [4,4,4,4,4,4,4,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [4,4,4,4,4,4,4,1,1,1,1,1,1,2,2,2,2,2,2,2],
#     [4,4,4,4,4,4,4,1,1,1,1,1,1,2,2,2,2,2,2,2]
# ], dtype=np.uint8)

# # --- Naikkan DEM di area hijau (LULC == 2) ---
# dem_data[lulc_data == 2] += 5  # tambah 5 unit elevasi di area hijau

# # --- Transform (top-left corner = 0,0, pixel size = 1) ---
# transform = from_origin(0, 20, 1, 1)

# # --- Simpan DEM.tif ---
# with rasterio.open(
#     "dem.tif",
#     "w",
#     driver="GTiff",
#     height=dem_data.shape[0],
#     width=dem_data.shape[1],
#     count=1,
#     dtype=dem_data.dtype,
#     crs="+proj=latlong",
#     transform=transform,
# ) as dst:
#     dst.write(dem_data, 1)

# # --- Simpan LULC.tif ---
# with rasterio.open(
#     "lulc.tif",
#     "w",
#     driver="GTiff",
#     height=lulc_data.shape[0],
#     width=lulc_data.shape[1],
#     count=1,
#     dtype=lulc_data.dtype,
#     crs="+proj=latlong",
#     transform=transform,
# ) as dst:
#     dst.write(lulc_data, 1)

# print("File dem_hill.tif dan lulc.tif berhasil dibuat!")
