import { useRef, useEffect } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { Vector3, Quaternion, Euler } from "three";
import { useSpectatorControl } from "../hooks/useSpectatorControl";

export default function SpectatorControls() {
    const enabled = useSpectatorControl((state) => state.enabled);
    const speed = useSpectatorControl((state) => state.speed);
    const sprintMultiplier = useSpectatorControl((state) => state.sprintMultiplier);
    const scrollSpeed = useSpectatorControl((state) => state.scrollSpeed);

    const { camera, gl } = useThree();
    const move = useRef({ forward: 0, back: 0, left: 0, right: 0, up: 0, down: 0, shift: false });
    const yaw = useRef(0);
    const pitch = useRef(0);
    const quat = useRef(new Quaternion());
    const euler = useRef(new Euler(0, 0, 0, "YXZ"));

    // Keyboard movement
    useEffect(() => {
        const onKeyDown = (e) => {
            switch (e.code) {
                case "KeyW": move.current.forward = 1; break;
                case "KeyS": move.current.back = 1; break;
                case "KeyA": move.current.left = 1; break;
                case "KeyD": move.current.right = 1; break;
                case "KeyQ": move.current.down = 1; break;
                case "KeyE": move.current.up = 1; break;
                case "ShiftLeft":
                case "ShiftRight": move.current.shift = true; break;
            }
        };
        const onKeyUp = (e) => {
            switch (e.code) {
                case "KeyW": move.current.forward = 0; break;
                case "KeyS": move.current.back = 0; break;
                case "KeyA": move.current.left = 0; break;
                case "KeyD": move.current.right = 0; break;
                case "KeyQ": move.current.down = 0; break;
                case "KeyE": move.current.up = 0; break;
                case "ShiftLeft":
                case "ShiftRight": move.current.shift = false; break;
            }
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, []);

    // Mouse look (pointer lock)
    useEffect(() => {
        const canvas = gl.domElement;
        const clickHandler = () => {
            if (!enabled) return;
            canvas.requestPointerLock()
        };
        const mouseMove = (e) => {
            if (document.pointerLockElement !== canvas) return;
            const sensitivity = 0.002;
            yaw.current -= e.movementX * sensitivity;
            pitch.current -= e.movementY * sensitivity;
            pitch.current = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch.current));
        };
        canvas.addEventListener("click", clickHandler);
        document.addEventListener("mousemove", mouseMove);
        return () => {
            canvas.removeEventListener("click", clickHandler);
            document.removeEventListener("mousemove", mouseMove);
        };
    }, [gl.domElement, enabled]);

    // Scroll zoom
    useEffect(() => {
        const canvas = gl.domElement;
        const onWheel = (e) => {
            camera.fov = Math.min(Math.max(20, camera.fov + e.deltaY * scrollSpeed), 120);
            camera.updateProjectionMatrix();
        };
        canvas.addEventListener("wheel", onWheel);
        return () => canvas.removeEventListener("wheel", onWheel);
    }, [camera, gl.domElement, scrollSpeed]);

    // Frame update
    useFrame((state, delta) => {
        // if (!enabled) return;

        const dir = new Vector3();
        camera.getWorldDirection(dir);
        const right = new Vector3().crossVectors(dir, camera.up).normalize();
        const up = new Vector3(0, 1, 0);
        const currentSpeed = speed * (move.current.shift ? sprintMultiplier : 1);

        // Movement
        camera.position.add(dir.clone().multiplyScalar(currentSpeed * (move.current.forward - move.current.back) * delta));
        camera.position.add(right.clone().multiplyScalar(currentSpeed * (move.current.right - move.current.left) * delta));
        camera.position.add(up.clone().multiplyScalar(currentSpeed * (move.current.up - move.current.down) * delta));

        // Quaternion rotation (yaw-pitch)
        euler.current.set(pitch.current, yaw.current, 0);
        quat.current.setFromEuler(euler.current);
        camera.quaternion.copy(quat.current);
    });

    return null;
}
