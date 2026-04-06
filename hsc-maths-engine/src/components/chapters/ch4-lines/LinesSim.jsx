import React, { useState, useEffect, useRef } from 'react';
import SimShell from '../../layout/SimShell';
import Slider from '../../ui/Slider';
import Readout from '../../ui/Readout';
import styles from './LinesSim.module.css';

// Combined equation: ax² + 2hxy + by² = 0 → pair of lines through origin
export default function LinesSim() {
  const [a, setA] = useState(1);
  const [h, setH] = useState(2);
  const [b, setB] = useState(1);
  const [g, setG] = useState(0);
  const [f, setF] = useState(0);
  const [c, setC] = useState(-3);
  const canvasRef = useRef(null);

  // discriminant h²-ab for homogeneous
  const disc = h * h - a * b;
  const angleRad = disc >= 0 ? Math.atan(2 * Math.sqrt(disc) / (Math.abs(a + b) || 1)) : null;
  const angleDeg = angleRad !== null ? (angleRad * 180 / Math.PI).toFixed(2) : 'imaginary';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth, h_px = canvas.offsetHeight;
    canvas.width = w * devicePixelRatio; canvas.height = h_px * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0, 0, w, h_px);

    const cx = w / 2, cy = h_px / 2, scale = 50;

    // Background
    ctx.fillStyle = '#080b12'; ctx.fillRect(0, 0, w, h_px);
    ctx.strokeStyle = 'rgba(79,138,255,0.07)'; ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * scale, 0); ctx.lineTo(cx + i * scale, h_px); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, cy + i * scale); ctx.lineTo(w, cy + i * scale); ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = 'rgba(160,174,200,0.25)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h_px); ctx.stroke();
    ctx.fillStyle = 'rgba(160,174,200,0.4)'; ctx.font = '11px DM Mono, monospace';
    ctx.fillText('x', w - 14, cy - 6); ctx.fillText('y', cx + 6, 14);

    // Draw combined curve: ax² + 2hxy + by² + 2gx + 2fy + c = 0
    // Resolve by scanning rows of pixels
    const colors = ['#4f8aff', '#38f5c4'];
    // For pair through origin (g=f=c=0) → factor into two lines
    if (Math.abs(g) < 0.01 && Math.abs(f) < 0.01 && Math.abs(c) < 0.01) {
      // ax² + 2hxy + by² = 0 → slopes m satisfy bm² + 2hm + a = 0
      if (disc >= 0) {
        const m1 = (-h + Math.sqrt(disc)) / (b || 1e-9);
        const m2 = (-h - Math.sqrt(disc)) / (b || 1e-9);
        [m1, m2].forEach((m, idx) => {
          ctx.strokeStyle = colors[idx]; ctx.lineWidth = 2.5;
          ctx.beginPath();
          if (Math.abs(b) < 0.01) {
            // vertical-ish
            ctx.moveTo(cx, 0); ctx.lineTo(cx, h_px);
          } else {
            ctx.moveTo(0, cy - m * (0 - cx));
            ctx.lineTo(w, cy - m * (w - cx));
          }
          ctx.stroke();
        });
        // angle arc
        const ang1 = Math.atan(m1), ang2 = Math.atan(m2);
        ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, 40, -ang2, -ang1, ang1 < ang2); ctx.stroke();
        ctx.fillStyle = '#f5c842'; ctx.font = '12px DM Mono, monospace';
        ctx.fillText(`θ=${angleDeg}°`, cx + 44, cy - 10);
      } else {
        ctx.fillStyle = '#ff6b8a'; ctx.font = '13px DM Mono, monospace';
        ctx.textAlign = 'center'; ctx.fillText('Lines are imaginary (h² < ab)', cx, cy - 20); ctx.textAlign = 'left';
      }
    } else {
      // General conic: sample
      const imgData = ctx.getImageData(0, 0, Math.floor(w), Math.floor(h_px));
      const step = 1;
      for (let px = 0; px < w; px += step) {
        for (let py = 0; py < h_px; py += step) {
          const x0 = (px - cx) / scale, y0 = -(py - cy) / scale;
          const val = a*x0*x0 + 2*h*x0*y0 + b*y0*y0 + 2*g*x0 + 2*f*y0 + c;
          if (Math.abs(val) < 0.35) {
            const i = (Math.floor(py) * Math.floor(w) + Math.floor(px)) * 4;
            imgData.data[i] = 79; imgData.data[i+1] = 138; imgData.data[i+2] = 255; imgData.data[i+3] = 200;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Equation label
    ctx.fillStyle = 'rgba(13,18,32,0.85)';
    ctx.fillRect(10, 10, 340, 30);
    ctx.fillStyle = '#a0aec8'; ctx.font = '12px DM Mono, monospace';
    ctx.fillText(`${a}x² + ${2*h}xy + ${b}y² + ${2*g}x + ${2*f}y + ${c} = 0`, 16, 30);

  }, [a, h, b, g, f, c]);

  return (
    <SimShell
      title="Pair of Straight Lines"
      equation="ax² + 2hxy + by² = 0  ·  tan θ = 2√(h²−ab)/(a+b)"
      visualizer={<canvas ref={canvasRef} className={styles.canvas} />}
      readouts={
        <>
          <Readout label="h²−ab" value={(h*h - a*b).toFixed(3)} color={disc >= 0 ? '#38f5c4' : '#ff6b8a'} />
          <Readout label="Angle θ" value={typeof angleDeg === 'string' ? angleDeg : angleDeg + '°'} color="#f5c842" />
          <Readout label="a+b" value={(a+b).toFixed(2)} color="#4f8aff" />
          <Readout label="a×b−h²" value={(a*b - h*h).toFixed(2)} color="#b06bff" />
        </>
      }
      controls={
        <>
          <div className={styles.note}>Homogeneous (g=f=c=0): direct line pair. Non-zero: general conic section.</div>
          <Slider label="a (x² coeff)" value={a} min={-5} max={5} step={0.1} onChange={setA} />
          <Slider label="h (xy coeff)" value={h} min={-5} max={5} step={0.1} onChange={setH} />
          <Slider label="b (y² coeff)" value={b} min={-5} max={5} step={0.1} onChange={setB} />
          <Slider label="g (x term)" value={g} min={-5} max={5} step={0.1} onChange={setG} />
          <Slider label="f (y term)" value={f} min={-5} max={5} step={0.1} onChange={setF} />
          <Slider label="c (constant)" value={c} min={-10} max={10} step={0.1} onChange={setC} />
        </>
      }
    />
  );
}
