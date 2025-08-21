import { useFloodStore } from "../hooks/useFloodSimulation";
import Terrain from "./Terrain";
import Water from "./Water";
import Tanki from "./Tanki";
import CameraTracker from "./CameraTracker";
import SpectatorControls from "./SpectatorControls";
import PreviewTanki from "./PreviewTanki";


export default function FloodSimulation({ DEM, LULC, lulcColor }) {
    const currentStep = useFloodStore((s) => s.currentStep);

    return (
        <>
            <CameraTracker />
            <ambientLight intensity={0.5} />
            <directionalLight position={[DEM.width, DEM.height * 2, DEM.width]}
                intensity={1.2} />
            <SpectatorControls />
            <Terrain DEM={DEM} LULC={LULC} lulcColor={lulcColor} />
            {currentStep > 0 && (
                <Water DEM={DEM} />
            )}
            <PreviewTanki />
            <Tanki DEM={DEM} />
        </>
    );
}
