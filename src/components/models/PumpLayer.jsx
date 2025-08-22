// components/Pump.jsx
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useFloodStore } from "../../hooks/useFloodSimulation";
import { Html } from "@react-three/drei";

/**
 * Helper: konversi koordinat grid (x,z) ke world space,
 * tingginya mengikuti permukaan DEM + floodDepth (agar selang/partikel di atas air).
 */
function gridToWorld({ x, z }, DEM, floodDepth, lift = 0.3) {
    const worldX = x - DEM.width / 2;
    const worldZ = z - DEM.height / 2;

    let demY = DEM.data?.[z]?.[x] ?? 0;
    if (DEM.maxDEM && DEM.scaleY) {
        demY = Math.max(0, (demY / DEM.maxDEM) * DEM.scaleY);
    }

    const depth = floodDepth?.[z]?.[x] ?? 0;
    const waterY = demY + depth * 20; // konsisten dengan Water.jsx
    return new THREE.Vector3(worldX, waterY + lift, worldZ);
}

/**
 * Buat transform untuk cylinder dari p1 ke p2.
 */
function makeCylinderTransform(p1, p2, radius = 0.06) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);

    // cylinder default membentang di sumbu Y; samakan orientasi ke arah dir
    const quat = new THREE.Quaternion();
    const yAxis = new THREE.Vector3(0, 1, 0);
    if (len > 1e-6) {
        quat.setFromUnitVectors(yAxis, dir.clone().normalize());
    }

    return { position: mid, quaternion: quat, length: len, radius };
}

/**
 * Komponen satu pompa.
 * pump: { id, from: {x,z}, to: {x,z}, speed }  // speed: skalar (m/step atau unit internal)
 */
export function PumpLayer({ pump, DEM, color = 0x1e90ff, particleCount = 60 }) {
    const floodDepth = useFloodStore((s) => s.floodDepth);
    const running = useFloodStore((s) => s.running);
    const instRef = useRef();
    const labelRef = useRef();

    // posisi world dari from / to (update setiap frame karena water level bisa berubah)
    const fromWorldRef = useRef(new THREE.Vector3());
    const toWorldRef = useRef(new THREE.Vector3());

    // buffer progres partikel 0..1
    const progress = useMemo(() => {
        // seeded distribusi awal menyebar sepanjang selang
        return Float32Array.from({ length: particleCount }, (_, i) => i / particleCount);
    }, [particleCount]);

    // Geometri & material
    const sphereGeo = useMemo(() => new THREE.SphereGeometry(0.08, 8, 8), []);
    const particleMat = useMemo(
        () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }),
        [color]
    );

    const coneGeo = useMemo(() => new THREE.ConeGeometry(0.2, 0.6, 8), []);
    const coneMat = useMemo(() => new THREE.MeshStandardMaterial({ color }), [color]);

    // selang (cylinder) dibuat ulang bila panjang berubah → kita pakai primitive geometry + transform
    const cylGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.06, 1, 8), []);
    const cylMat = useMemo(
        () => new THREE.MeshStandardMaterial({ color: 0x1371c3, metalness: 0.1, roughness: 0.6 }),
        []
    );
    const cylRef = useRef();
    const arrowRef = useRef();
    const tmpObj = useMemo(() => new THREE.Object3D(), []);

    useFrame((state, delta) => {
        if (!DEM || !instRef.current) return;

        // Recompute world endpoints (mengikuti permukaan terkini)
        const fw = gridToWorld(pump.from, DEM, floodDepth, 0.35);
        const tw = gridToWorld(pump.to, DEM, floodDepth, 0.35);
        fromWorldRef.current.copy(fw);
        toWorldRef.current.copy(tw);


        // Update cylinder (pipa)
        const { position, quaternion, length } = makeCylinderTransform(fw, tw);
        if (cylRef.current) {
            cylRef.current.position.copy(position);
            cylRef.current.quaternion.copy(quaternion);
            cylRef.current.scale.set(1, length, 1); // geometry height = 1, kita scale Y = length
        }

        // Update panah di ujung "to"
        if (arrowRef.current) {
            arrowRef.current.position.copy(tw);
            // arah panah sama dengan arah selang
            const dir = new THREE.Vector3().subVectors(tw, fw).normalize();
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
            arrowRef.current.quaternion.copy(quat);
            // naikkan dikit
            arrowRef.current.position.addScaledVector(dir, 0.3);
        }

        // Update label di tengah

        if (labelRef.current) {
            labelRef.current.position.copy(tw);
        }

        // Animasi partikel aliran
        const speedVis = Math.max(0.25, pump.speed || 1) * (running ? 1 : 0.2); // lebih lambat saat pause
        for (let i = 0; i < progress.length; i++) {
            // gerak sepanjang 0..1 dan loop
            progress[i] += (speedVis * delta) / Math.max(0.2, length);
            if (progress[i] > 1) progress[i] -= 1;

            // posisi partikel di antara fw -> tw
            const p = progress[i];
            const pos = new THREE.Vector3().lerpVectors(fw, tw, p);

            // sedikit noise sinus untuk efek turbulensi
            const n = Math.sin((p + state.clock.elapsedTime) * 6.283) * 0.05;
            pos.y += n;

            tmpObj.position.copy(pos);
            tmpObj.scale.setScalar(1);
            tmpObj.rotation.set(0, 0, 0);
            tmpObj.updateMatrix();
            instRef.current.setMatrixAt(i, tmpObj.matrix);

            // opsional: pudar di awal/akhir
            // instanced color per-partikel bisa ditambahkan bila perlu
        }
        instRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <group>
            {/* Selang / pipa */}
            <mesh ref={cylRef} geometry={cylGeo} material={cylMat} />

            {/* Panah arah aliran di ujung "to" */}
            <mesh ref={arrowRef} geometry={coneGeo} material={coneMat} />

            {/* Partikel aliran */}
            <instancedMesh ref={instRef} args={[sphereGeo, particleMat, particleCount]} />

            <Html ref={labelRef} center position={[0, 0.5, 0]}>
                <div style={{ width: "160px" }}>
                    <div style={{
                        color: "white",
                        fontSize: "12px",
                        background: "rgba(0,0,0,0.5)",
                        padding: "2px 4px",
                        borderRadius: "2px",
                    }}>
                        <div className="label">{pump.id}</div>
                        <div className="label">{pump.speed}</div>
                        <div className="label">{pump.from}</div>
                        <div className="label">{pump.to}</div>
                        <div className="label">{pump.transferred}</div>
                    </div>
                </div>
            </Html>
        </group>
    );
}

/**
 * Render semua pompa dari store (s.floodStore.pumps)
 * pump: { id, from:{x,z}, to:{x,z}, speed }
 */
export default function PumpsLayer({ DEM, color = 0x1e90ff, particleCount = 60 }) {
    const pumps = useFloodStore((s) => s.pumps || []);
    if (!DEM || pumps.length === 0) return null;

    return (
        <group>
            {pumps.map((pump) => (
                <PumpLayer
                    key={pump.id}
                    pump={pump}
                    DEM={DEM}
                    color={color}
                    particleCount={particleCount}
                />
            ))}
        </group>
    );
}
