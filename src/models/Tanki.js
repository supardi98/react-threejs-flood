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
    this.l = l; // panjang
    this.w = w; // lebar
    this.d = d; // kedalaman
    this.color = color;

    this.tankiTertanam = tankiTertanam; // true = tertanam
    this.fractionTertanam = fractionTertanam; // 0..1
    this.yBase = 0; // dasar tanki

    this.capacity = l * w * d; // volume maksimum
    this.currentVolume = 0; // volume air saat ini
    this.absorbedRate = 0; // kecepatan penyerapan air (m3/s)
  }

  // hitung dasar tanki sesuai permukaan terrain
  computeYBase(terrainHeight) {
    if (this.tankiTertanam) {
      this.yBase = terrainHeight - this.d * this.fractionTertanam;
    } else {
      this.yBase = terrainHeight;
    }
  }

  // tambah curah hujan langsung ke tanki
  addRainfall(rainInput /* m3 */) {
    const available = this.capacity - this.currentVolume;
    if (rainInput <= available) {
      this.currentVolume += rainInput;
      return 0; // tidak ada overflow
    } else {
      this.currentVolume = this.capacity;
      return rainInput - available; // overflow ke terrain
    }
  }

  // hitung fill level (0..1)
  getFillLevel() {
    return Math.min(1, this.currentVolume / this.capacity);
  }

  // kedalaman air di tanki (m)
  getDepth() {
    return this.currentVolume / (this.l * this.w);
  }

  reset() {
    this.currentVolume = 0;
  }
}
