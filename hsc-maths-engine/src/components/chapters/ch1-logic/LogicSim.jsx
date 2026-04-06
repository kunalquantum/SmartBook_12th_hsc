import React, { useState, useEffect, useRef, useCallback } from 'react';
import SimShell from '../../layout/SimShell';
import styles from './LogicSim.module.css';

const OPS = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'IMP'];

function evalExpr(expr, vals) {
  try {
    let e = expr.toUpperCase()
      .replace(/\bP\b/g, vals.P ? '1' : '0')
      .replace(/\bQ\b/g, vals.Q ? '1' : '0')
      .replace(/\bR\b/g, vals.R ? '1' : '0')
      .replace(/AND/g, '&').replace(/OR/g, '|')
      .replace(/NOT\s*(\d)/g, (_, d) => d === '1' ? '0' : '1')
      .replace(/NAND/g, 'nd').replace(/NOR/g, 'nr').replace(/XOR/g, 'xr').replace(/IMP/g, 'im');
    // simple evaluator
    const compute = (s) => {
      s = s.trim();
      // parentheses
      let depth = 0, last = -1;
      for (let i = s.length - 1; i >= 0; i--) {
        if (s[i] === ')') depth++;
        else if (s[i] === '(') { depth--; if (depth === 0) { last = i; break; } }
      }
      if (s.startsWith('(') && last === s.length - 1) return compute(s.slice(1, -1));
      // find lowest precedence op
      depth = 0;
      let opIdx = -1, opLen = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') depth++;
        else if (s[i] === ')') depth--;
        else if (depth === 0) {
          for (const op of ['im','nr','nd','xr','|','&']) {
            if (s.startsWith(op, i)) { opIdx = i; opLen = op.length; break; }
          }
          if (opIdx === i) break;
        }
      }
      if (opIdx >= 0) {
        const L = compute(s.slice(0, opIdx));
        const R = compute(s.slice(opIdx + opLen));
        const op = s.slice(opIdx, opIdx + opLen);
        if (op === '&') return L & R;
        if (op === '|') return L | R;
        if (op === 'nd') return ~(L & R) & 1;
        if (op === 'nr') return ~(L | R) & 1;
        if (op === 'xr') return L ^ R;
        if (op === 'im') return (!L || R) ? 1 : 0;
      }
      if (s === '1') return 1;
      if (s === '0') return 0;
      return 0;
    };
    return compute(e) ? 1 : 0;
  } catch { return '?'; }
}

const PRESETS = [
  { label: 'P AND Q', expr: 'P AND Q' },
  { label: 'P OR Q', expr: 'P OR Q' },
  { label: 'NOT P', expr: 'NOT P' },
  { label: 'P IMP Q', expr: 'P IMP Q' },
  { label: 'P XOR Q', expr: 'P XOR Q' },
  { label: 'NOT (P AND Q)', expr: 'NOT (P AND NOT Q)' },
  { label: '(P OR Q) AND R', expr: '(P OR Q) AND R' },
];

export default function LogicSim() {
  const [expr, setExpr] = useState('(P OR Q) AND R');
  const [vars, setVars] = useState({ P: false, Q: false, R: false });
  const canvasRef = useRef(null);

  const rows = [];
  for (let p = 0; p < 2; p++)
    for (let q = 0; q < 2; q++)
      for (let r = 0; r < 2; r++) {
        const v = { P: !!p, Q: !!q, R: !!r };
        rows.push({ ...v, result: evalExpr(expr, v) });
      }

  const liveResult = evalExpr(expr, vars);

  // Canvas circuit drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = canvas.offsetWidth * devicePixelRatio;
    const H = canvas.height = canvas.offsetHeight * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);

    const drawGate = (x, y, type, inp1, inp2, out, label) => {
      ctx.save();
      ctx.strokeStyle = '#4f8aff';
      ctx.fillStyle = '#1a2235';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - 28, y - 20, 56, 40, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7eb8ff';
      ctx.font = 'bold 11px DM Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(type, x, y + 4);

      // input wires
      const inColor1 = inp1 ? '#38f5c4' : '#5a6b8a';
      const inColor2 = inp2 ? '#38f5c4' : '#5a6b8a';
      ctx.strokeStyle = inColor1; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 60, y - 10); ctx.lineTo(x - 28, y - 10); ctx.stroke();
      if (inp2 !== undefined) {
        ctx.strokeStyle = inColor2;
        ctx.beginPath(); ctx.moveTo(x - 60, y + 10); ctx.lineTo(x - 28, y + 10); ctx.stroke();
      }
      // output wire
      ctx.strokeStyle = out ? '#38f5c4' : '#5a6b8a';
      ctx.beginPath(); ctx.moveTo(x + 28, y); ctx.lineTo(x + 60, y); ctx.stroke();

      // dots
      [[-60, -10, inp1], [-60, inp2 !== undefined ? 10 : -10, inp2 ?? inp1]].forEach(([dx, dy, val]) => {
        ctx.fillStyle = val ? '#38f5c4' : '#5a6b8a';
        ctx.beginPath(); ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
    };

    // Draw a simple representative circuit
    const P = vars.P, Q = vars.Q, R = vars.R;
    const gate1Out = P || Q;
    const finalOut = gate1Out && R;

    ctx.fillStyle = 'rgba(79,138,255,0.04)';
    ctx.fillRect(0, 0, w, h);

    // Labels
    ctx.font = '12px DM Mono, monospace';
    ctx.fillStyle = '#a0aec8';
    ctx.fillText('P', 20, h/2 - 32);
    ctx.fillText('Q', 20, h/2 + 8);
    ctx.fillText('R', 20, h/2 + 68);

    drawGate(w * 0.35, h/2, 'OR', P, Q, gate1Out);
    drawGate(w * 0.65, h/2 + 28, 'AND', gate1Out, R, finalOut);

    // Output
    ctx.fillStyle = finalOut ? '#38f5c4' : '#ff6b8a';
    ctx.beginPath();
    ctx.arc(w * 0.65 + 70, h/2 + 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8eeff';
    ctx.font = 'bold 10px DM Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(finalOut ? '1' : '0', w * 0.65 + 70, h/2 + 32);

    // R input wire to AND gate
    ctx.strokeStyle = R ? '#38f5c4' : '#5a6b8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, h/2 + 68);
    ctx.lineTo(w * 0.65 - 60, h/2 + 38);
    ctx.stroke();

    ctx.strokeStyle = gate1Out ? '#38f5c4' : '#5a6b8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.35 + 28, h/2);
    ctx.lineTo(w * 0.65 - 60, h/2 + 18);
    ctx.stroke();

  }, [vars, expr]);

  return (
    <SimShell
      title="Mathematical Logic"
      equation="p ∧ q · p ∨ q · ¬p · p → q · p ↔ q"
      visualizer={
        <div className={styles.vizWrap}>
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
      }
      readouts={
        <>
          <div className={styles.resultBig} style={{ gridColumn: '1/-1', background: liveResult ? 'rgba(56,245,196,0.1)' : 'rgba(255,107,138,0.1)', border: `1px solid ${liveResult ? '#38f5c4' : '#ff6b8a'}40` }}>
            <span style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase' }}>Result</span>
            <span style={{ fontSize: 32, color: liveResult ? '#38f5c4' : '#ff6b8a', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{liveResult ? 'TRUE' : 'FALSE'}</span>
          </div>
          {Object.entries(vars).map(([k, v]) => (
            <div key={k} className={styles.varBtn} style={{ background: v ? 'rgba(79,138,255,0.15)' : 'var(--bg-2)', border: `1px solid ${v ? 'var(--accent)' : 'var(--border)'}` }} onClick={() => setVars(s => ({ ...s, [k]: !s[k] }))}>
              <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{k}</span>
              <span style={{ fontSize: 20, color: v ? 'var(--accent)' : 'var(--text-3)', fontWeight: 700 }}>{v ? '1' : '0'}</span>
            </div>
          ))}
        </>
      }
      controls={
        <>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Expression</div>
            <input className={styles.exprInput} value={expr} onChange={e => setExpr(e.target.value)} spellCheck={false} />
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Presets</div>
            <div className={styles.presets}>
              {PRESETS.map(p => (
                <button key={p.label} className={`${styles.preset} ${expr === p.expr ? styles.active : ''}`} onClick={() => setExpr(p.expr)}>{p.label}</button>
              ))}
            </div>
          </div>
          <div className={styles.section}>
            <div className={styles.sectionLabel}>Truth Table (P,Q,R)</div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead><tr><th>P</th><th>Q</th><th>R</th><th>Out</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} style={{ background: r.result ? 'rgba(56,245,196,0.06)' : 'transparent' }}>
                      <td>{r.P ? '1' : '0'}</td><td>{r.Q ? '1' : '0'}</td><td>{r.R ? '1' : '0'}</td>
                      <td style={{ color: r.result ? '#38f5c4' : '#ff6b8a', fontWeight: 700 }}>{r.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      }
    />
  );
}
