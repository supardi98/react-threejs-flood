import React, { useRef, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { velocityColor } from "../utils/velocityColor";
import { useFloodStore } from "../hooks/useFloodSimulation";

export default function Water({
    DEM,
    demStep = 4,
    stepArrow = 8,
    updateInterval = 1000
}) {
    const floodDepth = useFloodStore((s) => s.floodDepth);
    const velocityX = useFloodStore((s) => s.velocityX);
    const velocityZ = useFloodStore((s) => s.velocityZ);

    const meshRef = useRef();
    const arrowMeshRef = useRef();
    const dummy = useMemo(() => new THREE.Object3D(), []);
    const lastUpdateRef = useRef(0);

    // Geometry
    const geom = useMemo(() => {
        if (!DEM) return null;
        const rows = Math.floor(DEM.height / demStep);
        const cols = Math.floor(DEM.width / demStep);
        const g = new THREE.PlaneGeometry(DEM.width, DEM.height, cols - 1, rows - 1);

        const colors = new Float32Array(g.attributes.position.count * 3); // r,g,b
        const alphas = new Float32Array(g.attributes.position.count);     // alpha
        g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
        g.setAttribute("alpha", new THREE.BufferAttribute(alphas, 1));

        return g;
    }, [DEM, demStep]);

    // Arrow instancing
    const arrowCount = useMemo(() => {
        if (!DEM) return 0;
        return Math.ceil(DEM.height / stepArrow) * Math.ceil(DEM.width / stepArrow);
    }, [DEM, stepArrow]);

    const arrowGeometry = useMemo(() => new THREE.ConeGeometry(0.2, 1, 4), []);
    const arrowMaterial = useMemo(() => new THREE.MeshPhongMaterial({ color: 0xff0000 }), []);

    // Shader material
    const waterMaterial = useMemo(() => {
        return new THREE.ShaderMaterial({
            vertexColors: true,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
                uTime: { value: 0 },        // waktu untuk animasi gelombang
                waveAmplitude: { value: 0.5 }, // tinggi gelombang
                waveFrequency: { value: 2.0 }  // frekuensi gelombang
            },
            vertexShader: `
            uniform float uTime;
            uniform float waveAmplitude;
            uniform float waveFrequency;

            attribute float alpha;
            varying vec3 vColor;
            varying float vAlpha;

            void main() {
                vColor = color;
                vAlpha = alpha;

                vec3 pos = position;

                // gelombang campuran (2 arah)
                float wave1 = sin(pos.x * waveFrequency + uTime);
                float wave2 = cos(pos.z * waveFrequency * 0.7 + uTime * 1.2);

                // gabungkan wave1 & wave2
                pos.y += (wave1 + wave2) * 0.5 * waveAmplitude;

                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
        `,
            fragmentShader: `
            varying vec3 vColor;
            varying float vAlpha;
            void main() {
                gl_FragColor = vec4(vColor, vAlpha);
            }
        `
        });
    }, []);

    useFrame((state) => {
        if (!geom || !DEM) return;
        waterMaterial.uniforms.uTime.value = state.clock.elapsedTime;

        const now = state.clock.elapsedTime * 1000;
        if (now - lastUpdateRef.current < updateInterval) return;
        lastUpdateRef.current = now;

        const rows = Math.floor(DEM.height / demStep);
        const cols = Math.floor(DEM.width / demStep);
        const vertices = geom.attributes.position;
        const colors = geom.attributes.color.array;
        const alphas = geom.attributes.alpha.array;

        let maxDepth = 0;
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const d = floodDepth?.[i * demStep]?.[j * demStep] ?? 0;
                if (d > maxDepth) maxDepth = d;
            }
        }

        for (let i = 0; i < vertices.count; i++) {
            const y = Math.floor(i / cols);
            const x = i % cols;
            let demHeight = DEM.data[y * demStep][x * demStep] / DEM.maxDEM * DEM.scaleY;
            if (demHeight < 0) demHeight = 0;

            const depth = floodDepth?.[y * demStep]?.[x * demStep] ?? 0;
            vertices.setZ(i, demHeight + depth * DEM.scaleY / DEM.maxDEM);

            // warna warna berdasarkan kedalaman, diambil dari 0 sampai maxDepth
            const t = maxDepth > 0 ? depth / maxDepth : 0;
            const c = velocityColor(t);
            alphas[i] = depth > 0 ? 0.7 : 0; // depth → alpha

            // warna vmag berdasarkan kecepatan
            // const vmag = Math.sqrt(
            //     (velocityX?.[y * demStep]?.[x * demStep] ?? 0) ** 2 +
            //     (velocityZ?.[y * demStep]?.[x * demStep] ?? 0) ** 2
            // );
            // const c = velocityColor(vmag);
            // alphas[i] = Math.min(Math.max(depth / 5, 0.15), 0.8); // depth → alpha

            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;

        }

        vertices.needsUpdate = true;
        geom.attributes.color.needsUpdate = true;
        geom.attributes.alpha.needsUpdate = true;

        // Update arrow instanced mesh
        if (arrowMeshRef.current) {
            let idx = 0;
            for (let i = 0; i < DEM.height; i += stepArrow) {
                for (let j = 0; j < DEM.width; j += stepArrow) {
                    const vx = velocityX?.[i]?.[j] ?? 0;
                    const vz = velocityZ?.[i]?.[j] ?? 0;
                    const vel = new THREE.Vector3(vx, 0, vz);

                    dummy.position.set(j - DEM.width / 2, (floodDepth?.[i]?.[j] ?? 0) * 20 + 0.5, i - DEM.height / 2);

                    if (vel.length() > 0) {
                        vel.normalize();
                        dummy.rotation.y = Math.atan2(vel.x, vel.z);
                        dummy.scale.set(1, Math.min(vel.length() * 5, 1), 1);
                    } else {
                        dummy.scale.set(0.01, 0.01, 0.01);
                    }

                    dummy.updateMatrix();
                    arrowMeshRef.current.setMatrixAt(idx++, dummy.matrix);
                }
            }
            arrowMeshRef.current.instanceMatrix.needsUpdate = true;
        }
    });

    if (!geom) return null;

    return (
        <>
            <mesh ref={meshRef} geometry={geom} rotation-x={-Math.PI / 2} material={waterMaterial} wireframe />
            {/* {arrowCount > 0 && (
                <instancedMesh ref={arrowMeshRef} args={[arrowGeometry, arrowMaterial, arrowCount]} />
            )} */}
        </>
    );
}
