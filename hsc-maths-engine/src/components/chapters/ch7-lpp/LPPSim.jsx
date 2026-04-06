import React, { useState, useEffect, useRef, useCallback } from 'react';
import SimShell from '../../layout/SimShell';
import Slider from '../../ui/Slider';
import Readout from '../../ui/Readout';
import styles from './LPPSim.module.css';

// Solve 2-variable LPP graphically
// Constraints: a1x + b1y <= c1, a2x + b2y <= c2, x>=0, y>=0
// Objective: maximize/minimize cx*x + cy*y

function lineIntersect(a1,b1,c1, a2,b2,c2) {
  const det = a1*b2 - a2*b1;
  if (Math.abs(det) < 1e-9) return null;
  return [(c1*b2 - c2*b1)/det, (a1*c2 - a2*c1)/det];
}

export default function LPPSim() {
  const [a1, setA1] = useState(2); const [b1, setB1] = useState(1); const [c1, setC1] = useState(10);
  const [a2, setA2] = useState(1); const [b2, setB2] = useState(2); const [c2, setC2] = useState(10);
  const [a3, setA3] = useState(1); const [b3, setB3] = useState(1); const [c3, setC3] = useState(7);
  const [cx, setCx] = useState(5); const [cy2, setCy2] = useState(4);
  const [objMode, setObjMode] = useState('max');
  const canvasRef = useRef(null);

  // Corner points of feasible region
  const corners = useCallback(() => {
    const pts = [];
    // Intersections of constraint pairs + axes
    const constraints = [
      [a1,b1,c1],[a2,b2,c2],[a3,b3,c3],
      [1,0,0],[0,1,0] // x>=0, y>=0 boundaries (reversed for <=)
    ];
    // x-intercepts, y-intercepts
    [[a1,b1,c1],[a2,b2,c2],[a3,b3,c3]].forEach(([a,b,c]) => {
      if (Math.abs(a)>0.01) pts.push([c/a, 0]);
      if (Math.abs(b)>0.01) pts.push([0, c/b]);
    });
    pts.push([0,0]);
    // Pairwise intersections
    const lines = [[a1,b1,c1],[a2,b2,c2],[a3,b3,c3]];
    for (let i=0;i<lines.length;i++) for (let j=i+1;j<lines.length;j++) {
      const p = lineIntersect(...lines[i], ...lines[j]);
      if (p) pts.push(p);
    }
    // Filter: feasible (x>=0, y>=0, all constraints satisfied)
    return pts.filter(([x,y]) => {
      if (x < -0.001 || y < -0.001) return false;
      if (a1*x+b1*y > c1+0.001) return false;
      if (a2*x+b2*y > c2+0.001) return false;
      if (a3*x+b3*y > c3+0.001) return false;
      return true;
    });
  }, [a1,b1,c1,a2,b2,c2,a3,b3,c3]);

  const feasiblePts = corners();
  // Sort by angle for polygon
  const centroid = feasiblePts.length ? [
    feasiblePts.reduce((s,p)=>s+p[0],0)/feasiblePts.length,
    feasiblePts.reduce((s,p)=>s+p[1],0)/feasiblePts.length,
  ] : [0,0];
  const sorted = [...feasiblePts].sort((a,b) => Math.atan2(a[1]-centroid[1],a[0]-centroid[0]) - Math.atan2(b[1]-centroid[1],b[0]-centroid[0]));

  // Objective values at corners
  const objVals = feasiblePts.map(([x,y]) => cx*x + cy2*y);
  const optVal = feasiblePts.length ? (objMode==='max' ? Math.max(...objVals) : Math.min(...objVals)) : 0;
  const optIdx = objVals.indexOf(optVal);
  const optPt = feasiblePts[optIdx] || [0,0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    canvas.width = w*devicePixelRatio; canvas.height = h*devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#080b12'; ctx.fillRect(0,0,w,h);

    const margin = 50;
    const scale = (Math.min(w,h) - 2*margin) / 12;
    const ox = margin, oy = h - margin;
    const toScreen = ([x,y]) => [ox + x*scale, oy - y*scale];

    // Grid
    ctx.strokeStyle = 'rgba(79,138,255,0.06)'; ctx.lineWidth = 1;
    for (let i=0;i<=12;i++) {
      ctx.beginPath(); ctx.moveTo(ox+i*scale,oy); ctx.lineTo(ox+i*scale,oy-12*scale); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox,oy-i*scale); ctx.lineTo(ox+12*scale,oy-i*scale); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(160,174,200,0.3)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ox,oy-12*scale); ctx.lineTo(ox,oy+10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox-10,oy); ctx.lineTo(ox+12*scale,oy); ctx.stroke();
    ctx.fillStyle = '#a0aec8'; ctx.font = '12px DM Mono, monospace';
    ctx.fillText('x', ox+12*scale+6, oy+4);
    ctx.fillText('y', ox-4, oy-12*scale-6);

    // Axis tick labels
    ctx.fillStyle = 'rgba(160,174,200,0.5)'; ctx.font = '10px DM Mono, monospace';
    for (let i=2;i<=12;i+=2) {
      ctx.fillText(i, ox+i*scale-4, oy+14);
      ctx.fillText(i, ox-18, oy-i*scale+4);
    }

    // Constraint lines
    const lineColors = ['#4f8aff','#38f5c4','#ff9f4a'];
    [[a1,b1,c1],[a2,b2,c2],[a3,b3,c3]].forEach(([a,b,c],idx) => {
      let x0,y0,x1,y1;
      if (Math.abs(b)>0.01) { x0=0; y0=c/b; x1=Math.abs(a)>0.01?c/a:12; y1=Math.abs(a)>0.01?0:(c-b*12)/b; }
      else if (Math.abs(a)>0.01) { x0=c/a; y0=0; x1=c/a; y1=12; }
      else return;
      ctx.strokeStyle = lineColors[idx]; ctx.lineWidth = 2;
      ctx.setLineDash([6,4]);
      const [sx0,sy0]=toScreen([Math.max(0,x0),Math.max(0,y0)]);
      const [sx1,sy1]=toScreen([Math.max(0,x1),Math.max(0,y1)]);
      ctx.beginPath(); ctx.moveTo(sx0,sy0); ctx.lineTo(sx1,sy1); ctx.stroke();
      ctx.setLineDash([]);
      // Label
      const midX=(Math.max(0,x0)+Math.max(0,x1))/2, midY=(Math.max(0,y0)+Math.max(0,y1))/2;
      const [mx,my]=toScreen([midX,midY]);
      ctx.fillStyle=lineColors[idx]; ctx.font='11px DM Mono, monospace';
      ctx.fillText(`${a}x+${b}y≤${c}`, mx+6, my-4);
    });

    // Feasible region
    if (sorted.length >= 3) {
      ctx.fillStyle = 'rgba(79,138,255,0.1)';
      ctx.strokeStyle = 'rgba(79,138,255,0.3)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      sorted.forEach(([x,y],i) => {
        const [sx,sy] = toScreen([x,y]);
        i===0 ? ctx.moveTo(sx,sy) : ctx.lineTo(sx,sy);
      });
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Objective function lines (iso-profit)
    const objZ = optVal;
    for (let offset=-3;offset<=3;offset++) {
      const z = objZ + offset * (Math.abs(cx)+Math.abs(cy2)) * 0.4;
      if (Math.abs(cy2)>0.01) {
        const x0=0, y0=(z)/cy2, x1=12, y1=(z-cx*12)/cy2;
        if (y0>=0&&y0<=12||y1>=0&&y1<=12) {
          ctx.strokeStyle = offset===0?'#f5c842':'rgba(245,200,66,0.2)'; ctx.lineWidth = offset===0?2:1;
          ctx.beginPath();
          const [sx0,sy0]=toScreen([Math.max(0,x0),Math.max(0,y0)]);
          const [sx1,sy1]=toScreen([Math.max(0,Math.min(12,x1)),Math.max(0,Math.min(12,y1))]);
          ctx.moveTo(sx0,sy0); ctx.lineTo(sx1,sy1); ctx.stroke();
        }
      }
    }

    // Corner points
    feasiblePts.forEach(([x,y], i) => {
      const [sx,sy] = toScreen([x,y]);
      const isOpt = i===optIdx;
      ctx.fillStyle = isOpt ? '#f5c842' : '#a0aec8';
      ctx.beginPath(); ctx.arc(sx,sy,isOpt?8:5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = isOpt?'#080b12':'#080b12';
      if (isOpt) { ctx.font='bold 9px DM Mono, monospace'; ctx.textAlign='center'; ctx.fillText('★',sx,sy+3); }
      ctx.textAlign='left';
      ctx.fillStyle = isOpt?'#f5c842':'#a0aec8';
      ctx.font='10px DM Mono,monospace';
      ctx.fillText(`(${x.toFixed(1)},${y.toFixed(1)}) z=${(cx*x+cy2*y).toFixed(1)}`, sx+10, sy-4);
    });

  }, [a1,b1,c1,a2,b2,c2,a3,b3,c3,cx,cy2,objMode,feasiblePts,sorted,optIdx,optPt,optVal]);

  return (
    <SimShell
      title="Linear Programming"
      equation={`${objMode==='max'?'Maximize':'Minimize'}: Z = ${cx}x + ${cy2}y`}
      visualizer={<canvas ref={canvasRef} className={styles.canvas} />}
      readouts={
        <>
          <Readout label={`${objMode==='max'?'Max':'Min'} Z`} value={optVal.toFixed(3)} color="#f5c842" />
          <Readout label="opt x" value={optPt[0].toFixed(3)} color="#4f8aff" />
          <Readout label="opt y" value={optPt[1].toFixed(3)} color="#38f5c4" />
          <Readout label="vertices" value={feasiblePts.length} color="#b06bff" />
        </>
      }
      controls={
        <>
          <div className={styles.modeSel}>
            <button className={`${styles.modeBtn} ${objMode==='max'?styles.active:''}`} onClick={()=>setObjMode('max')}>Maximize</button>
            <button className={`${styles.modeBtn} ${objMode==='min'?styles.active:''}`} onClick={()=>setObjMode('min')}>Minimize</button>
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel}>Objective Z = cx·x + cy·y</div>
            <Slider label="cx (coeff x)" value={cx} min={-10} max={10} step={0.5} onChange={setCx} />
            <Slider label="cy (coeff y)" value={cy2} min={-10} max={10} step={0.5} onChange={setCy2} />
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel} style={{color:'#4f8aff'}}>Constraint 1: a₁x + b₁y ≤ c₁</div>
            <Slider label="a₁" value={a1} min={0} max={6} step={0.5} onChange={setA1} />
            <Slider label="b₁" value={b1} min={0} max={6} step={0.5} onChange={setB1} />
            <Slider label="c₁" value={c1} min={1} max={20} step={0.5} onChange={setC1} />
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel} style={{color:'#38f5c4'}}>Constraint 2: a₂x + b₂y ≤ c₂</div>
            <Slider label="a₂" value={a2} min={0} max={6} step={0.5} onChange={setA2} />
            <Slider label="b₂" value={b2} min={0} max={6} step={0.5} onChange={setB2} />
            <Slider label="c₂" value={c2} min={1} max={20} step={0.5} onChange={setC2} />
          </div>
          <div className={styles.group}>
            <div className={styles.groupLabel} style={{color:'#ff9f4a'}}>Constraint 3: a₃x + b₃y ≤ c₃</div>
            <Slider label="a₃" value={a3} min={0} max={6} step={0.5} onChange={setA3} />
            <Slider label="b₃" value={b3} min={0} max={6} step={0.5} onChange={setB3} />
            <Slider label="c₃" value={c3} min={1} max={20} step={0.5} onChange={setC3} />
          </div>
          <div className={styles.vertexTable}>
            <div className={styles.groupLabel}>Corner Point Table</div>
            <table className={styles.table}>
              <thead><tr><th>x</th><th>y</th><th>Z</th></tr></thead>
              <tbody>
                {feasiblePts.map(([x,y],i)=>(
                  <tr key={i} style={{background:i===optIdx?'rgba(245,200,66,0.1)':'transparent'}}>
                    <td>{x.toFixed(2)}</td>
                    <td>{y.toFixed(2)}</td>
                    <td style={{color:i===optIdx?'#f5c842':'var(--text-2)',fontWeight:i===optIdx?700:400}}>{(cx*x+cy2*y).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      }
    />
  );
}
