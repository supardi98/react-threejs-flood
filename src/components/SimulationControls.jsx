import React from "react";
import { useFloodStore } from "../hooks/useFloodSimulation";
import { useCameraStore } from "../hooks/useCamera";
import { useSpectatorControl } from "../hooks/useSpectatorControl";

export default function SimulationControls() {
    const rainInfo = useFloodStore((s) => s.rainInfo);
    const play = useFloodStore((s) => s.play);
    const running = useFloodStore((s) => s.running);
    const pause = useFloodStore((s) => s.pause);
    const paused = useFloodStore((s) => s.paused);
    const resume = useFloodStore((s) => s.resume);
    const reset = useFloodStore((s) => s.reset);
    const nextStep = useFloodStore((s) => s.nextStep);
    const currentStep = useFloodStore((s) => s.currentStep);
    const position = useCameraStore((s) => s.position);
    const rotation = useCameraStore((s) => s.rotation);
    const rainSteps = useFloodStore((s) => s.rainSteps);
    const fov = useCameraStore((s) => s.fov);
    const zoom = useCameraStore((s) => s.zoom);

    // tanki controls
    const setIsAddingTanki = useFloodStore((s) => s.setIsAddingTanki);
    const tankiList = useFloodStore((s) => s.tankiList);
    const removeTanki = useFloodStore((s) => s.removeTanki);

    const enableSpectatorControl = useSpectatorControl((s) => s.enabled);
    const setDisabledSpectatorControl = useSpectatorControl((s) => s.setDisabled);
    const toggleSpectatorControl = useSpectatorControl((s) => s.toggle);

    const [showCameraProps, setShowCameraProps] = React.useState(false);

    const handleClickAddTanki = () => {
        // Logic to add a tanki can be implemented here
        // prompt untuk l,w,d
        const l = prompt("Masukkan panjang tanki (l) m:", "2");
        const w = prompt("Masukkan lebar tanki (w) m:", "2");
        const d = prompt("Masukkan kedalaman tanki (d) m:", "1.5");

        setIsAddingTanki(true, {
            l: l ? parseFloat(l) : 2,
            w: w ? parseFloat(w) : 2,
            d: d ? parseFloat(d) : 1.5,
        });
        setDisabledSpectatorControl();
        console.log("Add Tanki button clicked");
    };

    return (
        <>
            <div style={{ position: "fixed", zIndex: 1, top: 10, left: 10, display: "flex", flexDirection: "row", gap: 10 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>

                    <div style={{ background: "rgba(0,0,0,0.5)", padding: 10, color: "white" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>List Tanki</div>
                            <button onClick={handleClickAddTanki} style={{ background: "green", color: "white", padding: 5 }}>
                                Tambah Tanki
                            </button>
                        </div>
                        <ul style={{ listStyleType: "none", padding: 0, margin: 0 }}>
                            {tankiList.map(tanki => (
                                <li key={tanki.id}>
                                    {/* 2x2 */}
                                    <div style={{ display: "grid", gridAutoFlow: "row", gridTemplateColumns: "auto 1fr", alignItems: "center", borderBottom: "1px solid #ccc", padding: 5 }}>
                                        {/* 0xff0000 ke #ff0000 */}
                                        <div style={{ color: `#${tanki.color.toString(16).padStart(6, "0")}` }}>●
                                            <span style={{ marginLeft: 5 }}>Tanki ID: {tanki.id}</span>
                                        </div>
                                        <div style={{ marginLeft: 5 }}>Position: ({tanki.x.toFixed(2)}, {tanki.yBase.toFixed(2)}, {tanki.z.toFixed(2)})</div>
                                        <div style={{ marginLeft: 5 }}>Dimensions: ({tanki.l}, {tanki.w}, {tanki.d})</div>
                                        <div style={{ marginLeft: 5 }}>Color: {tanki.color.toString(16)}</div>
                                        <div style={{ marginLeft: 5 }}>Tertanam: {tanki.tankiTertanam ? "Ya" : "Tidak"}</div>
                                        <div style={{ marginLeft: 5 }}>Fraction Tertanam: {tanki.fractionTertanam}</div>
                                        <div style={{ marginLeft: 5 }}>Fill Level: {tanki.getFillLevel().toFixed(2)}</div>
                                        <div style={{ display: "flex", gap: 5, marginLeft: 5 }}>
                                            <button onClick={() => removeTanki(tanki.id)}>Hapus</button>
                                            <button>Zoom</button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div>
                    <div style={{ background: "rgba(0,0,0,0.5)", padding: 10, color: "white" }}>
                        <div>Rainfall: <span>{rainInfo}</span></div>
                        <div>Simulation Status: {running ? paused ? "Paused" : "Running" : "Stopped"}</div>
                        <div style={{ display: "flex", gap: 5 }}>
                            <button onClick={play} disabled={running || currentStep === rainSteps.length}>Play</button>
                            <button onClick={pause} disabled={!running || paused}>Pause</button>
                            <button onClick={resume} disabled={!running || !paused || currentStep === rainSteps.length}>Resume</button>
                            <button onClick={nextStep} disabled={rainSteps.length === currentStep}>Next Step</button>
                            <button onClick={reset} disabled={currentStep === 0}>Reset</button>

                        </div>
                        <div>Current Step: {currentStep}/{rainSteps.length}</div>

                    </div>
                </div>
            </div>

            {/* camera controls */}
            <div style={{ position: "fixed", zIndex: 1, top: 10, right: 10, background: "rgba(0,0,0,0.5)", padding: 10, color: "white" }}>
                <div>Camera Controls</div>
                <div>Spectator Mode: {enableSpectatorControl ? "Enabled" : "Disabled"}</div>
                <button onClick={toggleSpectatorControl}>
                    {enableSpectatorControl ? "Disable Spectator Control" : "Enable Spectator Control"}
                </button>

                <div>WASD to move</div>
                <div>Q for down, E for up</div>
                <div>Shift to sprint</div>
                <div>Mouse to look around</div>
                <div>Scroll to zoom in/out</div>

                <button onClick={() => setShowCameraProps(!showCameraProps)}>
                    {showCameraProps ? "Hide Camera Properties" : "Show Camera Properties"}
                </button>
                {showCameraProps && (
                    <div>
                        <div>Current Camera Position: X: {position.x.toFixed(2)}, Y: {position.y.toFixed(2)}, Z: {position.z.toFixed(2)}</div>
                        <div>Current Camera Rotation: X: {rotation.x.toFixed(2)}, Y: {rotation.y.toFixed(2)}, Z: {rotation.z.toFixed(2)}</div>
                        <div>Current Camera FOV: {fov.toFixed(2)}</div>
                        <div>Current Camera Zoom: {zoom.toFixed(2)}</div>
                    </div>
                )}
            </div>
        </>
    );
}
