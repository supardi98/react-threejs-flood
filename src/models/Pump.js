export default class Pump {
  constructor({ id, from, to, speed = 0.1 }) {
    this.id = id; // unique id
    this.from = from; // { x, z } sumber (grid index atau world coord)
    this.to = to; // { x, z } tujuan
    this.speed = speed; // kapasitas m³ per menit
    this.transferred = 0; // total air yg sudah dipompa [m³]
  }

  resetTransferred() {
    this.transferred = 0;
  }

  // hitung berapa air yang bisa dipompa di timestep ini
  pumpStep(fromDepth, toDepth, cellArea, dtMinutes) {
    const capacity = this.speed * dtMinutes; // m³
    const available = fromDepth * cellArea;
    const pumped = Math.min(capacity, available);

    this.transferred += pumped;
    return pumped; // m³ yang dipindah
  }
}
