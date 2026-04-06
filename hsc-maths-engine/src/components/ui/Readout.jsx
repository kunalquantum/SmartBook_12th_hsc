import React from 'react';
import styles from './Readout.module.css';

export default function Readout({ label, value, unit = '', color }) {
  return (
    <div className={styles.wrap}>
      <span className={styles.label}>{label}</span>
      <span className={styles.value} style={color ? { color } : {}}>{value}{unit}</span>
    </div>
  );
}
