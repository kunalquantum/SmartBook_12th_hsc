import React, { useState, useEffect, useRef } from 'react';
import SimShell from '../../layout/SimShell';
import Slider from '../../ui/Slider';
import Readout from '../../ui/Readout';
import styles from './TrigSim.module.css';

const DEG = Math.PI / 180;

export default function TrigSim() {
  const [angle, setAngle] = useState(45);
  const [mode, setMode] = useState('unit'); // 'unit' | 'wave' | 'triangle'
  const [a, setA] = useState(5);
  const [b, setB] = useState(7);
  const [C, setC] = useState(60);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const timeRef = useRef(0);

  const rad = angle * DEG;
  const sinV = Math.sin(rad);
  const cosV = Math.cos(rad);
  const tanV = Math.tan(rad);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = (t) => {
      timeRef.current = t / 1000;
      const ctx = canvas.getContext('2d');
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (canvas.width !== w * devicePixelRatio) { canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio); }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(8,11,18,0.95)';
      ctx.fillRect(0, 0, w, h);

      if (mode === 'unit') drawUnit(ctx, w, h);
      else if (mode === 'wave') drawWave(ctx, w, h, t);
      else drawTriangle(ctx, w, h);

      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [angle, mode, a, b, C]);

  const drawUnit = (ctx, w, h) => {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.35;
    // Grid
    ctx.strokeStyle = 'rgba(79,138,255,0.08)'; ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * R / 1.5, 0); ctx.lineTo(cx + i * R / 1.5, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, cy + i * R / 1.5); ctx.lineTo(w, cy + i * R / 1.5); ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = 'rgba(160,174,200,0.3)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

    // Circle
    ctx.strokeStyle = 'rgba(79,138,255,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    const rad = angle * DEG;
    const px = cx + R * Math.cos(rad), py = cy - R * Math.sin(rad);

    // Angle arc
    ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, -rad, rad < 0); ctx.stroke();

    // Radius
    ctx.strokeStyle = '#4f8aff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();

    // sin line (vertical, green)
    ctx.strokeStyle = '#38f5c4'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, cy); ctx.stroke();
    ctx.setLineDash([]);

    // cos line (horizontal, orange)
    ctx.strokeStyle = '#ff9f4a'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.stroke();
    ctx.setLineDash([]);

    // tan line
    if (Math.abs(Math.cos(rad)) > 0.01) {
      const tx = cx + R, ty = cy - R * Math.tan(rad);
      ctx.strokeStyle = '#b06bff'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Point
    ctx.fillStyle = '#4f8aff';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8eeff';
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();

    // Labels
    ctx.font = '12px DM Mono, monospace';
    ctx.fillStyle = '#38f5c4'; ctx.fillText(`sin=${Math.sin(rad).toFixed(3)}`, 12, h - 48);
    ctx.fillStyle = '#ff9f4a'; ctx.fillText(`cos=${Math.cos(rad).toFixed(3)}`, 12, h - 32);
    ctx.fillStyle = '#b06bff'; ctx.fillText(`tan=${Math.abs(Math.tan(rad)) < 99 ? Math.tan(rad).toFixed(3) : '∞'}`, 12, h - 16);
    ctx.fillStyle = '#f5c842'; ctx.fillText(`θ = ${angle}°`, cx + 36, cy - 8);
  };

  const drawWave = (ctx, w, h, timestamp) => {
    const t = timestamp / 1000;
    const cy = h / 2, margin = 40;
    const ww = w - 2 * margin;

    ctx.strokeStyle = 'rgba(79,138,255,0.08)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(margin + i * ww / 4, 0); ctx.lineTo(margin + i * ww / 4, h); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.strokeStyle = 'rgba(160,174,200,0.2)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(margin, 0); ctx.lineTo(margin, h); ctx.stroke();

    const amp = h * 0.35;
    // Sine wave
    ctx.strokeStyle = '#38f5c4'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= ww; x++) {
      const xf = margin + x;
      const yf = cy - amp * Math.sin((x / ww) * 4 * Math.PI + t * 1.5);
      x === 0 ? ctx.moveTo(xf, yf) : ctx.lineTo(xf, yf);
    }
    ctx.stroke();

    // Cosine wave
    ctx.strokeStyle = '#ff9f4a'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= ww; x++) {
      const xf = margin + x;
      const yf = cy - amp * Math.cos((x / ww) * 4 * Math.PI + t * 1.5);
      x === 0 ? ctx.moveTo(xf, yf) : ctx.lineTo(xf, yf);
    }
    ctx.stroke();

    // Current angle point
    const px = margin + ((angle / 360) * ww) % ww;
    ctx.fillStyle = '#4f8aff';
    ctx.beginPath(); ctx.arc(px, cy - amp * Math.sin(angle * DEG + t * 1.5), 7, 0, Math.PI * 2); ctx.fill();

    ctx.font = '11px DM Mono, monospace';
    ctx.fillStyle = '#38f5c4'; ctx.fillText('sin θ', w - 50, h * 0.25);
    ctx.fillStyle = '#ff9f4a'; ctx.fillText('cos θ', w - 50, h * 0.75);
  };

  const drawTriangle = (ctx, w, h) => {
    // Sine rule, cosine rule
    const A_ang = (180 - C - 45) * DEG;
    const C_ang = C * DEG;
    const c_side = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(C_ang));

    const scale = Math.min(w, h) / (Math.max(a, b, c_side) * 2.5);
    const ox = w * 0.2, oy = h * 0.75;

    const Bx = ox + b * scale, By = oy;
    const Cx = ox + a * scale * Math.cos(C_ang), Cy = oy - a * scale * Math.sin(C_ang);

    ctx.strokeStyle = '#4f8aff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(Bx, By); ctx.lineTo(Cx, Cy); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(79,138,255,0.06)'; ctx.fill();

    // Side labels
    ctx.font = '13px DM Mono, monospace';
    ctx.fillStyle = '#38f5c4';
    ctx.fillText(`a=${a}`, (ox + Cx) / 2 - 20, (oy + Cy) / 2);
    ctx.fillStyle = '#ff9f4a';
    ctx.fillText(`b=${b}`, (Bx + ox) / 2, oy + 20);
    ctx.fillStyle = '#b06bff';
    ctx.fillText(`c=${c_side.toFixed(2)}`, (Bx + Cx) / 2 + 8, (By + Cy) / 2);

    // Angle labels
    ctx.fillStyle = '#f5c842'; ctx.font = '12px DM Mono, monospace';
    ctx.fillText(`C=${C}°`, ox - 16, oy - 20);

    // Cosine rule display
    ctx.fillStyle = 'rgba(245,200,66,0.15)';
    ctx.fillRect(12, 12, 240, 40);
    ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 1; ctx.strokeRect(12, 12, 240, 40);
    ctx.fillStyle = '#f5c842'; ctx.font = '11px DM Mono, monospace';
    ctx.fillText(`c² = a²+b²-2ab·cosC`, 20, 30);
    ctx.fillText(`c = ${c_side.toFixed(3)}`, 20, 45);
  };

  return (
    <SimShell
      title="Trigonometric Functions"
      equation="sin²θ + cos²θ = 1  ·  c² = a² + b² − 2ab·cos C"
      visualizer={<canvas ref={canvasRef} className={styles.canvas} />}
      readouts={
        <>
          <Readout label="sin θ" value={sinV.toFixed(4)} color="#38f5c4" />
          <Readout label="cos θ" value={cosV.toFixed(4)} color="#ff9f4a" />
          <Readout label="tan θ" value={Math.abs(tanV) < 999 ? tanV.toFixed(4) : '∞'} color="#b06bff" />
          <Readout label="θ (rad)" value={(rad).toFixed(4)} color="#f5c842" />
        </>
      }
      controls={
        <>
          <div className={styles.modeSel}>
            {['unit', 'wave', 'triangle'].map(m => (
              <button key={m} className={`${styles.modeBtn} ${mode === m ? styles.active : ''}`} onClick={() => setMode(m)}>{m}</button>
            ))}
          </div>
          <Slider label="Angle θ" value={angle} min={-360} max={360} step={1} unit="°" onChange={setAngle} />
          {mode === 'triangle' && (
            <>
              <Slider label="Side a" value={a} min={1} max={15} step={0.1} onChange={setA} />
              <Slider label="Side b" value={b} min={1} max={15} step={0.1} onChange={setB} />
              <Slider label="Angle C" value={C} min={1} max={178} step={1} unit="°" onChange={setC} />
            </>
          )}
          <div className={styles.identities}>
            <div className={styles.idLabel}>Key Identities</div>
            {[
              'sin(A+B) = sinA·cosB + cosA·sinB',
              'cos(2θ) = cos²θ − sin²θ',
              'sin(π−θ) = sin θ',
            ].map(id => <div key={id} className={styles.identity}>{id}</div>)}
          </div>
        </>
      }
    />
  );
}
