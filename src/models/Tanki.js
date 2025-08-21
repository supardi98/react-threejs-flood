export default class Tanki {
  constructor({
    id,
    x,
    z,
    l = 2,
    w = 2,
    d = 1,
    color = 0xff0000,
    tankiTertanam = false,
    fractionTertanam = 1,
  }) {
    this.id = id;
    this.x = x;
    this.z = z;
    this.l = l;
    this.w = w;
    this.d = d;
    this.color = color;

    this.tankiTertanam = tankiTertanam; // true = tertanam
    this.fractionTertanam = fractionTertanam; // 0..1, seberapa banyak tertanam
    this.yBase = 0; // dasar tanki, nanti dihitung saat render/absorb
    this.absorbedLevel = 0; // level air di tanki
  }

  // hitung dasar tanki sesuai permukaan terrain
  computeYBase(terrainHeight) {
    if (this.tankiTertanam) {
      this.yBase = terrainHeight - this.d * this.fractionTertanam;
    } else {
      this.yBase = terrainHeight;
    }
  }

  // serap air
  absorb(floodDepth, DEM) {
    const rows = DEM.length;
    const cols = DEM[0].length;

    const startX = Math.max(0, Math.floor(this.x - this.l / 2));
    const endX = Math.min(cols - 1, Math.ceil(this.x + this.l / 2));
    const startZ = Math.max(0, Math.floor(this.z - this.w / 2));
    const endZ = Math.min(rows - 1, Math.ceil(this.z + this.w / 2));

    for (let i = startZ; i <= endZ; i++) {
      for (let j = startX; j <= endX; j++) {
        const available = this.d - this.absorbedLevel;
        if (available <= 0) continue;

        // jika tanki tertanam, air mengalir ke tanki
        if (this.tankiTertanam && DEM[i][j] < 0) {
          const absorbed = Math.min(floodDepth[i][j], available);
          floodDepth[i][j] -= absorbed;
          this.absorbedLevel += absorbed;
        }
        // jika di atas permukaan, kita bisa tambahkan logika absorbRate jika mau
      }
    }
  }

  getFillLevel() {
    return Math.min(1, this.absorbedLevel / this.d);
  }
}
