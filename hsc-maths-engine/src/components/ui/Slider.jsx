import React from 'react';
import styles from './Slider.module.css';

export default function Slider({ label, value, min, max, step = 0.01, unit = '', onChange }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        <span className={styles.value}>{typeof value === 'number' ? value.toFixed(2) : value}{unit}</span>
      </div>
      <input
        className={styles.range}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
      />
      <div className={styles.ticks}>
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}
