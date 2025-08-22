import { useFloodStore } from "../hooks/useFloodSimulation";
import Terrain from "./Terrain";
import Water from "./Water";
import TankisLayer from "./models/TankiLayer";
import CameraTracker from "./CameraTracker";
import SpectatorControls from "./SpectatorControls";
import PreviewTanki from "./PreviewTanki";
import PumpsLayer from "./models/PumpLayer";


export default function FloodSimulation({ DEM, LULC, lulcColor, texture = null }) {
    const currentStep = useFloodStore((s) => s.currentStep);

    return (
        <>
            <CameraTracker />
            <ambientLight intensity={1} />
            <directionalLight position={[DEM.width, DEM.height * 2, DEM.width]}
                intensity={1.2} />
            <SpectatorControls />
            <Terrain DEM={DEM} LULC={LULC} lulcColor={lulcColor} texture={texture} />
            {currentStep > 0 && (
                <Water DEM={DEM} />
            )}
            {/* editing preview */}
            <PreviewTanki />

            {/* layers */}
            <TankisLayer DEM={DEM} />
            <PumpsLayer DEM={DEM} />
        </>
    );
}
