import { create } from "zustand";
import { flowStep } from "../utils/flowStep";
import Tanki from "../models/tanki";

// bikin store global
export const useFloodStore = create((set, get) => ({
  // === state ===
  lulcCoeff: null,
  DEM: null, // Digital Elevation Model
  LULC: null, // Land Use Land Cover data

  // metadata
  rainInfo: "",
  running: false,
  paused: false,
  currentStep: 0,

  // data arrays
  floodDepth: [],
  velocityX: [],
  velocityZ: [],
  rainSteps: [],

  // tanki
  tankiList: [
    new Tanki({
      id: 1,
      x: 5,
      z: 5,
      l: 2,
      w: 2,
      d: 1.5,
      color: 0xff0000,
      tankiTertanam: false,
    }),
    new Tanki({
      id: 2,
      x: 10,
      z: 8,
      l: 3,
      w: 2,
      d: 2,
      color: 0x00ff00,
      tankiTertanam: true,
      fractionTertanam: 0.7,
    }),
    new Tanki({
      id: 3,
      x: 15,
      z: 12,
      l: 2,
      w: 2,
      d: 1,
      color: 0x0000ff,
      tankiTertanam: true,
      fractionTertanam: 1,
    }),
  ],
  isAddingTanki: false, // untuk menandai apakah sedang dalam mode penambahan tanki
  previewTankiPos: null, // untuk preview tanki yang akan ditambahkan
  setIsAddingTanki: (isAdding) => {
    // log time
    console.log(
      `useFloodStore: Setting isAddingTanki to ${isAdding} at ${new Date().toLocaleTimeString()}`
    );
    set({ isAddingTanki: isAdding });
  },
  setPreviewTankiPos: (pos) => {
    // harus beda nilainya
    if (
      get().previewTankiPos &&
      get().previewTankiPos.x === pos.x &&
      get().previewTankiPos.y === pos.y &&
      get().previewTankiPos.z === pos.z
    ) {
      console.log(
        "useFloodStore: Preview tanki position unchanged, skipping update"
      );
      return;
    }
    // log time
    console.log(
      `useFloodStore: Setting previewTankiPos to (${pos.x}, ${pos.y}, ${
        pos.z
      }) at ${new Date().toLocaleTimeString()}`
    );

    set({ previewTankiPos: pos });
  },

  // === actions ===
  setLULCCoeff: (coeff) => {
    set({ lulcCoeff: coeff });
  },
  setDEM: (dem) => {
    set({ DEM: dem });
  },
  setLULC: (lulc) => {
    set({ LULC: lulc });
  },

  initArrays: (rows, cols) => {
    set({
      floodDepth: Array.from({ length: rows }, () => Array(cols).fill(0)),
      velocityX: Array.from({ length: rows }, () => Array(cols).fill(0)),
      velocityZ: Array.from({ length: rows }, () => Array(cols).fill(0)),
    });
  },

  setRainSchedule: (schedule, timestepMin = 10) => {
    // hitung berapa step per jam
    const stepsPerHour = 60 / timestepMin;
    const rainSteps = [];

    schedule.forEach((r) => {
      // total step untuk durasi hujan r.hour
      const totalSteps = stepsPerHour * r.hour;
      // hujan per step
      const perStep = r.mm / totalSteps;

      for (let i = 0; i < totalSteps; i++) {
        rainSteps.push(perStep);
      }
    });

    // simpan hasil ke store
    set({
      rainSteps,
      rainInfo: schedule.map((r) => `${r.mm}mm/${r.hour}h`).join(", "),
    });

    console.log(
      "Rain schedule steps:",
      rainSteps.length,
      "per step mm:",
      rainSteps[0]
    );
  },

  play: () => {
    set({ running: true });
    setInterval((t) => {
      const { simulateStep, running } = get();
      if (running) {
        if (get().paused) return; // skip if paused
        simulateStep();
      } else {
        clearInterval(t);
      }
    }, 1000); // adjust step time as needed
  },
  pause: () => set({ paused: true }),
  resume: () => set({ paused: false }),
  nextStep: () => {
    const { simulateStep } = get();
    simulateStep();
  },
  reset: () => {
    set({
      currentStep: 0,
      running: false,
      paused: false,
    });
    get().initArrays(get().DEM.height, get().DEM.width);
  },
  addTanki: (tanki) =>
    set((state) => ({ tankiList: [...state.tankiList, tanki] })),
  removeTanki: (id) =>
    set((state) => ({
      tankiList: state.tankiList.filter((t) => t.id !== id),
    })),
  // step simulasi
  simulateStep: () => {
    const {
      DEM,
      LULC,
      lulcCoeff,
      currentStep,
      rainSteps,
      floodDepth,
      velocityX,
      velocityZ,
      tankiList,
    } = get();
    if (!DEM || !LULC) {
      console.error("DEM or LULC data not set");
      return;
    }
    if (!lulcCoeff) {
      console.error("LULC coefficient not set");
      return;
    }
    if (currentStep >= rainSteps.length) {
      console.warn("No more rain steps to simulate");
      set({ paused: true });
      return;
    }

    // ambil hujan per step
    console.log(
      `Simulating step ${currentStep + 1}/${rainSteps.length} with rain: ${
        rainSteps[currentStep]
      }mm`
    );

    const rainPerStep = rainSteps[currentStep];
    const rows = DEM.height;
    const cols = DEM.width;
    const dx = DEM.dx || 1;
    const dt = 600;
    const vmax = 1;
    const cfl = (vmax * dt) / dx;
    const coef = Math.min(1, 0.5 / cfl);

    const demData = DEM.data.map((row) => [...row]);
    const newFlood = floodDepth.map((row) => [...row]);
    const newVelX = velocityX.map((row) => [...row]);
    const newVelZ = velocityZ.map((row) => [...row]);

    // tambahkan hujan per cell
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        newFlood[i][j] +=
          (rainPerStep * (lulcCoeff[LULC.data[i][j]] || 0.5)) / 1000; // mm -> m
      }
    }

    // update level air tanki
    tankiList.forEach((t) => {
      // hitung dasar tanki dari terrain rata-rata di area tanki
      let sum = 0,
        count = 0;
      const startX = Math.max(0, Math.floor(t.x - t.l / 2));
      const endX = Math.min(cols - 1, Math.ceil(t.x + t.l / 2));
      const startZ = Math.max(0, Math.floor(t.z - t.w / 2));
      const endZ = Math.min(rows - 1, Math.ceil(t.z + t.w / 2));

      for (let i = startZ; i <= endZ; i++) {
        for (let j = startX; j <= endX; j++) {
          sum += demData[i][j];
          count++;
          if (t.tankiTertanam) demData[i][j] = -1; // tandai area tertanam
        }
      }
      const terrainHeight = sum / count;
      t.computeYBase(terrainHeight);

      t.absorb(newFlood, demData);
    });

    // lakukan flow step
    const res = flowStep(demData, newFlood, rows, cols, coef);

    set({
      floodDepth: res.newDepth,
      velocityX: res.velocityX,
      velocityZ: res.velocityZ,
      currentStep: currentStep + 1,
    });
  },
}));
