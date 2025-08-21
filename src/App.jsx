import { Canvas } from "@react-three/fiber"
import FloodSimulation from "./components/FloodSimulation"
import SimulationControls from "./components/SimulationControls";
import { useEffect } from "react";
import { loadTiff } from "./utils/tiffLoader";
import { useFloodStore } from "./hooks/useFloodSimulation";
import { Html } from "@react-three/drei";
import { Perf } from "r3f-perf";

const lulcCoeff = { 1: 0.2, 2: 0.9, 3: 0.5, 4: 0.0 };
const lulcColor = { 1: 0x228b22, 2: 0x808080, 3: 0xffd700, 4: 0x1e90ff };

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
      const dem = await loadTiff("/semarang/dem.tif");
      const lulc = await loadTiff("/semarang/lulc.tif");
      setDEM(dem);
      setLULC(lulc);
      setLULCCoeff(lulcCoeff);
      initArrays(dem.height, dem.width);
      setRainSchedule([{ hour: 1, mm: 50 }], 10);
    }
    fetchData();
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
          <FloodSimulation DEM={DEM} LULC={LULC} lulcColor={lulcColor} />
        )}
        <Perf position="bottom-right" />
      </Canvas>
    </>
  )
}

export default App