import { useFrame, useThree } from "@react-three/fiber";
import { useCameraStore } from "../hooks/useCamera";
import { useRef } from "react";

export default function CameraTracker({ interval = 100 }) {
    const camera = useThree((state) => state.camera);
    const setCamera = useCameraStore((state) => state.setCamera);
    const lastTimeRef = useRef(0);

    useFrame((state) => {
        const now = state.clock.elapsedTime * 1000; // ms
        if (now - lastTimeRef.current > interval) {
            lastTimeRef.current = now;

            setCamera(
                { x: camera.position.x, y: camera.position.y, z: camera.position.z },
                { x: camera.rotation.x, y: camera.rotation.y, z: camera.rotation.z },
                camera.fov,
                camera.zoom
            );
        }
    });

    return null; // This component currently does not render anything
}