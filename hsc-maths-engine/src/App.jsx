import React, { Suspense, lazy } from 'react';
import Sidebar from './components/layout/Sidebar';
import { useAppStore } from './store/useAppStore';
import styles from './App.module.css';

const LogicSim  = lazy(() => import('./components/chapters/ch1-logic/LogicSim'));
const MatrixSim = lazy(() => import('./components/chapters/ch2-matrices/MatrixSim'));
const TrigSim   = lazy(() => import('./components/chapters/ch3-trig/TrigSim'));
const LinesSim  = lazy(() => import('./components/chapters/ch4-lines/LinesSim'));
const VectorSim = lazy(() => import('./components/chapters/ch5-vectors/VectorSim'));
const PlaneSim  = lazy(() => import('./components/chapters/ch6-lineplane/PlaneSim'));
const LPPSim    = lazy(() => import('./components/chapters/ch7-lpp/LPPSim'));

const CHAPTER_MAP = { 1:LogicSim, 2:MatrixSim, 3:TrigSim, 4:LinesSim, 5:VectorSim, 6:PlaneSim, 7:LPPSim };

function Loader() {
  return (
    <div className={styles.loader}>
      <div className={styles.loaderRing} />
      <span>Loading simulator…</span>
    </div>
  );
}

export default function App() {
  const { activeChapter } = useAppStore();
  const Sim = CHAPTER_MAP[activeChapter];
  return (
    <div className={styles.app}>
      <Sidebar />
      <main className={styles.main}>
        <Suspense fallback={<Loader />}>
          {Sim && <Sim key={activeChapter} />}
        </Suspense>
      </main>
    </div>
  );
}
