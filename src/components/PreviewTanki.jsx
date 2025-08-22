import { useRef } from "react";
import { useFloodStore } from "../hooks/useFloodSimulation";
import { useFrame } from "@react-three/fiber";

export default function PreviewTanki({ updateInterval = 100 }) {
    const previewRef = useRef();

    const DEM = useFloodStore((s) => s.DEM);
    const dx = DEM?.dx || 1;

    const isAddingTanki = useFloodStore((s) => s.isAddingTanki);
    const previewTankiPos = useFloodStore((s) => s.previewTankiPos);
    const previewTankiTransform = useFloodStore((s) => s.previewTankiTransform);

    const lastUpdateRef = useRef(0);

    useFrame((state) => {
        const now = state.clock.elapsedTime * 1000;
        if (now - lastUpdateRef.current < updateInterval) return;

        if (previewRef.current && previewTankiPos && isAddingTanki) {
            previewRef.current.position.set(
                previewTankiPos.x / dx,
                previewTankiPos.y / dx,
                previewTankiPos.z / dx
            );
        }
        lastUpdateRef.current = now;
    });

    if (!isAddingTanki || !previewTankiPos) return null;

    return (
        <mesh ref={previewRef}>
            {/* boxGeometry: width (X), height (Y), depth (Z) */}
            <boxGeometry
                args={[
                    previewTankiTransform.l / dx, // panjang → X
                    previewTankiTransform.d / dx, // kedalaman → Y
                    previewTankiTransform.w / dx, // lebar → Z
                ]}
            />
            <meshPhongMaterial
                color={0x00ff00}
                transparent
                opacity={0.3}
                wireframe
            />
        </mesh>
    );
}
