import { useRef } from "react";
import { useFloodStore } from "../hooks/useFloodSimulation";
import { useFrame } from "@react-three/fiber";

export default function PreviewTanki({ updateInterval = 100 }) {
    const previewRef = useRef();
    const isAddingTanki = useFloodStore((s) => s.isAddingTanki);
    const previewTankiPos = useFloodStore((s) => s.previewTankiPos);

    const lastUpdateRef = useRef(0);
    useFrame((state) => {
        const now = state.clock.elapsedTime * 1000;
        if (now - lastUpdateRef.current < updateInterval) return; // update every

        if (previewRef.current && previewTankiPos && isAddingTanki) {
            // Update position of the preview mesh
            if (previewTankiPos.x != previewRef.current.position.x ||
                previewTankiPos.y != previewRef.current.position.y ||
                previewTankiPos.z != previewRef.current.position.z) {
                // log time
                console.log(
                    `PreviewTanki: Updating previewTankiPos to (${previewTankiPos.x}, ${previewTankiPos.y}, ${previewTankiPos.z}) at ${new Date().toLocaleTimeString()}`
                );
                previewRef.current.position.set(
                    previewTankiPos.x,
                    previewTankiPos.y,
                    previewTankiPos.z
                );
            } else {
                console.log("PreviewTanki: Preview tanki position unchanged, skipping update");
            }
        }
    });

    if (!isAddingTanki || !previewTankiPos) return null;

    return (
        <mesh ref={previewRef}>
            <boxGeometry args={[2, 1, 2]} />
            <meshPhongMaterial
                color={0x00ff00}
                transparent
                opacity={0.3}
                wireframe
            />
        </mesh>
    );
}