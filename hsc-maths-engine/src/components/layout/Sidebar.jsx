import React from 'react';
import { CHAPTERS, useAppStore } from '../../store/useAppStore';
import styles from './Sidebar.module.css';

export default function Sidebar() {
  const { activeChapter, setActiveChapter } = useAppStore();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <div className={styles.brandMark}>∑</div>
        <div className={styles.brandText}>
          <div className={styles.brandTitle}>HSC Maths</div>
          <div className={styles.brandSub}>Maharashtra · Class XII</div>
        </div>
      </div>
      <nav className={styles.nav}>
        {CHAPTERS.map(ch => (
          <button
            key={ch.id}
            className={`${styles.navItem} ${activeChapter === ch.id ? styles.active : ''}`}
            onClick={() => setActiveChapter(ch.id)}
            style={{ '--ch-color': ch.color }}
          >
            <span className={styles.chNum}>{ch.num}</span>
            <span className={styles.chTitle}>{ch.title}</span>
            {activeChapter === ch.id && <span className={styles.indicator} />}
          </button>
        ))}
      </nav>
      <div className={styles.footer}>
        <div className={styles.footerText}>Interactive Engine v1.0</div>
      </div>
    </aside>
  );
}
