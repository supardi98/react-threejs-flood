import * as THREE from "three";

export function velocityColor(v) {
  const c = new THREE.Color();
  if (v < 0.2) c.set(0x1e90ff);
  else if (v < 0.5) c.set(0x00ff00);
  else if (v < 1.0) c.set(0xffff00);
  else c.set(0xff4500);
  return c;
}
