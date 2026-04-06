import React from 'react';
import styles from './SimShell.module.css';

export default function SimShell({ title, equation, controls, visualizer, readouts }) {
  return (
    <div className={styles.shell}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        {equation && <div className={styles.eq}>{equation}</div>}
      </div>
      <div className={styles.body}>
        <div className={styles.viz}>{visualizer}</div>
        <div className={styles.panel}>
          {readouts && <div className={styles.readouts}>{readouts}</div>}
          <div className={styles.controls}>{controls}</div>
        </div>
      </div>
    </div>
  );
}
