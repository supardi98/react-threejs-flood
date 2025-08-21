import { create } from "zustand";

export const useCameraStore = create((set) => ({
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  fov: 75,
  zoom: 1,

  setCamera: (pos, rot, fov = 75, zoom = 1) =>
    set({ position: pos, rotation: rot, fov, zoom }),
}));
