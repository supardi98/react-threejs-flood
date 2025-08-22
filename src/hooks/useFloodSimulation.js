import { create } from "zustand";
import { flowStep } from "../utils/flowStep";
import Tanki from "../models/tanki";
import Pump from "../models/Pump";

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
    // new Tanki({
    //   id: 1,
    //   x: 5,
    //   z: 5,
    //   l: 2,
    //   w: 2,
    //   d: 1.5,
    //   color: 0xff0000,
    //   tankiTertanam: false,
    // }),
    // new Tanki({
    //   id: 2,
    //   x: 10,
    //   z: 8,
    //   l: 3,
    //   w: 2,
    //   d: 2,
    //   color: 0x00ff00,
    //   tankiTertanam: true,
    //   fractionTertanam: 0.7,
    // }),
    // new Tanki({
    //   id: 3,
    //   x: 15,
    //   z: 12,
    //   l: 2,
    //   w: 2,
    //   d: 1,
    //   color: 0x0000ff,
    //   tankiTertanam: true,
    //   fractionTertanam: 1,
    // }),
  ],
  isAddingTanki: false, // untuk menandai apakah sedang dalam mode penambahan tanki
  previewTankiTransform: null,
  previewTankiPos: null, // untuk preview tanki yang akan ditambahkan
  setIsAddingTanki: (isAddingTanki, previewTankiTransform) => {
    // log time
    console.log(
      `useFloodStore: Setting isAddingTanki to ${isAddingTanki} at ${new Date().toLocaleTimeString()}`
    );
    set({ isAddingTanki, previewTankiTransform });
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
  addTanki: (tanki) =>
    set((state) => ({ tankiList: [...state.tankiList, tanki] })),
  removeTanki: (id) =>
    set((state) => ({
      tankiList: state.tankiList.filter((t) => t.id !== id),
    })),

  // pompa
  pumps: [
    // new Pump({
    //   id: "pump1",
    //   from: { x: 4, z: 9 },
    //   to: { x: 15, z: 15 },
    //   speed: 30, // m3/min
    // }),
  ], // daftar pompa
  isAddingPump: false, // untuk menandai apakah sedang dalam mode penambahan pompa
  previewPumpPos: null, // untuk preview pompa yang akan ditambahkan
  timestep: 10,
  setIsAddingPump: (isAdding) => {
    console.log(
      `useFloodStore: Setting isAddingPump to ${isAdding} at ${new Date().toLocaleTimeString()}`
    );
    set({ isAddingPump: isAdding });
  },
  setPreviewPumpPos: (pos) => {
    if (
      get().previewPumpPos &&
      get().previewPumpPos.x === pos.x &&
      get().previewPumpPos.y === pos.y &&
      get().previewPumpPos.z === pos.z
    ) {
      console.log(
        "useFloodStore: Preview pump position unchanged, skipping update"
      );
      return;
    }
    console.log(
      `useFloodStore: Setting previewPumpPos to (${pos.x}, ${pos.y}, ${
        pos.z
      }) at ${new Date().toLocaleTimeString()}`
    );
    set({ previewPumpPos: pos });
  },
  setPumps: (pumps) => set({ pumps }),
  getPumpById: (id) => get().pumps.find((p) => p.id === id),
  getPumps: () => get().pumps,
  getPumpCount: () => get().pumps.length,
  addPump: (pump) => set((state) => ({ pumps: [...state.pumps, pump] })),
  removePump: (id) =>
    set((state) => ({ pumps: state.pumps.filter((p) => p.id !== id) })),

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

  // timestep dalam menit
  setRainSchedule: (schedule, timestep = 10) => {
    // hitung berapa step per jam
    set({ timestep });
    const stepsPerHour = 60 / timestep;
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
    get().tankiList.forEach((t) => t.reset());
  },

  // step simulasi
  simulateStep: () => {
    const {
      timestep,
      DEM,
      LULC,
      lulcCoeff,
      currentStep,
      rainSteps,
      floodDepth,
      velocityX,
      velocityZ,
      tankiList,
      pumps,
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

    const rainPerStep = rainSteps[currentStep]; // mm
    // const rows = DEM.height;
    // const cols = DEM.width;
    // const dx = DEM.dx || 1;
    // const dt = 600;
    // const vmax = 1;
    // const cfl = (vmax * dt) / dx;
    // const coef = Math.min(1, 0.5 / cfl);

    // const demData = DEM.data.map((row) => [...row]);
    // const newFlood = floodDepth.map((row) => [...row]);
    // const newVelX = velocityX.map((row) => [...row]);
    // const newVelZ = velocityZ.map((row) => [...row]);

    // lakukan flow step
    const res = flowStep(
      DEM,
      tankiList,
      pumps,
      floodDepth,
      rainPerStep,
      timestep,
      lulcCoeff,
      LULC
    );

    // update dasar tanki & serap air dari sekitarnya
    // tankiList.forEach((t) => {
    //   let sum = 0,
    //     count = 0;
    //   const startX = Math.max(0, Math.floor(t.x - t.l / 2));
    //   const endX = Math.min(cols - 1, Math.ceil(t.x + t.l / 2));
    //   const startZ = Math.max(0, Math.floor(t.z - t.w / 2));
    //   const endZ = Math.min(rows - 1, Math.ceil(t.z + t.w / 2));

    //   for (let i = startZ; i <= endZ; i++) {
    //     for (let j = startX; j <= endX; j++) {
    //       sum += DEM.data[i][j];
    //       count++;
    //     }
    //   }
    //   const terrainHeight = sum / count;
    //   t.computeYBase(terrainHeight);

    //   // serap air dari cell sekitar
    //   t.absorb(res.newDepth, demData);
    // });

    // update hasil tanki tertanam -> depth cell = depth tanki
    // tankiList.forEach((t) => {
    //   if (t.tankiTertanam) {
    //     const depth = t.getDepth();
    //     const startX = Math.max(0, Math.floor(t.x - t.l / 2));
    //     const endX = Math.min(cols - 1, Math.ceil(t.x + t.l / 2));
    //     const startZ = Math.max(0, Math.floor(t.z - t.w / 2));
    //     const endZ = Math.min(rows - 1, Math.ceil(t.z + t.w / 2));
    //     for (let i = startZ; i <= endZ; i++) {
    //       for (let j = startX; j <= endX; j++) {
    //         res.newDepth[i][j] = depth; // sync cell depth dengan isi tanki
    //       }
    //     }
    //   }
    // });

    // pumps.forEach((pump) => {
    //   console.log(`Pump ${pump.id} at (${pump.x}, ${pump.z})`);
    //   console.log("Old depth:", res.newDepth[pump.to.z][pump.to.x]);
    //   const amount = pump.transfer(res.newDepth, timestep);
    //   console.log("Pump", pump.id, "transferred", amount, "m3");
    //   console.log("New depth From:", res.newDepth[pump.from.z][pump.from.x]);
    //   console.log("New depth To:", res.newDepth[pump.to.z][pump.to.x]);

    //   res.newDepth[pump.from.z][pump.from.x] = 0;
    //   res.newDepth[pump.to.z][pump.to.x] = 0;
    // });

    set({
      floodDepth: res.newDepth,
      velocityX: res.velocityX,
      velocityZ: res.velocityZ,
      currentStep: currentStep + 1,
    });
  },
}));
