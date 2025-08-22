import { Canvas } from "@react-three/fiber"
import FloodSimulation from "./components/FloodSimulation"
import SimulationControls from "./components/SimulationControls";
import { useEffect, useState } from "react";
import { loadTiff } from "./utils/tiffLoader";
import { useFloodStore } from "./hooks/useFloodSimulation";
import { Html } from "@react-three/drei";
import { Perf } from "r3f-perf";
import { RepeatWrapping, TextureLoader } from "three";

// 0 : kosong
// 1 : lahan terbangun
// 2 : air
// 3 : agri
const lulcCoeff = { 0: 0.0, 1: 10, 2: 2, 3: 30 };
const lulcColor = { 0: 0x000000, 1: 0x808080, 2: 0x1e90ff, 3: 0x228b22 };

const folder = "/sidoarjo/";
const App = () => {
  const DEM = useFloodStore((s) => s.DEM);
  const LULC = useFloodStore((s) => s.LULC);
  const setDEM = useFloodStore((s) => s.setDEM);
  const setLULC = useFloodStore((s) => s.setLULC);
  const setLULCCoeff = useFloodStore((s) => s.setLULCCoeff);
  const setRainSchedule = useFloodStore((s) => s.setRainSchedule);
  const initArrays = useFloodStore((s) => s.initArrays);

  useEffect(() => {
    async function fetchData() {
      const dem = await loadTiff(folder + "dem.tif");
      const lulc = await loadTiff(folder + "lulc.tif");
      setDEM(dem);
      setLULC(lulc);
      setLULCCoeff(lulcCoeff);
      initArrays(dem.height, dem.width);
      setRainSchedule([{ hour: 1, mm: 50 }], 1);
    }
    fetchData();
  }, []);

  const [texture, setTexture] = useState(null);

  useEffect(() => {
    async function loadTexture() {
      try {
        const tex = await new Promise((resolve, reject) => {
          new TextureLoader().load(
            folder + "texture.jpg",
            resolve,
            undefined,
            reject
          );
        });
        tex.wrapS = tex.wrapT = RepeatWrapping;
        tex.repeat.set(1, 1);
        setTexture(tex);
      } catch (e) {
        console.warn("Texture tidak ditemukan, akan pakai warna LULC saja.");
      }
    }
    loadTexture();
  }, []);


  return (
    <>
      <SimulationControls />
      <Canvas
        camera={{
          far: 10000,
        }}
        // camera={{
        //   position: [4602 / 2, 3000, 4114 / 2 + 2000],
        //   fov: 45,
        //   near: 0.1,
        //   far: 20000, // jauh lebih besar dari terrain
        // }}
        // camera={{ position: [(DEM?.width || 1), 3000, (DEM?.height || 1)], fov: 45, near: 0.1, far: 10000 }}
        style={{ height: "100vh", width: "100vw" }}
      // gl={{ logarithmicDepthBuffer: true }}
      >
        {!DEM || !LULC ? (
          <Html>
            <div>Loading...</div>
          </Html>
        ) : (
          <FloodSimulation DEM={DEM} LULC={LULC} lulcColor={lulcColor} texture={texture} />
        )}
        <Perf position="bottom-right" />
      </Canvas>
    </>
  )
}

export default App