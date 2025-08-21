import { create } from "zustand";

export const useSpectatorControl = create((set) => ({
  enabled: true,
  speed: 50,
  sprintMultiplier: 3,
  scrollSpeed: 0.05,
  toggle: () => set((state) => ({ enabled: !state.enabled })),
  setEnabled: (enabled) => set({ enabled }),
  setDisabled: () => set({ enabled: false }),
  setSpeed: (speed) => set({ speed }),
  setSprintMultiplier: (multiplier) => set({ sprintMultiplier: multiplier }),
  setScrollSpeed: (speed) => set({ scrollSpeed: speed }),
  reset: () =>
    set({ enabled: false, speed: 50, sprintMultiplier: 3, scrollSpeed: 0.05 }),
}));
