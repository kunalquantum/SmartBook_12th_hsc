import React, { useState, useEffect, useRef } from 'react';
import SimShell from '../../layout/SimShell';
import Slider from '../../ui/Slider';
import Readout from '../../ui/Readout';
import styles from './VectorSim.module.css';

function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function cross(a, b) {
  return [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0],
  ];
}
function mag(v) { return Math.sqrt(dot(v, v)); }
function norm(v) { const m = mag(v) || 1; return v.map(x => x / m); }
function triple(a, b, c) { return dot(a, cross(b, c)); }

// Simple 3D → 2D projection
function project(v, rx, ry, cx, cy, scale) {
  const [x, y, z] = v;
  const cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cosY = Math.cos(ry), sinY = Math.sin(ry);
  const x1 = cosY * x + sinY * z;
  const y1 = sinX * (-sinY * x + cosY * z) + cosX * y;
  return [cx + x1 * scale, cy - y1 * scale];
}

export default function VectorSim() {
  const [ax, setAx] = useState(3); const [ay, setAy] = useState(1); const [az, setAz] = useState(2);
  const [bx, setBx] = useState(1); const [by, setBy] = useState(4); const [bz, setBz] = useState(-1);
  const [mode, setMode] = useState('both'); // 'dot' | 'cross' | 'both' | 'triple'
  const [cx_v, setCx] = useState(2); const [cy_v, setCy] = useState(-1); const [cz_v, setCz] = useState(3);
  const canvasRef = useRef(null);
  const rotRef = useRef({ rx: 0.4, ry: 0.6 });
  const dragRef = useRef(null);
  const animRef = useRef(null);

  const A = [ax, ay, az], B = [bx, by, bz], C = [cx_v, cy_v, cz_v];
  const dotAB = dot(A, B);
  const crossAB = cross(A, B);
  const magA = mag(A), magB = mag(B);
  const angleAB = magA > 0 && magB > 0 ? (Math.acos(Math.max(-1, Math.min(1, dotAB / (magA * magB)))) * 180 / Math.PI) : 0;
  const tripleVal = triple(A, B, C);
  const magCross = mag(crossAB);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onDown = (e) => { dragRef.current = { x: e.clientX, y: e.clientY, rx: rotRef.current.rx, ry: rotRef.current.ry }; };
    const onMove = (e) => {
      if (!dragRef.current) return;
      const dx = (e.clientX - dragRef.current.x) * 0.008;
      const dy = (e.clientY - dragRef.current.y) * 0.008;
      rotRef.current = { rx: dragRef.current.rx + dy, ry: dragRef.current.ry + dx };
    };
    const onUp = () => { dragRef.current = null; };
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    let t = 0;
    const draw = () => {
      t += 0.004;
      if (!dragRef.current) rotRef.current.ry += 0.004;
      const ctx = canvas.getContext('2d');
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (canvas.width !== w * devicePixelRatio) { canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio); }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#080b12'; ctx.fillRect(0, 0, w, h);
      const { rx, ry } = rotRef.current;
      const cx = w / 2, cy = h / 2, sc = 40;
      const proj = (v) => project(v, rx, ry, cx, cy, sc);

      // Grid plane
      ctx.strokeStyle = 'rgba(79,138,255,0.06)'; ctx.lineWidth = 1;
      for (let i = -5; i <= 5; i++) {
        const p1 = proj([i, 0, -5]), p2 = proj([i, 0, 5]);
        ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke();
        const q1 = proj([-5, 0, i]), q2 = proj([5, 0, i]);
        ctx.beginPath(); ctx.moveTo(...q1); ctx.lineTo(...q2); ctx.stroke();
      }

      // Axes
      const O = proj([0, 0, 0]);
      const drawAxis = (end, col, lbl) => {
        const p = proj(end);
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(...O); ctx.lineTo(...p); ctx.stroke();
        ctx.fillStyle = col; ctx.font = '12px DM Mono, monospace';
        ctx.fillText(lbl, p[0] + 6, p[1] + 4);
      };
      drawAxis([5, 0, 0], 'rgba(255,107,138,0.5)', 'x');
      drawAxis([0, 5, 0], 'rgba(56,245,196,0.5)', 'y');
      drawAxis([0, 0, 5], 'rgba(79,138,255,0.5)', 'z');

      const drawVec = (from, to, col, lbl, lw = 2.5) => {
        const pf = proj(from), pt = proj(to);
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.shadowColor = col; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(...pf); ctx.lineTo(...pt); ctx.stroke();
        ctx.shadowBlur = 0;
        // arrowhead
        const dx = pt[0] - pf[0], dy = pt[1] - pf[1];
        const ang = Math.atan2(dy, dx);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(...pt);
        ctx.lineTo(pt[0] - 14*Math.cos(ang-0.4), pt[1] - 14*Math.sin(ang-0.4));
        ctx.lineTo(pt[0] - 14*Math.cos(ang+0.4), pt[1] - 14*Math.sin(ang+0.4));
        ctx.fill();
        ctx.font = 'bold 13px DM Mono, monospace';
        ctx.fillStyle = col;
        ctx.fillText(lbl, pt[0] + 8, pt[1] + 4);
      };

      // Draw vectors
      drawVec([0,0,0], A, '#4f8aff', 'A');
      drawVec([0,0,0], B, '#38f5c4', 'B');

      if (mode === 'cross' || mode === 'both') {
        drawVec([0,0,0], crossAB, '#ff6b8a', 'A×B');
        // Parallelogram
        ctx.fillStyle = 'rgba(255,107,138,0.06)';
        ctx.beginPath();
        ctx.moveTo(...proj([0,0,0]));
        ctx.lineTo(...proj(A));
        ctx.lineTo(...proj([A[0]+B[0],A[1]+B[1],A[2]+B[2]]));
        ctx.lineTo(...proj(B));
        ctx.closePath(); ctx.fill();
      }

      if (mode === 'triple') {
        drawVec([0,0,0], C, '#f5c842', 'C');
        // Parallelepiped
        const corners = [[0,0,0],A,B,C,
          [A[0]+B[0],A[1]+B[1],A[2]+B[2]],
          [A[0]+C[0],A[1]+C[1],A[2]+C[2]],
          [B[0]+C[0],B[1]+C[1],B[2]+C[2]],
          [A[0]+B[0]+C[0],A[1]+B[1]+C[1],A[2]+B[2]+C[2]]];
        const edges = [[0,1],[0,2],[0,3],[1,4],[2,4],[1,5],[3,5],[2,6],[3,6],[4,7],[5,7],[6,7]];
        ctx.strokeStyle = 'rgba(245,200,66,0.15)'; ctx.lineWidth = 1;
        edges.forEach(([i,j]) => {
          const pi = proj(corners[i]), pj = proj(corners[j]);
          ctx.beginPath(); ctx.moveTo(...pi); ctx.lineTo(...pj); ctx.stroke();
        });
      }

      // Origin dot
      ctx.fillStyle = '#e8eeff';
      ctx.beginPath(); ctx.arc(...O, 4, 0, Math.PI*2); ctx.fill();

      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animRef.current);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [ax, ay, az, bx, by, bz, cx_v, cy_v, cz_v, mode]);

  return (
    <SimShell
      title="Vectors"
      equation="A·B = |A||B|cosθ  ·  A×B = |A||B|sinθ n̂  ·  [A,B,C] = A·(B×C)"
      visualizer={
        <div className={styles.vizWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
          <div className={styles.hint}>drag to rotate</div>
        </div>
      }
      readouts={
        <>
          <Readout label="|A|" value={magA.toFixed(3)} color="#4f8aff" />
          <Readout label="|B|" value={magB.toFixed(3)} color="#38f5c4" />
          <Readout label="A·B" value={dotAB.toFixed(3)} color="#f5c842" />
          <Readout label="θ (A,B)" value={angleAB.toFixed(2) + '°'} color="#ff9f4a" />
          <Readout label="|A×B|" value={magCross.toFixed(3)} color="#ff6b8a" />
          <Readout label="[A,B,C]" value={tripleVal.toFixed(3)} color="#b06bff" />
        </>
      }
      controls={
        <>
          <div className={styles.modeSel}>
            {['dot','cross','both','triple'].map(m => (
              <button key={m} className={`${styles.modeBtn} ${mode===m?styles.active:''}`} onClick={()=>setMode(m)}>{m}</button>
            ))}
          </div>
          <div className={styles.vecSection}>
            <div className={styles.vecLabel} style={{color:'#4f8aff'}}>Vector A</div>
            <Slider label="Ax" value={ax} min={-5} max={5} step={0.1} onChange={setAx} />
            <Slider label="Ay" value={ay} min={-5} max={5} step={0.1} onChange={setAy} />
            <Slider label="Az" value={az} min={-5} max={5} step={0.1} onChange={setAz} />
          </div>
          <div className={styles.vecSection}>
            <div className={styles.vecLabel} style={{color:'#38f5c4'}}>Vector B</div>
            <Slider label="Bx" value={bx} min={-5} max={5} step={0.1} onChange={setBx} />
            <Slider label="By" value={by} min={-5} max={5} step={0.1} onChange={setBy} />
            <Slider label="Bz" value={bz} min={-5} max={5} step={0.1} onChange={setBz} />
          </div>
          {mode === 'triple' && (
            <div className={styles.vecSection}>
              <div className={styles.vecLabel} style={{color:'#f5c842'}}>Vector C</div>
              <Slider label="Cx" value={cx_v} min={-5} max={5} step={0.1} onChange={setCx} />
              <Slider label="Cy" value={cy_v} min={-5} max={5} step={0.1} onChange={setCy} />
              <Slider label="Cz" value={cz_v} min={-5} max={5} step={0.1} onChange={setCz} />
            </div>
          )}
          <div className={styles.crossResult}>
            <div className={styles.vecLabel} style={{color:'#ff6b8a'}}>A × B</div>
            <div className={styles.crossVec}>({crossAB.map(v=>v.toFixed(2)).join(', ')})</div>
          </div>
        </>
      }
    />
  );
}
