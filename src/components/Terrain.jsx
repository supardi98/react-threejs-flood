import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFloodStore } from "../hooks/useFloodSimulation";
import Tanki from "../models/tanki";

export default function Terrain({ DEM, LULC, lulcColor, texture = null, updateInterval = 100 }) {
    const terrainRef = useRef();
    const proxyRef = useRef();
    const isAddingTanki = useFloodStore((s) => s.isAddingTanki);
    const setIsAddingTanki = useFloodStore((s) => s.setIsAddingTanki);
    const previewTankiTransform = useFloodStore((s) => s.previewTankiTransform);

    const previewTankiPos = useFloodStore((state) => state.previewTankiPos);
    const addTanki = useFloodStore((s) => s.addTanki);
    const setPreviewTankiPos = useFloodStore((s) => s.setPreviewTankiPos);

    const raycaster = useRef(new THREE.Raycaster());

    const { geom } = useMemo(() => {
        if (!DEM || !LULC) return {};
        const rows = DEM.height, cols = DEM.width;
        const geom = new THREE.PlaneGeometry(cols, rows, cols - 1, rows - 1);
        const verts = geom.attributes.position;

        // Set vertex Z sesuai DEM
        for (let i = 0; i < verts.count; i++) {
            const y = Math.floor(i / cols), x = i % cols;
            const demHeight = (DEM.data[y][x] / DEM.maxDEM) * DEM.scaleY; // skala sama dengan sim
            if (demHeight < 0) {
                verts.setZ(i, 0); // pastikan tidak ada nilai negatif
            } else {
                verts.setZ(i, demHeight);
            }
        }

        const colors = [];
        for (let i = 0; i < verts.count; i++) {
            const y = Math.floor(i / cols), x = i % cols;
            const val = LULC.data[y][x];
            const c = new THREE.Color(lulcColor[val] || 0xffffff);
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }
        geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
        geom.computeVertexNormals();

        return { geom, colors };
    }, [DEM, LULC, lulcColor]);

    const lastUpdateRef = useRef(0);

    useFrame((state) => {
        const now = state.clock.elapsedTime * 1000; // ms
        if (now - lastUpdateRef.current < updateInterval) return; // update every

        lastUpdateRef.current = now;

        if (isAddingTanki) {
            // raycaster ke proxy mesh
            raycaster.current.setFromCamera(state.mouse, state.camera);
            if (proxyRef.current) {
                const intersects = raycaster.current.intersectObject(proxyRef.current, false);
                if (intersects.length > 0) {
                    const p = intersects[0].point;
                    const x = Math.round(p.x);
                    const z = Math.round(p.z);

                    // world → grid
                    const col = Math.floor(x + DEM.width / 2);
                    const row = Math.floor(z + DEM.height / 2);
                    const safeCol = Math.min(Math.max(col, 0), DEM.width - 1);
                    const safeRow = Math.min(Math.max(row, 0), DEM.height - 1);

                    let terrainHeight = (DEM.data[safeRow][safeCol] / DEM.maxDEM) * DEM.scaleY;

                    console.log(
                        `PreviewTanki: Setting position to (${x}, ${terrainHeight}, ${z}) at ${new Date().toLocaleTimeString()}`
                    );

                    if (terrainHeight < 0) {
                        terrainHeight = 0; // pastikan tidak ada nilai negatif
                    }
                    setPreviewTankiPos({ x, y: terrainHeight, z });
                }
            }
        }
    });

    const handleClick = (e) => {
        e.stopPropagation();

        setIsAddingTanki(false);

        // id = random integer
        const id = Math.floor(Math.random() * 10000);



        const rows = DEM.data.length;
        const cols = DEM.data[0].length;

        const offsetX = -cols / 2;
        const offsetZ = -rows / 2;

        const x = previewTankiPos.x - (offsetX + 0.5);
        const z = previewTankiPos.z - (offsetZ + 0.5);

        const l = previewTankiTransform.l;
        const w = previewTankiTransform.w;
        const d = previewTankiTransform.d;

        addTanki(new Tanki({
            id: id,
            x: x,
            // yBase: previewTankiPos.y,
            z: z,
            l: l ? parseFloat(l) : 2,
            w: w ? parseFloat(w) : 2,
            d: d ? parseFloat(d) : 1.5,
            fractionTertanam: 1,
            color: 0xff0000,
            tankiTertanam: true,
        }));
    };

    if (!geom) return null;

    return (
        <>
            <mesh ref={terrainRef} geometry={geom} rotation-x={-Math.PI / 2}
                onClick={isAddingTanki ? handleClick : null}

            // onPointerMove={isAddingTanki && handleMove} onClick={isAddingTanki && handleClick}
            >
                {texture ? <meshStandardMaterial map={texture} side={THREE.DoubleSide} /> : <meshPhongMaterial vertexColors side={THREE.DoubleSide} />
                }
            </mesh>
            <mesh ref={proxyRef} rotation-x={-Math.PI / 2}>
                <planeGeometry args={[DEM.width, DEM.height, 1, 1]} />
                <meshBasicMaterial visible={false} />
            </mesh>
        </>
    );
}
