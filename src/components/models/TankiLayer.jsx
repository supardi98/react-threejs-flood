import { Html } from "@react-three/drei";
import { useFloodStore } from "../../hooks/useFloodSimulation";

export default function TankisLayer({ DEM }) {
    const tankiList = useFloodStore(s => s.tankiList);
    const rows = DEM.data.length;
    const cols = DEM.data[0].length;
    const dx = DEM.dx || 1;
    const offsetX = -cols / 2;
    const offsetZ = -rows / 2;

    return (
        <>
            {tankiList.map(t => {
                // hitung rata-rata terrain di area tanki
                let sum = 0, count = 0;
                const startX = Math.max(0, Math.floor(t.x - t.l / 2));
                const endX = Math.min(cols - 1, Math.ceil(t.x + t.l / 2));
                const startZ = Math.max(0, Math.floor(t.z - t.w / 2));
                const endZ = Math.min(rows - 1, Math.ceil(t.z + t.w / 2));

                for (let i = startZ; i <= endZ; i++) {
                    for (let j = startX; j <= endX; j++) {
                        sum += DEM.data[i][j];
                        count++;
                    }
                }
                const terrainHeight = sum / count / 10;

                t.computeYBase(terrainHeight); // hitung dasar tanki sesuai permukaan

                const capacity = t.capacity;
                const currentVolume = t.currentVolume;
                const depth = t.getDepth();
                const fillLevel = t.getFillLevel(); // 0..1

                return (
                    <mesh
                        key={t.id}
                        position={[
                            (t.x - cols / 2 + 0.5) * dx, // center x
                            t.yBase + (t.d * dx) / 2,   // y (dasar + setengah tinggi)
                            (t.z - rows / 2 + 0.5) * dx // center z
                        ]}
                    >
                        {/* dinding tanki */}
                        <boxGeometry args={[t.l * dx, t.d * dx, t.w * dx]} />
                        <meshPhongMaterial color={t.color} wireframe opacity={0.8} transparent />

                        {/* air di dalam tanki */}
                        <mesh position={[0, (t.d * dx * fillLevel) / 2 - (t.d * dx) / 2, 0]}>
                            <boxGeometry args={[t.l * dx, t.d * dx * fillLevel, t.w * dx]} />
                            <meshPhongMaterial color={t.color} transparent opacity={0.5} />
                        </mesh>

                        {/* label */}
                        <Html position={[0, (t.d * dx) / 2 + 0.2, 0]} center>
                            <div style={{ width: "160px" }}>
                                <div style={{
                                    color: "white",
                                    fontSize: "12px",
                                    background: "rgba(0,0,0,0.5)",
                                    padding: "2px 4px",
                                    borderRadius: "2px",
                                }}>
                                    {t.id}<br />
                                    Ukuran: {`${t.l} × ${t.d} × ${t.w} m`}<br />
                                    Posisi: ({t.x.toFixed(2)}, {t.z.toFixed(2)})<br />
                                    Volume: {capacity.toFixed(2)} m³<br />
                                    Terisi: {currentVolume.toFixed(2)} m³ ({(fillLevel * 100).toFixed(2)}%)<br />
                                    Kedalaman air: {depth.toFixed(2)} m<br />
                                </div>
                            </div>
                        </Html>
                    </mesh>
                );
            })}
        </>
    );
}
