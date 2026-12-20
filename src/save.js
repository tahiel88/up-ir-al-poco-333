// save.js — guardado por capítulo (en el dispositivo del anfitrión) y opciones.
const KEY = 'upiap333_save';
const OPT = 'upiap333_opts';
const GAL = 'upiap333_gallery';

export const defaultOptions = {
  volume: 0.8, sensitivity: 1.0, quality: 'media', screamers: true, flashes: true, voice: true, gyro: false, invertY: false,
};

export function loadOptions() {
  try { return { ...defaultOptions, ...JSON.parse(localStorage.getItem(OPT) || '{}') }; } catch { return { ...defaultOptions }; }
}
export function saveOptions(o) { localStorage.setItem(OPT, JSON.stringify(o)); }

export function loadSave() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}
export function writeSave(data) {
  localStorage.setItem(KEY, JSON.stringify({ ...data, date: Date.now() }));
}
export function clearSave() { localStorage.removeItem(KEY); }

// Galería de coleccionables: global del dispositivo.
export function loadGallery() {
  try { return new Set(JSON.parse(localStorage.getItem(GAL) || '[]')); } catch { return new Set(); }
}
export function addToGallery(indices) {
  const g = loadGallery();
  indices.forEach(i => g.add(i));
  localStorage.setItem(GAL, JSON.stringify([...g]));
  return g;
}
