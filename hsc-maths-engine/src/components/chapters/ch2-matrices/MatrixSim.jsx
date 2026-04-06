import React, { useState, useEffect, useRef } from 'react';
import SimShell from '../../layout/SimShell';
import styles from './MatrixSim.module.css';

function det2(m) { return m[0][0]*m[1][1] - m[0][1]*m[1][0]; }
function det3(m) {
  return m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])
       - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])
       + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
}
function adj3(m) {
  const c = Array.from({length:3}, () => Array(3).fill(0));
  for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
    const sub = m.filter((_,r)=>r!==i).map(r=>r.filter((_,c)=>c!==j));
    c[j][i] = ((i+j)%2===0?1:-1)*det2(sub);
  }
  return c;
}
function inv3(m) {
  const d = det3(m);
  if (Math.abs(d)<1e-9) return null;
  const a = adj3(m);
  return a.map(r=>r.map(v=>(v/d).toFixed(3)));
}
function matMul(A, B) {
  const n = A.length, p = B[0].length, k = B.length;
  return Array.from({length:n}, (_,i) => Array.from({length:p}, (_,j) => Array.from({length:k}, (_,l)=>A[i][l]*B[l][j]).reduce((a,b)=>a+b,0)));
}
function transpose(m) { return m[0].map((_,j)=>m.map(r=>r[j])); }

const initA = [[2,1,3],[1,0,2],[3,2,1]];
const initB = [[1,2],[3,4],[5,6]];

export default function MatrixSim() {
  const [A, setA] = useState(initA.map(r=>[...r]));
  const [B, setB] = useState(initB.map(r=>[...r]));
  const [mode, setMode] = useState('inverse');
  const canvasRef = useRef(null);

  const detA = det3(A);
  const invA = inv3(A);
  const adjA = adj3(A);
  const transA = transpose(A);
  const mulAB = matMul(A, B);

  const updateA = (i, j, v) => {
    const n = A.map(r=>[...r]);
    n[i][j] = parseFloat(v) || 0;
    setA(n);
  };
  const updateB = (i, j, v) => {
    const n = B.map(r=>[...r]);
    n[i][j] = parseFloat(v) || 0;
    setB(n);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    canvas.width = w * devicePixelRatio; canvas.height = h * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    ctx.clearRect(0, 0, w, h);

    // Draw a 3D grid transformation visualization
    const cx = w/2, cy = h/2, scale = 40;
    ctx.fillStyle = 'rgba(79,138,255,0.03)';
    ctx.fillRect(0, 0, w, h);

    // Original grid (light)
    ctx.strokeStyle = 'rgba(79,138,255,0.15)';
    ctx.lineWidth = 1;
    for (let x = -5; x <= 5; x++) {
      ctx.beginPath(); ctx.moveTo(cx + x*scale, cy - 5*scale); ctx.lineTo(cx + x*scale, cy + 5*scale); ctx.stroke();
    }
    for (let y = -5; y <= 5; y++) {
      ctx.beginPath(); ctx.moveTo(cx - 5*scale, cy + y*scale); ctx.lineTo(cx + 5*scale, cy + y*scale); ctx.stroke();
    }

    // Transformed basis vectors from A
    const e1 = [A[0][0], A[1][0]];
    const e2 = [A[0][1], A[1][1]];

    // Transformed grid
    ctx.strokeStyle = 'rgba(56,245,196,0.12)';
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i*e2[0]*scale - 4*e1[0]*scale, cy - i*e2[1]*scale + 4*e1[1]*scale);
      ctx.lineTo(cx + i*e2[0]*scale + 4*e1[0]*scale, cy - i*e2[1]*scale - 4*e1[1]*scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + i*e1[0]*scale - 4*e2[0]*scale, cy - i*e1[1]*scale + 4*e2[1]*scale);
      ctx.lineTo(cx + i*e1[0]*scale + 4*e2[0]*scale, cy - i*e1[1]*scale - 4*e2[1]*scale);
      ctx.stroke();
    }

    const arrow = (x1,y1,x2,y2,col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      const ang = Math.atan2(y2-y1,x2-x1);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x2,y2);
      ctx.lineTo(x2-12*Math.cos(ang-0.4), y2-12*Math.sin(ang-0.4));
      ctx.lineTo(x2-12*Math.cos(ang+0.4), y2-12*Math.sin(ang+0.4));
      ctx.fill();
    };

    // Original basis
    arrow(cx, cy, cx + scale, cy, 'rgba(100,100,255,0.5)');
    arrow(cx, cy, cx, cy - scale, 'rgba(100,100,255,0.5)');

    // Transformed basis
    arrow(cx, cy, cx + e1[0]*scale, cy - e1[1]*scale, '#4f8aff');
    arrow(cx, cy, cx + e2[0]*scale, cy - e2[1]*scale, '#38f5c4');

    ctx.font = 'bold 12px DM Mono, monospace';
    ctx.fillStyle = '#4f8aff';
    ctx.fillText('e₁', cx + e1[0]*scale + 8, cy - e1[1]*scale);
    ctx.fillStyle = '#38f5c4';
    ctx.fillText('e₂', cx + e2[0]*scale + 8, cy - e2[1]*scale);

    // Det area parallelogram
    if (Math.abs(detA) > 0.01) {
      ctx.fillStyle = detA > 0 ? 'rgba(56,245,196,0.08)' : 'rgba(255,107,138,0.08)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + e1[0]*scale, cy - e1[1]*scale);
      ctx.lineTo(cx + (e1[0]+e2[0])*scale, cy - (e1[1]+e2[1])*scale);
      ctx.lineTo(cx + e2[0]*scale, cy - e2[1]*scale);
      ctx.closePath();
      ctx.fill();
    }

    // det label
    ctx.fillStyle = '#f5c842';
    ctx.font = '11px DM Mono, monospace';
    ctx.fillText(`det = ${detA.toFixed(2)}`, 12, h - 12);

  }, [A, mode]);

  const renderMatrix = (mat, label, color) => (
    <div className={styles.matBlock}>
      <div className={styles.matLabel} style={{color}}>{label}</div>
      <div className={styles.matGrid} style={{gridTemplateColumns:`repeat(${mat[0].length},1fr)`}}>
        {mat.flat().map((v,i) => (
          <div key={i} className={styles.matCell}>{typeof v === 'number' ? v.toFixed(2) : v}</div>
        ))}
      </div>
    </div>
  );

  return (
    <SimShell
      title="Matrices"
      equation="A⁻¹ = adj(A)/det(A)  ·  det(A) = Σ aᵢⱼ Cᵢⱼ"
      visualizer={<canvas ref={canvasRef} className={styles.canvas} />}
      readouts={
        <>
          <div className={styles.detBox} style={{gridColumn:'1/-1', borderColor: Math.abs(detA) < 0.01 ? '#ff6b8a' : '#38f5c4'}}>
            <span style={{fontSize:10,color:'var(--text-3)',textTransform:'uppercase'}}>det(A)</span>
            <span style={{fontSize:28,color: Math.abs(detA)<0.01 ? '#ff6b8a' : '#38f5c4', fontWeight:700, fontFamily:'var(--font-display)'}}>{detA.toFixed(3)}</span>
            <span style={{fontSize:10,color:'var(--text-3)'}}>{Math.abs(detA)<0.01?'Singular':'Invertible'}</span>
          </div>
        </>
      }
      controls={
        <>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Matrix A (3×3)</div>
            <div className={styles.inputGrid} style={{gridTemplateColumns:'repeat(3,1fr)'}}>
              {A.map((row,i) => row.map((v,j) => (
                <input key={`${i}${j}`} className={styles.cellInput} type="number" value={v} onChange={e=>updateA(i,j,e.target.value)} />
              )))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Matrix B (3×2)</div>
            <div className={styles.inputGrid} style={{gridTemplateColumns:'repeat(2,1fr)'}}>
              {B.map((row,i) => row.map((v,j) => (
                <input key={`${i}${j}`} className={styles.cellInput} type="number" value={v} onChange={e=>updateB(i,j,e.target.value)} />
              )))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Results</div>
            <div className={styles.results}>
              {invA ? renderMatrix(invA, 'A⁻¹', '#38f5c4') : <div className={styles.singular}>A is singular — inverse doesn't exist</div>}
              {renderMatrix(adjA.map(r=>r.map(v=>parseFloat(v.toFixed(2)))), 'adj(A)', '#f5c842')}
              {renderMatrix(transA, 'Aᵀ', '#4f8aff')}
              {renderMatrix(mulAB, 'A × B', '#b06bff')}
            </div>
          </div>
        </>
      }
    />
  );
}
