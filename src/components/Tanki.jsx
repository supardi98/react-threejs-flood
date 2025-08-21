import { Html } from "@react-three/drei";
import { useFloodStore } from "../hooks/useFloodSimulation";

export default function TankiVisual({ DEM }) {
    const tankiList = useFloodStore(s => s.tankiList);
    const rows = DEM.data.length;
    const cols = DEM.data[0].length;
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

                const fillLevel = t.getFillLevel(); // 0..1

                return (
                    <mesh
                        key={t.id}
                        position={[t.x + offsetX + 0.5, t.yBase + t.d / 2, t.z + offsetZ + 0.5]}
                    >
                        {/* dinding tabung / wireframe */}
                        <boxGeometry args={[t.l, t.d, t.w]} />
                        <meshPhongMaterial color={t.color} wireframe opacity={0.8} transparent />

                        {/* air di dalam tanki */}
                        <mesh position={[0, (t.d * fillLevel) / 2 - t.d / 2, 0]}>
                            <boxGeometry args={[t.l, t.d * fillLevel, t.w]} />
                            <meshPhongMaterial color={t.color} transparent opacity={0.5} />
                        </mesh>

                        {/* label ukuran */}
                        <Html position={[0, t.d / 2 + 0.2, 0]} center>
                            <div style={{
                                color: "white",
                                fontSize: "12px",
                                background: "rgba(0,0,0,0.5)",
                                padding: "2px 4px",
                                borderRadius: "2px"
                            }}>
                                {`${t.l} × ${t.d} × ${t.w} m`}
                            </div>
                        </Html>
                    </mesh>
                );
            })}
        </>
    );
}
