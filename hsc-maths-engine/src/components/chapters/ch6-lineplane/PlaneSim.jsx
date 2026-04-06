import React, { useState, useEffect, useRef } from 'react';
import SimShell from '../../layout/SimShell';
import Slider from '../../ui/Slider';
import Readout from '../../ui/Readout';
import styles from './PlaneSim.module.css';

function project3D(v, rx, ry, cx, cy, scale) {
  const [x, y, z] = v;
  const cosX = Math.cos(rx), sinX = Math.sin(rx);
  const cosY = Math.cos(ry), sinY = Math.sin(ry);
  const x1 = cosY * x + sinY * z;
  const y1 = sinX * (-sinY * x + cosY * z) + cosX * y;
  return [cx + x1 * scale, cy - y1 * scale];
}

export default function PlaneSim() {
  // Plane: ax + by + cz = d
  const [a, setA] = useState(1);
  const [b, setB] = useState(1);
  const [c, setC] = useState(1);
  const [d, setD] = useState(3);
  // Point
  const [px, setPx] = useState(2);
  const [py, setPy] = useState(1);
  const [pz, setPz] = useState(0);
  // Line direction
  const [lx, setLx] = useState(1);
  const [ly, setLy] = useState(1);
  const [lz, setLz] = useState(-2);
  const [mode, setMode] = useState('plane');
  const canvasRef = useRef(null);
  const rotRef = useRef({ rx: 0.5, ry: 0.7 });
  const dragRef = useRef(null);
  const animRef = useRef(null);

  // Distance from point to plane
  const distPointPlane = Math.abs(a*px + b*py + c*pz - d) / Math.sqrt(a*a + b*b + c*c);
  // Normal vector magnitude
  const normMag = Math.sqrt(a*a + b*b + c*c);
  // Line-plane angle
  const lineDotNorm = Math.abs(a*lx + b*ly + c*lz);
  const lineMag = Math.sqrt(lx*lx + ly*ly + lz*lz);
  const lineAngle = lineMag > 0 && normMag > 0 ? (Math.asin(Math.min(1, lineDotNorm / (lineMag * normMag))) * 180 / Math.PI) : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onDown = (e) => { dragRef.current = { x: e.clientX, y: e.clientY, rx: rotRef.current.rx, ry: rotRef.current.ry }; };
    const onMove = (e) => {
      if (!dragRef.current) return;
      rotRef.current = {
        rx: dragRef.current.rx + (e.clientY - dragRef.current.y) * 0.008,
        ry: dragRef.current.ry + (e.clientX - dragRef.current.x) * 0.008,
      };
    };
    const onUp = () => { dragRef.current = null; };
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    const drawFrame = () => {
      if (!dragRef.current) rotRef.current.ry += 0.005;
      const ctx = canvas.getContext('2d');
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (canvas.width !== w * devicePixelRatio) { canvas.width = w*devicePixelRatio; canvas.height = h*devicePixelRatio; ctx.scale(devicePixelRatio, devicePixelRatio); }
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#080b12'; ctx.fillRect(0, 0, w, h);
      const { rx, ry } = rotRef.current;
      const cxv = w/2, cyv = h/2, sc = 38;
      const proj = (v) => project3D(v, rx, ry, cxv, cyv, sc);

      // Grid
      ctx.strokeStyle = 'rgba(79,138,255,0.06)'; ctx.lineWidth = 1;
      for (let i=-5;i<=5;i++) {
        const p1=proj([i,0,-5]),p2=proj([i,0,5]); ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke();
        const q1=proj([-5,0,i]),q2=proj([5,0,i]); ctx.beginPath(); ctx.moveTo(...q1); ctx.lineTo(...q2); ctx.stroke();
      }

      // Axes
      const O = proj([0,0,0]);
      const axes = [[4,0,0,'#ff6b8a','x'],[0,4,0,'#38f5c4','y'],[0,0,4,'#4f8aff','z']];
      axes.forEach(([ax,ay,az,col,lbl]) => {
        const p = proj([ax,ay,az]);
        ctx.strokeStyle = col+'80'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(...O); ctx.lineTo(...p); ctx.stroke();
        ctx.fillStyle = col; ctx.font = '12px DM Mono, monospace';
        ctx.fillText(lbl, p[0]+4, p[1]+4);
      });

      if (mode === 'plane' || mode === 'both') {
        // Draw plane as mesh
        const intercepts = [];
        if (Math.abs(a) > 0.01) intercepts.push([d/a, 0, 0]);
        if (Math.abs(b) > 0.01) intercepts.push([0, d/b, 0]);
        if (Math.abs(c) > 0.01) intercepts.push([0, 0, d/c]);
        // Draw plane patch: sample grid on plane
        const u = normMag > 0 ? [b, -a, 0].map(v => v / (Math.sqrt(a*a+b*b)||1)) : [1,0,0];
        const cross = [
          a*(0) - 0*c, // simplified
          b*(0) - 0*a,
          c*(0) - 0*b
        ];
        // Just draw a quad on plane
        const planePt = Math.abs(c) > 0.01 ? [0, 0, d/c] : Math.abs(b) > 0.01 ? [0, d/b, 0] : [d/a, 0, 0];
        // Draw plane as a series of grid lines
        const n = [a,b,c].map(v=>v/normMag);
        let t1 = Math.abs(n[0]) < 0.9 ? [1,0,0] : [0,1,0];
        const dot3 = t1[0]*n[0]+t1[1]*n[1]+t1[2]*n[2];
        t1 = t1.map((v,i)=>v - dot3*n[i]);
        const mt1 = Math.sqrt(t1[0]**2+t1[1]**2+t1[2]**2)||1; t1=t1.map(v=>v/mt1);
        const t2 = [n[1]*t1[2]-n[2]*t1[1], n[2]*t1[0]-n[0]*t1[2], n[0]*t1[1]-n[1]*t1[0]];
        ctx.strokeStyle = 'rgba(79,138,255,0.2)'; ctx.lineWidth = 1;
        for (let i=-4;i<=4;i++) {
          const p0 = proj(planePt.map((v,k)=>v+i*t1[k]*1.2-4*t2[k]*1.2));
          const p1 = proj(planePt.map((v,k)=>v+i*t1[k]*1.2+4*t2[k]*1.2));
          ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke();
          const q0 = proj(planePt.map((v,k)=>v+i*t2[k]*1.2-4*t1[k]*1.2));
          const q1 = proj(planePt.map((v,k)=>v+i*t2[k]*1.2+4*t1[k]*1.2));
          ctx.beginPath(); ctx.moveTo(...q0); ctx.lineTo(...q1); ctx.stroke();
        }
        // Filled plane quad
        ctx.fillStyle = 'rgba(79,138,255,0.07)';
        ctx.beginPath();
        const corners2d = [
          proj(planePt.map((v,k)=>v-4*t1[k]-4*t2[k])),
          proj(planePt.map((v,k)=>v+4*t1[k]-4*t2[k])),
          proj(planePt.map((v,k)=>v+4*t1[k]+4*t2[k])),
          proj(planePt.map((v,k)=>v-4*t1[k]+4*t2[k])),
        ];
        ctx.moveTo(...corners2d[0]);
        corners2d.slice(1).forEach(p=>ctx.lineTo(...p));
        ctx.closePath(); ctx.fill();

        // Normal vector
        ctx.strokeStyle = '#ff9f4a'; ctx.lineWidth = 2.5;
        ctx.shadowColor = '#ff9f4a'; ctx.shadowBlur = 8;
        const nEnd = planePt.map((v,k)=>v+n[k]*3);
        const pStart = proj(planePt), pEnd = proj(nEnd);
        ctx.beginPath(); ctx.moveTo(...pStart); ctx.lineTo(...pEnd); ctx.stroke();
        ctx.shadowBlur = 0;
        const ang2 = Math.atan2(pEnd[1]-pStart[1], pEnd[0]-pStart[0]);
        ctx.fillStyle = '#ff9f4a';
        ctx.beginPath(); ctx.moveTo(...pEnd);
        ctx.lineTo(pEnd[0]-12*Math.cos(ang2-0.4), pEnd[1]-12*Math.sin(ang2-0.4));
        ctx.lineTo(pEnd[0]-12*Math.cos(ang2+0.4), pEnd[1]-12*Math.sin(ang2+0.4));
        ctx.fill();
        ctx.font = '12px DM Mono, monospace'; ctx.fillText('n̂', pEnd[0]+6, pEnd[1]);
      }

      if (mode === 'line' || mode === 'both') {
        // Draw line through point (px,py,pz) with direction (lx,ly,lz)
        const lMag = Math.sqrt(lx*lx+ly*ly+lz*lz)||1;
        const t = 4;
        const lineStart = [px-lx/lMag*t, py-ly/lMag*t, pz-lz/lMag*t];
        const lineEnd   = [px+lx/lMag*t, py+ly/lMag*t, pz+lz/lMag*t];
        ctx.strokeStyle = '#38f5c4'; ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38f5c4'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(...proj(lineStart)); ctx.lineTo(...proj(lineEnd)); ctx.stroke();
        ctx.shadowBlur = 0;

        // Point on line
        ctx.fillStyle = '#38f5c4';
        ctx.beginPath(); ctx.arc(...proj([px,py,pz]), 6, 0, Math.PI*2); ctx.fill();
      }

      // Distance indicator: perpendicular from point to plane
      if (mode === 'both' || mode === 'plane') {
        const n = [a,b,c].map(v=>v/normMag);
        const t_val = (d - (a*px + b*py + c*pz)) / (normMag*normMag);
        const foot = [px + a*t_val, py + b*t_val, pz + c*t_val];
        ctx.strokeStyle = '#f5c842'; ctx.lineWidth = 1.5; ctx.setLineDash([4,4]);
        ctx.beginPath(); ctx.moveTo(...proj([px,py,pz])); ctx.lineTo(...proj(foot)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#f5c842';
        ctx.beginPath(); ctx.arc(...proj([px,py,pz]), 5, 0, Math.PI*2); ctx.fill();
        ctx.font = '11px DM Mono, monospace';
        const pp = proj([px,py,pz]);
        ctx.fillText(`d=${distPointPlane.toFixed(2)}`, pp[0]+8, pp[1]-6);
      }

      animRef.current = requestAnimationFrame(drawFrame);
    };
    animRef.current = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(animRef.current);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [a,b,c,d,px,py,pz,lx,ly,lz,mode]);

  return (
    <SimShell
      title="Line and Plane"
      equation="ax+by+cz=d  ·  dist = |ax₀+by₀+cz₀−d|/√(a²+b²+c²)"
      visualizer={
        <div className={styles.vizWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
          <div className={styles.hint}>drag to rotate</div>
        </div>
      }
      readouts={
        <>
          <Readout label="dist P→plane" value={distPointPlane.toFixed(4)} color="#f5c842" />
          <Readout label="|n|" value={normMag.toFixed(3)} color="#ff9f4a" />
          <Readout label="line∠plane" value={lineAngle.toFixed(2)+'°'} color="#38f5c4" />
          <Readout label="ax+by+cz" value={(a*px+b*py+c*pz).toFixed(2)} color="#4f8aff" />
        </>
      }
      controls={
        <>
          <div className={styles.modeSel}>
            {['plane','line','both'].map(m=>(
              <button key={m} className={`${styles.modeBtn} ${mode===m?styles.active:''}`} onClick={()=>setMode(m)}>{m}</button>
            ))}
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel}>Plane: ax + by + cz = d</div>
            <Slider label="a" value={a} min={-4} max={4} step={0.1} onChange={setA} />
            <Slider label="b" value={b} min={-4} max={4} step={0.1} onChange={setB} />
            <Slider label="c" value={c} min={-4} max={4} step={0.1} onChange={setC} />
            <Slider label="d" value={d} min={-8} max={8} step={0.1} onChange={setD} />
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel}>Point P (x₀, y₀, z₀)</div>
            <Slider label="px" value={px} min={-5} max={5} step={0.1} onChange={setPx} />
            <Slider label="py" value={py} min={-5} max={5} step={0.1} onChange={setPy} />
            <Slider label="pz" value={pz} min={-5} max={5} step={0.1} onChange={setPz} />
          </div>
          {(mode==='line'||mode==='both') && (
            <div className={styles.group}>
              <div className={styles.groupLabel}>Line direction (l, m, n)</div>
              <Slider label="lx" value={lx} min={-4} max={4} step={0.1} onChange={setLx} />
              <Slider label="ly" value={ly} min={-4} max={4} step={0.1} onChange={setLy} />
              <Slider label="lz" value={lz} min={-4} max={4} step={0.1} onChange={setLz} />
            </div>
          )}
        </>
      }
    />
  );
}
