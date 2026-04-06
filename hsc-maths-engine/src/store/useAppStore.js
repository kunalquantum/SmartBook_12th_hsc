import { create } from 'zustand';

export const CHAPTERS = [
  { id: 1, num: '01', title: 'Mathematical Logic',    short: 'Logic',    color: '#4f8aff' },
  { id: 2, num: '02', title: 'Matrices',              short: 'Matrices', color: '#38f5c4' },
  { id: 3, num: '03', title: 'Trigonometric Functions', short: 'Trig',  color: '#f5c842' },
  { id: 4, num: '04', title: 'Pair of Straight Lines', short: 'Lines',  color: '#ff6b8a' },
  { id: 5, num: '05', title: 'Vectors',               short: 'Vectors',  color: '#b06bff' },
  { id: 6, num: '06', title: 'Line and Plane',        short: '3D Geo',   color: '#ff9f4a' },
  { id: 7, num: '07', title: 'Linear Programming',    short: 'LPP',      color: '#4affd4' },
];

export const useAppStore = create((set) => ({
  activeChapter: 1,
  setActiveChapter: (id) => set({ activeChapter: id }),
}));
