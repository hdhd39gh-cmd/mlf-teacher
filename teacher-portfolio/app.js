/* =========================================================
   ملف شواهد الأداء الوظيفي للمعلمة — منطق التطبيق
   HTML + CSS + JavaScript فقط، بدون مكتبات خارجية.
   - البيانات النصية: localStorage
   - الملفات والصور (الشواهد): IndexedDB (مدمج في المتصفح) لتجنب امتلاء localStorage
   الأقسام:
   1) أدوات عامة   2) الأيقونات   3) التخزين   4) البيانات الافتراضية
   5) الواجهة العامة (رسائل/نوافذ)   6) المكتبة   7) حركة الفتح
   8) صفحة الدفتر والبنود   9) الشواهد   10) السيرة الذاتية
   11) الإعدادات وإدارة الدفاتر   12) النسخ الاحتياطي   13) التقارير والطباعة
   14) مولّد رمز QR   15) التشغيل
   ========================================================= */
'use strict';
(() => {

/* ================= 1) أدوات عامة ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"'`]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
const ar = n => Number(n || 0).toLocaleString('ar-EG');
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fmtDate = iso => { if (!iso) return '—'; const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')); return isNaN(d) ? '—' : d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }); };
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const clampStr = (s, max = 4000) => String(s ?? '').replace(/\u0000/g, '').slice(0, max);
const clampNum = (n, min, max) => Math.min(max, Math.max(min, Number.isFinite(+n) ? +n : min));
const isISODate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MB = 1048576;
const fmtSize = b => b >= MB ? ar((b / MB).toFixed(1)) + ' م.ب' : ar(Math.max(1, Math.round(b / 1024))) + ' ك.ب';

function safeUrl(u) {
  try { const x = new URL(String(u || '').trim()); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; }
  catch { return ''; }
}
function hexOk(h) { return /^#[0-9a-f]{6}$/i.test(String(h || '')); }
function shade(hex, p) {
  if (!hexOk(hex)) hex = '#a9c9a4';
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = p < 0 ? 0 : 255, f = Math.abs(p);
  r = Math.round((t - r) * f + r); g = Math.round((t - g) * f + g); b = Math.round((t - b) * f + b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
function colorVars(c) { return `--c:${c};--cd:${shade(c, -0.25)};--cl:${shade(c, 0.35)};--nb:${c};--nb-d:${shade(c, -0.25)};--nb-l:${shade(c, 0.55)}`; }
function download(blob, name) {
  const u = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = u; a.download = name.replace(/[\\/:*?"<>|]+/g, '-'); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
const blobToDataURL = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b); });
function dataURLToBlob(d) {
  const i = d.indexOf(','); const head = d.slice(0, i); const mime = (head.match(/^data:([^;,]+)/) || [])[1] || 'application/octet-stream';
  const bin = atob(d.slice(i + 1)); const arr = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
  return new Blob([arr], { type: mime });
}

/* ================= 2) الأيقونات (SVG مضمّنة) ================= */
const ICONS = {
  idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14 10h4M14 13h4"/>',
  people: '<circle cx="12" cy="8" r="3"/><circle cx="5.5" cy="9.5" r="2.2"/><circle cx="18.5" cy="9.5" r="2.2"/><path d="M6.5 19c.4-3 2.6-5 5.5-5s5.1 2 5.5 5M1.8 18c.3-2 1.6-3.4 3.7-3.4M22.2 18c-.3-2-1.6-3.4-3.7-3.4"/>',
  duty: '<circle cx="12" cy="7" r="3.2"/><path d="M6 16.5c.5-3.2 3-5 6-5s5.5 1.8 6 5"/><path d="M7.5 20.5h.01M12 20.5h.01M16.5 20.5h.01" stroke-width="3"/>',
  homeheart: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M12 17.5s-3.2-1.9-3.2-4a1.7 1.7 0 0 1 3.2-.8 1.7 1.7 0 0 1 3.2.8c0 2.1-3.2 4-3.2 4z"/>',
  gears: '<circle cx="9" cy="14" r="3"/><path d="M9 8.5v2M9 17.5v2M3.5 14h2M12.5 14h2M5.1 10.1l1.4 1.4M11.5 16.5l1.4 1.4M5.1 17.9l1.4-1.4M11.5 11.5l1.4-1.4"/><circle cx="17" cy="6.5" r="2"/><path d="M17 3v1.2M17 8.8V10M13.5 6.5h1.2M19.3 6.5h1.2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>',
  plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  plant: '<path d="M12 21v-7"/><path d="M12 14c0-4 2.5-6.5 7-6.5 0 4-2.5 6.5-7 6.5zM12 12c0-3.5-2-5.5-6-5.5 0 3.5 2 5.5 6 5.5z"/><path d="M7 21h10"/>',
  board: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20l4-4 4 4M7 9h6M7 12h4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
  checklist: '<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6.5h9M11 12.5h9M11 18.5h9"/>',
  grow: '<path d="M3 20l6-6 4 4 8-9"/><path d="M15 9h6v6"/>',
  cert: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5M21 9v6"/>',
  community: '<circle cx="8" cy="8" r="2.6"/><circle cx="16" cy="8" r="2.6"/><path d="M3 19c.4-3.2 2.4-5 5-5s4.6 1.8 5 5M11 19c.4-3.2 2.4-5 5-5s4.6 1.8 5 5"/>',
  lesson: '<rect x="3" y="3.5" width="18" height="12" rx="1.5"/><path d="M12 15.5V20M8 21l4-1.5 4 1.5M8 10l2.5-2.5 2.5 2.5 3-3"/>',
  swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  remedial: '<path d="M12 21s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.7-7 10-7 10z"/><path d="M12 10v5M9.5 12.5h5"/>',
  rocket: '<path d="M12 15l-3-3c1.5-4.5 4.5-7.5 10-8-.5 5.5-3.5 8.5-7 11z"/><path d="M9 12H5l2-3h4M12 15v4l3-2v-4"/><circle cx="15" cy="9" r="1.3"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M9.5 17h5v4h-5z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.8 0-1.3-1-1.6-1-2.7 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.2" r="1.2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6M12 16v4M8 8l2 2-2 2M12.5 12H16"/>',
  exam: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12l1.5 1.5L13 11M9 17h7"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/><path d="M12 10.5l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 12.8l2-.3z"/>',
  heart: '<path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.2 12 20 12 20z"/>',
  report: '<path d="M6 3h12v18H6z"/><path d="M9 16v2M12 13v5M15 10v8M9 7h6"/>',
  plusbook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 9v6M9 12h6"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  back: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  prev: '<path d="M9 6l6 6-6 6"/>',
  next: '<path d="M15 6l-6 6 6 6"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
  save: '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  images: '<rect x="6" y="3" width="15" height="13" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h12"/><circle cx="11" cy="8" r="1.6"/><path d="M21 13l-4-4-6 7"/>',
  pdf: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M8.5 16v-4h1.2a1.2 1.2 0 0 1 0 2.4H8.5M12.5 16v-4h1a2 2 0 0 1 0 4zM17 12h-1.6v4M15.4 14h1.3"/>',
  word: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M8.5 11l1.2 5 1.3-3.5 1.3 3.5 1.2-5"/>',
  ppt: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M10 17v-6h2a1.8 1.8 0 0 1 0 3.6h-2"/>',
  excel: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11l4 6M13 11l-4 6"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  drive: '<path d="M8.5 3h7l6 10.5-3.5 6h-12L2.5 13.5z"/><path d="M8.5 3l6.5 11H2.5M15.5 3L9 14l-3 5.5M21.5 13.5H9"/>',
  platform: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  note: '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6M8 8h8M8 11.5h6"/>',
  file: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 15.5h6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  school: '<path d="M3 10l9-6 9 6M5 9.5V20h14V9.5M9 20v-5h6v5M2 20h20"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>'
};
const BOOK_ICONS = ['idcard', 'people', 'duty', 'homeheart', 'gears', 'target', 'plan', 'laptop', 'plant', 'board', 'chart', 'checklist', 'grow', 'cert', 'community', 'lesson', 'swap', 'remedial', 'rocket', 'bulb', 'star', 'trophy', 'briefcase', 'flag', 'palette', 'monitor', 'exam', 'folder', 'heart', 'report', 'plusbook', 'book'];
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.file}</svg>`;
const PALETTE = ['#a9c9a4', '#e3a184', '#e2c66b', '#9fcfae', '#8fb7e0', '#b7a0da', '#e9b2c2', '#efc493', '#8ec8c4', '#d6c193', '#d6a0a6', '#b8c48a'];

/* ================= 3) التخزين ================= */
const STORE_KEY = 'tep.portfolio.v1';

// IndexedDB لملفات الشواهد (الصور والفيديو وPDF...) — لا تُحمَّل إلا عند الحاجة
const DB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no-idb'));
    const r = indexedDB.open('tep-files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction('files', mode); const req = fn(t.objectStore('files'));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abort'));
    });
  };
  return {
    put: (id, rec) => run('readwrite', s => s.put(rec, id)),
    get: id => run('readonly', s => s.get(id)),
    del: id => id ? run('readwrite', s => s.delete(id)).catch(() => {}) : Promise.resolve(),
    clear: () => run('readwrite', s => s.clear())
  };
})();

const urlCache = new Map();
async function fileURL(id) {
  if (!id) return '';
  if (urlCache.has(id)) return urlCache.get(id);
  try {
    const rec = await DB.get(id); if (!rec || !rec.blob) return '';
    const u = URL.createObjectURL(rec.blob); urlCache.set(id, u); return u;
  } catch { return ''; }
}
function clearUrlCache() { urlCache.forEach(u => URL.revokeObjectURL(u)); urlCache.clear(); }

let S = null; // الحالة الكاملة
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { const parsed = JSON.parse(raw); const clean = sanitizeState(parsed); if (clean) return clean; }
  } catch (e) { console.warn('load failed', e); }
  return defaultState();
}
function setSaveState(kind, text) { const el = $('#saveState'); if (!el) return; el.className = 'save-state ' + kind; el.textContent = text; }
function save(manual = false) {
  try {
    S.updatedAt = new Date().toISOString();
    localStorage.setItem(STORE_KEY, JSON.stringify(S));
    setSaveState('', 'محفوظ على هذا الجهاز ✓');
    if (manual) toast('تم حفظ جميع البيانات بنجاح ✓', 'ok');
    return true;
  } catch (e) {
    setSaveState('err', 'تعذّر الحفظ!');
    toast('تعذّر الحفظ: مساحة التخزين في المتصفح ممتلئة. صدّري نسخة احتياطية ثم احذفي بعض البيانات.', 'err');
    return false;
  }
}
const _deferredSave = debounce(() => save(false), 450);
function scheduleSave() { setSaveState('saving', 'جارٍ الحفظ…'); _deferredSave(); }

/* ================= 4) البيانات الافتراضية ================= */
const STATUS = { todo: 'لم يبدأ', doing: 'قيد التنفيذ', done: 'مكتمل' };
const ITEM_FIELDS = ['title', 'desc', 'goal', 'date', 'place', 'target', 'beneficiaries', 'steps', 'results', 'impact', 'recommendations', 'notes', 'status', 'progress'];
const DEFAULT_BOOKS = [
  ['cv', 'السيرة الذاتية', 'idcard', []],
  ['duties', 'أداء الواجبات الوظيفية', 'duty', ['الالتزام بأوقات الدوام', 'تنفيذ المهام والتكليفات', 'الالتزام بالأنظمة والتعليمات', 'المحافظة على ممتلكات المدرسة', 'المشاركة في الاجتماعات واللجان', 'تسليم الأعمال المطلوبة في موعدها']],
  ['profcom', 'التفاعل مع المجتمع المهني', 'people', ['المشاركة في مجتمعات التعلم المهنية', 'تبادل الخبرات مع المعلمات', 'تقديم ورش أو لقاءات تدريبية', 'حضور الاجتماعات المهنية', 'تنفيذ الزيارات التبادلية', 'مشاركة المصادر التعليمية']],
  ['parents', 'التفاعل مع أولياء الأمور', 'homeheart', ['التواصل الفعال مع أولياء الأمور', 'إشعار ولي الأمر بمستوى الطالبة', 'متابعة حالات الغياب والتأخر', 'معالجة جوانب الضعف بالتعاون مع الأسرة', 'تقديم إرشادات تعليمية للأسرة', 'توثيق التواصل ونتائجه']],
  ['strategies', 'التنويع في استراتيجيات التدريس', 'gears', ['التعلم التعاوني', 'التعلم النشط', 'حل المشكلات', 'التعلم باللعب', 'الصف المقلوب', 'التعلم القائم على المشروعات', 'مراعاة الفروق الفردية', 'استخدام استراتيجيات التفكير']],
  ['results', 'تحسين نتائج المتعلمين', 'target', ['دراسة نتائج الطالبات', 'تحديد جوانب القوة والضعف', 'تنفيذ خطط علاجية', 'تنفيذ خطط إثرائية', 'متابعة تقدم الطالبات', 'مقارنة النتائج قبل المعالجة وبعدها', 'قياس أثر الخطط المنفذة']],
  ['plan', 'إعداد وتنفيذ خطة التعلم', 'plan', ['إعداد التحضير اليومي', 'تحديد أهداف التعلم', 'تخطيط الأنشطة', 'اختيار الاستراتيجيات المناسبة', 'اختيار أدوات التقويم', 'مراعاة الفروق الفردية', 'إعداد البدائل التعليمية']],
  ['tech', 'توظيف تقنيات ووسائل التعلم المناسبة', 'laptop', ['استخدام المنصات التعليمية', 'إعداد عروض تقديمية', 'استخدام السبورة التفاعلية', 'تصميم أنشطة رقمية', 'إنتاج فيديوهات تعليمية', 'استخدام تطبيقات الذكاء الاصطناعي', 'تصميم ألعاب تعليمية', 'مراعاة الأمان الرقمي']],
  ['env', 'تهيئة البيئة التعليمية', 'plant', ['تنظيم البيئة الصفية', 'توفير وسائل تعليمية مناسبة', 'تطبيق اشتراطات الأمن والسلامة', 'توفير بيئة محفزة', 'عرض أعمال الطالبات', 'مراعاة احتياجات الطالبات']],
  ['classroom', 'الإدارة الصفية', 'board', ['تنظيم وقت الحصة', 'إدارة سلوك الطالبات', 'تعزيز السلوك الإيجابي', 'تحفيز المشاركة', 'تطبيق قواعد الصف', 'معالجة المشكلات الصفية', 'توفير بيئة تعليمية آمنة']],
  ['analysis', 'تحليل نتائج المتعلمين وتشخيص مستوياتهم', 'chart', ['تحليل نتائج الاختبارات', 'تصنيف مستويات الطالبات', 'تحديد المهارات غير المتقنة', 'إعداد رسوم وتقارير للنتائج', 'وضع خطط التحسين', 'متابعة التحسن', 'قياس الأثر']],
  ['assessment', 'تنوع أساليب التقويم', 'checklist', ['التقويم القبلي', 'التقويم التكويني', 'التقويم الختامي', 'التقويم الذاتي', 'تقويم الأقران', 'الملاحظة', 'ملفات الإنجاز', 'الاختبارات الورقية والإلكترونية', 'قوائم الرصد وسلالم التقدير']],
  ['growth', 'التطوير والنمو المهني', 'grow', ['إعداد خطة النمو المهني الذاتية', 'حضور الورش والملتقيات التربوية', 'القراءات والبحوث التربوية', 'تطبيق ما تم التدرب عليه داخل الصف']],
  ['courses', 'الدورات والبرامج التدريبية', 'cert', ['الدورات الحضورية', 'الدورات عن بُعد', 'البرامج التدريبية المعتمدة', 'الشهادات المكتسبة']],
  ['plc', 'المجتمعات المهنية', 'community', ['اجتماعات مجتمع التعلم المهني', 'دراسة الدروس والحالات', 'مشاركة الممارسات المتميزة', 'محاضر الاجتماعات']],
  ['lessons', 'الدروس التطبيقية', 'lesson', ['تخطيط الدرس التطبيقي', 'تنفيذ الدرس التطبيقي', 'استمارة الحضور والتقييم', 'التغذية الراجعة']],
  ['visits', 'تبادل الزيارات', 'swap', ['جدول الزيارات التبادلية', 'زيارات منفذة', 'زيارات مستقبلة', 'نماذج تقييم الزيارة']],
  ['remedial', 'الخطط العلاجية', 'remedial', ['تشخيص الطالبات المتعثرات', 'إعداد الخطة العلاجية', 'تنفيذ الجلسات العلاجية', 'قياس التحسن بعد المعالجة']],
  ['enrichment', 'الخطط الإثرائية', 'rocket', ['تحديد الطالبات المتميزات', 'إعداد الأنشطة الإثرائية', 'تنفيذ البرامج الإثرائية', 'مشاركات الطالبات في المسابقات']],
  ['initiatives', 'المبادرات والمشروعات', 'bulb', ['فكرة المبادرة وأهدافها', 'خطة التنفيذ', 'تنفيذ المبادرة', 'نتائج المبادرة وأثرها']],
  ['activities', 'الأنشطة الطلابية', 'star', ['أنشطة صفية', 'أنشطة لاصفية', 'المناسبات والأيام العالمية', 'مشاركات الطالبات']],
  ['achievements', 'الإنجازات والجوائز', 'trophy', ['الجوائز والتكريمات', 'الإنجازات المهنية', 'إنجازات الطالبات بإشراف المعلمة']],
  ['assignments', 'التكليفات والمهام', 'briefcase', ['قرارات التكليف', 'عضوية اللجان المدرسية', 'المهام الإضافية', 'الإشراف والمناوبة']],
  ['participation', 'المشاركات المدرسية والمجتمعية', 'flag', ['الإذاعة المدرسية', 'الفعاليات المدرسية', 'العمل التطوعي', 'الشراكة المجتمعية']],
  ['aids', 'إنتاج وتصميم الوسائل التعليمية', 'palette', ['وسائل تعليمية يدوية', 'وسائل رقمية', 'بطاقات وأوراق عمل', 'نماذج ومجسمات']],
  ['digital', 'توظيف المنصات الرقمية', 'monitor', ['منصة مدرستي', 'الفصول الافتراضية', 'الواجبات والاختبارات الإلكترونية', 'منصات تعليمية مساندة']],
  ['exams', 'الاختبارات وتحليل النتائج', 'exam', ['إعداد الاختبارات وجدول المواصفات', 'نتائج الاختبارات', 'تحليل النتائج إحصائيًا', 'الإجراءات المتخذة بعد التحليل']],
  ['studentwork', 'نماذج أعمال الطالبات', 'folder', ['أعمال متميزة', 'مشاريع الطالبات', 'ملفات إنجاز الطالبات', 'أوراق عمل منجزة']],
  ['thanks', 'الشكر والتقدير', 'heart', ['شهادات شكر من الإدارة', 'شكر من جهات خارجية', 'شكر من أولياء الأمور']],
  ['impact', 'التقارير وقياس الأثر', 'report', ['تقارير البرامج المنفذة', 'أدوات قياس الأثر', 'مقارنة النتائج القبلية والبعدية', 'التقرير الختامي']],
  ['extra', 'عنصر إضافي', 'plusbook', []]
];
const CV_LINES = [
  ['idNo', 'رقم الهوية (اختياري)', 'text'], ['specialty', 'التخصص', 'text'], ['qualification', 'المؤهل العلمي', 'text'],
  ['university', 'الجامعة / جهة التخرج', 'text'], ['gradYear', 'سنة التخرج', 'text'], ['experience', 'سنوات الخبرة', 'text'],
  ['stage', 'المرحلة الدراسية', 'text'], ['grades', 'الصفوف التي تدرسها', 'text'], ['subjects', 'المواد التي تدرسها', 'text'],
  ['school', 'المدرسة', 'text'], ['eduAdmin', 'الإدارة التعليمية', 'text'], ['email', 'البريد الإلكتروني', 'email'], ['phone', 'رقم التواصل', 'tel']
];
const CV_AREAS = [
  ['bio', 'نبذة تعريفية', 'نبذة مختصرة عنك وعن رؤيتك في التعليم…'], ['vision', 'الرؤية', ''], ['mission', 'الرسالة', ''],
  ['values', 'القيم المهنية', 'اكتبي كل قيمة في سطر مستقل…'], ['skills', 'المهارات', 'اكتبي كل مهارة في سطر مستقل…'],
  ['courses', 'الدورات التدريبية', 'اكتبي كل دورة في سطر مستقل…'], ['achievements', 'الإنجازات والجوائز', 'اكتبي كل إنجاز في سطر مستقل…'],
  ['experiences', 'الخبرات العملية', 'اكتبي كل خبرة في سطر مستقل…']
];
const CV_KEYS = ['name', 'jobTitle', ...CV_LINES.map(x => x[0]), ...CV_AREAS.map(x => x[0])];

function newItem(title) {
  return { id: uid(), title: clampStr(title, 200), desc: '', goal: '', date: '', place: '', target: '', beneficiaries: '', steps: '', results: '', impact: '', recommendations: '', notes: '', status: 'todo', progress: 0, evidence: [], createdAt: new Date().toISOString() };
}
function defaultState() {
  const cv = { photo: '', evidence: [] }; CV_KEYS.forEach(k => cv[k] = '');
  return {
    version: 1,
    profile: { school: '', teacher: '', year: '', principal: '', logo: '' },
    cv,
    notebooks: DEFAULT_BOOKS.map(([key, title, ic, items], i) => ({
      id: uid(), key, type: key === 'cv' ? 'cv' : 'element', title, icon: ic, color: PALETTE[i % PALETTE.length], hidden: false,
      items: items.map(newItem)
    })),
    updatedAt: new Date().toISOString()
  };
}

// تنظيف أي بيانات قادمة من التخزين أو من ملف استيراد (حماية من البيانات التالفة أو الضارة)
const EV_KINDS = ['image', 'pdf', 'word', 'ppt', 'excel', 'video', 'audio', 'link', 'drive', 'platform', 'qr', 'note', 'other'];
const safeImgData = d => (typeof d === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(d) && d.length < 3 * MB) ? d : '';
function sanitizeEvidence(e) {
  if (!e || typeof e !== 'object') return null;
  const kind = EV_KINDS.includes(e.kind) ? e.kind : 'other';
  return {
    id: clampStr(e.id || uid(), 80), kind, name: clampStr(e.name, 200) || 'شاهد', desc: clampStr(e.desc, 1000),
    date: isISODate(e.date) ? e.date : todayISO(), fileId: e.fileId ? clampStr(e.fileId, 80) : null, thumbId: e.thumbId ? clampStr(e.thumbId, 80) : null,
    mime: clampStr(e.mime, 100), size: clampNum(e.size, 0, 1e10), ext: clampStr(e.ext, 10).replace(/[^a-z0-9]/gi, ''),
    url: safeUrl(e.url), text: clampStr(e.text, 6000)
  };
}
function sanitizeState(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.notebooks)) return null;
  const base = defaultState();
  const p = d.profile || {};
  base.profile = { school: clampStr(p.school, 120), teacher: clampStr(p.teacher, 120), year: clampStr(p.year, 40), principal: clampStr(p.principal, 120), logo: safeImgData(p.logo) };
  const c = d.cv || {};
  CV_KEYS.forEach(k => base.cv[k] = clampStr(c[k], k.length > 0 && CV_AREAS.some(a => a[0] === k) ? 4000 : 200));
  base.cv.photo = safeImgData(c.photo);
  base.cv.evidence = (Array.isArray(c.evidence) ? c.evidence : []).map(sanitizeEvidence).filter(Boolean).slice(0, 500);
  base.notebooks = d.notebooks.slice(0, 120).map((n, i) => {
    if (!n || typeof n !== 'object') return null;
    return {
      id: clampStr(n.id || uid(), 80), key: clampStr(n.key, 40), type: n.type === 'cv' ? 'cv' : 'element',
      title: clampStr(n.title, 120) || 'دفتر', icon: BOOK_ICONS.includes(n.icon) ? n.icon : 'book',
      color: hexOk(n.color) ? n.color : PALETTE[i % PALETTE.length], hidden: !!n.hidden,
      items: (Array.isArray(n.items) ? n.items : []).slice(0, 300).map(it => {
        if (!it || typeof it !== 'object') return null;
        const x = newItem(it.title);
        x.id = clampStr(it.id || uid(), 80);
        ['desc', 'goal', 'place', 'target', 'steps', 'results', 'impact', 'recommendations', 'notes'].forEach(f => x[f] = clampStr(it[f], 4000));
        x.date = isISODate(it.date) ? it.date : '';
        x.beneficiaries = it.beneficiaries === '' || it.beneficiaries == null ? '' : clampNum(parseInt(it.beneficiaries, 10), 0, 1e6);
        x.status = STATUS[it.status] ? it.status : 'todo';
        x.progress = clampNum(it.progress, 0, 100);
        x.createdAt = clampStr(it.createdAt, 40);
        x.evidence = (Array.isArray(it.evidence) ? it.evidence : []).map(sanitizeEvidence).filter(Boolean).slice(0, 500);
        return x;
      }).filter(Boolean)
    };
  }).filter(Boolean);
  if (!base.notebooks.some(n => n.type === 'cv')) base.notebooks.unshift(defaultState().notebooks[0]);
  base.updatedAt = clampStr(d.updatedAt, 40);
  base.sample = !!d.sample;
  return base;
}

const getNb = id => S.notebooks.find(n => n.id === id);
function nbStats(nb) {
  if (nb.type === 'cv') {
    const filled = CV_KEYS.filter(k => String(S.cv[k] || '').trim()).length + (S.cv.photo ? 1 : 0);
    const total = CV_KEYS.length + 1;
    return { total, done: filled, ev: S.cv.evidence.length, pct: Math.round(filled / total * 100) };
  }
  const items = nb.items; const done = items.filter(i => i.status === 'done').length;
  const ev = items.reduce((a, i) => a + i.evidence.length, 0);
  const pct = items.length ? Math.round(items.reduce((a, i) => a + (i.status === 'done' ? 100 : (+i.progress || 0)), 0) / items.length) : 0;
  return { total: items.length, done, ev, pct };
}

/* ================= 5) الواجهة العامة ================= */
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; t.setAttribute('role', 'status');
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, kind === 'err' ? 5200 : 2800);
}
function busy(on, text) { $('#busy').hidden = !on; if (text) $('#busyText').textContent = text; }

function modal({ title, body = '', actions = [], size = '', onOpen } = {}) {
  return new Promise(resolve => {
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head"><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-x aria-label="إغلاق">${icon('close')}</button></div>
      <div class="modal-body"></div><div class="modal-foot"></div></div>`;
    const b = $('.modal-body', back);
    if (typeof body === 'string') b.innerHTML = body; else b.appendChild(body);
    const foot = $('.modal-foot', back);
    let closed = false;
    const close = v => {
      if (closed) return; closed = true;
      back.classList.add('out'); document.removeEventListener('keydown', onKey);
      setTimeout(() => back.remove(), 200); resolve(v);
    };
    const onKey = e => { if (e.key === 'Escape') close(null); };
    actions.forEach(a => {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn ' + (a.cls || ''); btn.textContent = a.label;
      btn.addEventListener('click', async () => {
        if (a.validate) { const ok = await a.validate(back); if (!ok) return; }
        close(a.value);
      });
      foot.appendChild(btn);
    });
    if (!actions.length) foot.remove();
    document.addEventListener('keydown', onKey);
    back.addEventListener('mousedown', e => { if (e.target === back) close(null); });
    back.addEventListener('click', e => { if (e.target.closest('[data-x]')) close(null); });
    $('#modalRoot').appendChild(back);
    if (onOpen) onOpen(back, close);
    const f = $('input:not([type=hidden]):not([type=color]),textarea,select', b);
    if (f) setTimeout(() => f.focus(), 80);
  });
}
const confirmBox = (msg, ok = 'نعم، احذفي') => modal({
  title: 'تأكيد', body: `<p>${esc(msg)}</p>`,
  actions: [{ label: ok, cls: 'danger', value: true }, { label: 'إلغاء', cls: 'ghost', value: false }]
}).then(v => !!v);
async function promptBox(title, label, value = '', max = 150) {
  let out = null;
  const v = await modal({
    title,
    body: `<label class="field"><span>${esc(label)}</span><input class="inp" id="pIn" maxlength="${max}" value="${esc(value)}"></label><div class="form-err" id="pErr"></div>`,
    actions: [{ label: 'حفظ', cls: 'primary', value: true, validate: w => { const s = $('#pIn', w).value.trim(); if (!s) { $('#pErr', w).textContent = 'هذا الحقل مطلوب.'; return false; } out = s; return true; } }, { label: 'إلغاء', cls: 'ghost', value: false }],
    onOpen: (w, close) => $('#pIn', w).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('.modal-foot .primary', w).click(); } })
  });
  return v ? out : null;
}

// اختيار ملف عبر نافذة النظام
function pickFiles(accept, multiple = false) {
  return new Promise(resolve => {
    const inp = $('#filePicker'); const fresh = inp.cloneNode(); inp.replaceWith(fresh);
    fresh.accept = accept || ''; fresh.multiple = !!multiple; fresh.value = '';
    fresh.addEventListener('change', () => resolve(Array.from(fresh.files || [])), { once: true });
    fresh.click();
  });
}

// ضغط الصور قبل الحفظ
function loadImage(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { URL.revokeObjectURL(u); res(img); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bad-image')); };
    img.src = u;
  });
}
async function compressImage(file, max = 1600, q = 0.82, mime = 'image/jpeg') {
  const img = await loadImage(file);
  let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, max / Math.max(w, h));
  w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (mime === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
  x.drawImage(img, 0, 0, w, h);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encode')), mime, q));
}

/* ================= 6) المكتبة ================= */
let preview = false;
let lastCols = 0;
function colsFor() { const w = innerWidth; return w >= 1150 ? 6 : w >= 900 ? 5 : w >= 600 ? 4 : 3; }
function binderHTML(nb, extraCls = '') {
  const st = nbStats(nb);
  return `<button type="button" class="binder ${extraCls}" data-nb="${esc(nb.id)}" style="${colorVars(nb.color)}" aria-label="فتح دفتر ${esc(nb.title)} — نسبة الإنجاز ${st.pct}٪">
    <span class="b-rings"><i></i><i></i><i></i></span>
    <span class="b-icon">${icon(nb.icon)}</span>
    <span class="b-label">${esc(nb.title)}</span>
    <span class="b-prog"><i style="width:${st.pct}%"></i></span>
  </button>`;
}
function renderShelves() {
  const cols = colsFor(); lastCols = cols;
  const list = S.notebooks.filter(n => !n.hidden);
  const slots = list.map(n => binderHTML(n));
  if (!preview) slots.push(`<button type="button" class="binder add" data-act="add-book" aria-label="إضافة دفتر جديد"><span class="b-icon">${icon('plus')}</span><span>دفتر جديد</span></button>`);
  let html = '';
  for (let i = 0; i < slots.length; i += cols) {
    html += `<div class="shelf"><div class="shelf-books" style="--cols:${cols}">${slots.slice(i, i + cols).join('')}</div><div class="plank"></div></div>`;
  }
  $('#shelves').innerHTML = html || '<p style="color:#f6dfae;text-align:center">لا توجد دفاتر ظاهرة. أظهريها من الإعدادات.</p>';
  renderOverall();
}
function renderOverall() {
  const els = S.notebooks.filter(n => n.type === 'element' && !n.hidden);
  const items = els.flatMap(n => n.items);
  const done = items.filter(i => i.status === 'done').length;
  const ev = items.reduce((a, i) => a + i.evidence.length, 0) + S.cv.evidence.length;
  const pct = items.length ? Math.round(items.reduce((a, i) => a + (i.status === 'done' ? 100 : +i.progress || 0), 0) / items.length) : 0;
  $('#overall').innerHTML = `<span class="ov-lbl">الإنجاز العام <b>${ar(pct)}٪</b></span><span class="bar"><i style="width:${pct}%"></i></span><span class="ov-sub">${ar(done)} بند مكتمل · ${ar(ev)} شاهد</span>`;
}
function renderHeader() {
  $('#fSchool').value = S.profile.school; $('#fTeacher').value = S.profile.teacher; $('#fYear').value = S.profile.year;
  $('#logoImg').src = S.profile.logo || 'assets/logo-default.svg';
  document.title = (S.profile.teacher ? S.profile.teacher + ' — ' : '') + 'ملف شواهد الأداء الوظيفي للمعلمة';
}
function setPreview(on) {
  preview = on; document.body.classList.toggle('preview', on);
  $('#btnPreview').setAttribute('aria-pressed', String(on));
  $('#btnPreview').innerHTML = icon(on ? 'eyeoff' : 'eye');
  $('#previewBanner').hidden = !on;
  ['#fSchool', '#fTeacher', '#fYear'].forEach(s => $(s).readOnly = on);
  renderShelves();
  if (openState) renderPage();
}

/* ================= 7) حركة فتح الدفتر ================= */
let openState = null; // { nbId }
let current = { itemId: null, cvEdit: false };
let animating = false;

function flybookHTML(nb) {
  return `<div class="flybook" style="${colorVars(nb.color)}">
    <div class="fb-page"><span class="fb-ic">${icon(nb.icon)}</span><span class="fb-title">${esc(nb.title)}</span></div>
    <div class="fb-cover"><div class="fb-front">${binderHTML(nb)}</div><div class="fb-back"></div></div>
    <div class="fb-rings"><i></i><i></i><i></i><i></i></div>
  </div>`;
}
function bookTarget() {
  const vw = innerWidth, vh = innerHeight;
  let h = Math.min(vh * 0.62, 440); let w = h * 0.72;
  if (w > vw * 0.44) { w = vw * 0.44; h = w / 0.72; }
  return { left: vw / 2 - w / 2, top: vh / 2 - h / 2, width: w, height: h };
}
const px = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });

async function openNotebook(nbId, binderEl) {
  if (animating || openState) return;
  const nb = getNb(nbId); if (!nb) return;
  animating = true;
  openState = { nbId };
  current.itemId = nb.items && nb.items[0] ? nb.items[0].id : null;
  current.cvEdit = nb.type === 'cv' && !S.cv.name;
  document.body.classList.add('book-open');
  try { history.pushState({ book: nbId }, ''); } catch { /* file:// قد يمنع ذلك */ }
  const stage = $('#stage');
  if (reduceMotion || !binderEl) { stage.innerHTML = ''; showPage(); animating = false; return; }
  const r = binderEl.getBoundingClientRect();
  stage.innerHTML = flybookHTML(nb);
  const fb = $('.flybook', stage);
  fb.classList.add('no-anim'); Object.assign(fb.style, px(r));
  binderEl.classList.add('lifted');
  fb.getBoundingClientRect(); fb.classList.remove('no-anim');
  const t = bookTarget();
  Object.assign(fb.style, px(t));                 // 1) تكبير الدفتر إلى المنتصف
  await wait(540);
  fb.classList.add('open');                       // 2) فتح الغلاف بحركة ثلاثية الأبعاد
  fb.style.transform = `translateX(${t.width / 2}px)`;
  await wait(860);
  showPage();                                     // 3) الانتقال إلى صفحة العنصر
  fb.classList.add('fade');
  animating = false;
}
function showPage() {
  const pv = $('#pageView'); pv.hidden = false; pv.scrollTop = 0;
  renderPage();
  pv.classList.remove('flip-out'); pv.classList.add('flip-in');
  setTimeout(() => pv.classList.remove('flip-in'), 600);
  setTimeout(() => { const b = $('.pv-top .gold-pill', pv); b && b.focus({ preventScroll: true }); }, 80);
}
function requestClose() {
  if (history.state && history.state.book) { try { history.back(); return; } catch { /* تجاهل */ } }
  closeNotebook();
}
async function closeNotebook() {
  if (!openState || animating) return;
  animating = true;
  const pv = $('#pageView');
  pv.classList.add('flip-out');
  await wait(reduceMotion ? 0 : 300);
  pv.hidden = true; pv.classList.remove('flip-out'); pv.innerHTML = '';
  clearUrlCache(); lazyObs && lazyObs.disconnect();
  const nb = getNb(openState.nbId);
  const fb = $('#stage .flybook');
  if (!reduceMotion && fb && nb) {
    // إعادة بناء الدفتر الطائر بالعنوان الحالي (إن تم التنقل بين الدفاتر)
    $('#stage').innerHTML = flybookHTML(nb);
    const f2 = $('#stage .flybook'); const t = bookTarget();
    f2.classList.add('no-anim', 'open'); Object.assign(f2.style, px(t)); f2.style.transform = `translateX(${t.width / 2}px)`;
    f2.getBoundingClientRect(); f2.classList.remove('no-anim');
    f2.classList.remove('open'); f2.style.transform = '';
    await wait(760);
    renderShelves();
    const binder = $(`#shelves .binder[data-nb="${CSS.escape(nb.id)}"]`);
    document.body.classList.remove('book-open');
    if (binder) {
      binder.classList.add('lifted');
      const r = binder.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) { Object.assign(f2.style, px(r)); await wait(500); }
      binder.classList.remove('lifted');
    }
  } else {
    document.body.classList.remove('book-open');
    renderShelves();
  }
  $('#stage').innerHTML = '';
  openState = null; animating = false;
  const b = $(`#shelves .binder[data-nb="${CSS.escape(nb ? nb.id : '')}"]`); b && b.focus({ preventScroll: true });
}
window.addEventListener('popstate', () => { if (openState) closeNotebook(); });

/* ================= 8) صفحة الدفتر والبنود ================= */
function visibleBooks() { return S.notebooks.filter(n => !n.hidden); }
function renderPage() {
  const nb = getNb(openState.nbId); if (!nb) return;
  const pv = $('#pageView'); clearUrlCache();
  const vis = visibleBooks(); const idx = vis.findIndex(n => n.id === nb.id);
  const top = `<div class="pv-top">
      <div class="pv-nav">
        <button type="button" class="round-btn" data-act="nb-prev" title="الدفتر السابق" aria-label="الدفتر السابق" ${idx <= 0 ? 'disabled' : ''}>${icon('prev')}</button>
        <button type="button" class="round-btn" data-act="nb-next" title="الدفتر التالي" aria-label="الدفتر التالي" ${idx >= vis.length - 1 ? 'disabled' : ''}>${icon('next')}</button>
      </div>
      <button type="button" class="gold-pill" data-act="close">${icon('back')} العودة إلى المكتبة</button>
    </div>`;
  pv.innerHTML = `<div class="pv-wrap" style="${colorVars(nb.color)}">${top}${nb.type === 'cv' ? cvHTML(nb) : elementHTML(nb)}</div>`;
  if (nb.type === 'cv') bindCV(); else { renderSheet(); }
  observeLazy(pv);
}
function headStatsHTML(nb) {
  const st = nbStats(nb);
  return nb.type === 'cv'
    ? `اكتمل ${ar(st.done)} من ${ar(st.total)} حقول · عدد المرفقات ${ar(st.ev)}`
    : `اكتمل ${ar(st.done)} من ${ar(st.total)} بنود · عدد الشواهد ${ar(st.ev)}`;
}
function elementHTML(nb) {
  const st = nbStats(nb);
  return `<article class="paper">
    <div class="pv-head">
      <div class="pv-icon">${icon(nb.icon)}</div>
      <div style="flex:1">
        <h2 id="nbTitle">${esc(nb.title)} <button type="button" class="mini-btn edit-only" data-act="nb-rename" title="تعديل اسم الدفتر" aria-label="تعديل اسم الدفتر">${icon('edit')}</button></h2>
        <p class="pv-stats" id="nbStats">${headStatsHTML(nb)}</p>
      </div>
    </div>
    <div class="prog"><span>نسبة الإنجاز</span><span class="bar"><i id="nbBar" style="width:${st.pct}%"></i></span><b id="nbPct">${ar(st.pct)}٪</b></div>
    <div class="sec-title">بنود المعيار</div>
    <div class="strip" id="strip">${stripHTML(nb)}</div>
  </article>
  <article class="paper sheet" id="itemSheet"></article>`;
}
function stripHTML(nb) {
  const cards = nb.items.map((it, i) => `
    <div class="it-card ${it.id === current.itemId ? 'active' : ''}" data-item="${esc(it.id)}" role="button" tabindex="0" ${preview ? '' : 'draggable="true"'} aria-label="البند ${ar(i + 1)}: ${esc(it.title)}">
      <span class="it-num">${ar(i + 1)}</span>
      <span class="it-title">${esc(it.title) || 'بند بدون عنوان'}</span>
      <span class="it-side"><span class="it-cnt" title="عدد الشواهد">${ar(it.evidence.length)}</span><span class="it-st ${it.status}" title="${STATUS[it.status]}"></span></span>
      <span class="it-tools edit-only">
        <button type="button" data-act="item-move" data-dir="-1" title="نقل للأمام" aria-label="نقل البند للأمام">${icon('prev')}</button>
        <button type="button" data-act="item-move" data-dir="1" title="نقل للخلف" aria-label="نقل البند للخلف">${icon('next')}</button>
        <button type="button" class="del" data-act="item-del" title="حذف البند" aria-label="حذف البند">${icon('trash')}</button>
      </span>
    </div>`).join('');
  return cards + (preview ? '' : `<button type="button" class="add-card" data-act="item-add">${icon('plus')} إضافة بند</button>`)
    + (!nb.items.length && preview ? '<p class="hint">لا توجد بنود في هذا الدفتر.</p>' : '');
}
function refreshStats() {
  const nb = getNb(openState.nbId); if (!nb) return;
  const st = nbStats(nb);
  const s = $('#nbStats'); if (s) s.textContent = headStatsHTML(nb);
  const b = $('#nbBar'); if (b) b.style.width = st.pct + '%';
  const p = $('#nbPct'); if (p) p.textContent = ar(st.pct) + '٪';
}
function refreshStrip() { const nb = getNb(openState.nbId); const s = $('#strip'); if (nb && s) { const sl = s.scrollLeft; s.innerHTML = stripHTML(nb); s.scrollLeft = sl; } }

function curItem() { const nb = getNb(openState.nbId); return nb && nb.items.find(i => i.id === current.itemId); }
function renderSheet() {
  const nb = getNb(openState.nbId); const sheet = $('#itemSheet'); if (!sheet) return;
  const it = curItem();
  if (!it) {
    sheet.innerHTML = `<div class="dropzone"><div class="dz-ic"></div><b>${nb.items.length ? 'اختاري بندًا لعرض تفاصيله' : 'لا توجد بنود بعد'}</b>${preview ? '' : '<small>اضغطي «إضافة بند» لإنشاء أول بند في هذا الدفتر.</small>'}</div>`;
    return;
  }
  const idx = nb.items.indexOf(it); const ro = preview ? 'readonly' : ''; const dis = preview ? 'disabled' : '';
  const ta = (f, label, ph = '') => `<label class="field full"><span>${label}</span><textarea data-f="${f}" maxlength="4000" ${ro} placeholder="${esc(ph)}">${esc(it[f])}</textarea></label>`;
  sheet.innerHTML = `
    <div class="sheet-head">
      <span>البند ${ar(idx + 1)} من ${ar(nb.items.length)}</span>
      <span class="pv-nav">
        <button type="button" class="round-btn" data-act="item-go" data-dir="-1" aria-label="البند السابق" ${idx <= 0 ? 'disabled' : ''}>${icon('prev')}</button>
        <button type="button" class="round-btn" data-act="item-go" data-dir="1" aria-label="البند التالي" ${idx >= nb.items.length - 1 ? 'disabled' : ''}>${icon('next')}</button>
      </span>
    </div>
    <input class="item-title" data-f="title" maxlength="200" value="${esc(it.title)}" placeholder="عنوان البند" ${ro} aria-label="عنوان البند">
    <label class="field full"><span>وصف البند</span><textarea data-f="desc" maxlength="4000" ${ro} placeholder="وصف مختصر للبند أو ملاحظاتك حوله (اختياري)…">${esc(it.desc)}</textarea></label>
    <div class="sec-title">حالة البند</div>
    <div class="chips" id="chips">${Object.entries(STATUS).map(([k, v]) => `<button type="button" class="chip ${k} ${it.status === k ? 'on' : ''}" data-act="status" data-st="${k}" ${dis} aria-pressed="${it.status === k}">${v}</button>`).join('')}</div>
    <div class="range-row"><span>نسبة الإنجاز</span><input type="range" min="0" max="100" step="5" data-f="progress" value="${it.status === 'done' ? 100 : it.progress}" style="--p:${it.status === 'done' ? 100 : it.progress}%" ${dis} aria-label="نسبة الإنجاز"><b id="progVal">${ar(it.status === 'done' ? 100 : it.progress)}٪</b></div>
    <details class="more" open>
      <summary>تفاصيل البند</summary>
      <div class="fields">
        <div class="field"><span>رقم البند</span><div class="ro">${ar(idx + 1)}</div></div>
        <div class="field"><span>عدد الشواهد</span><div class="ro" id="evCount">${ar(it.evidence.length)}</div></div>
        <label class="field"><span>تاريخ التنفيذ</span><input type="date" data-f="date" value="${esc(it.date)}" ${ro}></label>
        <label class="field"><span>مكان التنفيذ</span><input data-f="place" maxlength="200" value="${esc(it.place)}" ${ro} placeholder="مثال: الفصل ٣/أ"></label>
        <label class="field"><span>الفئة المستهدفة</span><input data-f="target" maxlength="200" value="${esc(it.target)}" ${ro} placeholder="مثال: طالبات الصف الرابع"></label>
        <label class="field"><span>عدد المستفيدين</span><input type="number" min="0" max="1000000" inputmode="numeric" data-f="beneficiaries" value="${esc(it.beneficiaries)}" ${ro}></label>
        ${ta('goal', 'الهدف')}
        ${ta('steps', 'خطوات التنفيذ', 'اكتبي كل خطوة في سطر مستقل…')}
        ${ta('results', 'النتائج')}
        ${ta('impact', 'الأثر المتحقق')}
        ${ta('recommendations', 'التوصيات')}
        ${ta('notes', 'ملاحظات المعلمة')}
      </div>
    </details>
    <div class="sec-title">الشواهد</div>
    ${uploadButtonsHTML('item')}
    ${preview ? '' : `<div class="dropzone" data-drop="item"><div class="dz-ic"></div><b>${it.evidence.length ? 'أضيفي مزيدًا من الشواهد' : 'لا توجد شواهد لهذا البند بعد'}</b><small>أضيفي صورًا أو ملفات PDF أو روابط من الأزرار بالأعلى، أو اسحبي الملفات وأفلتيها هنا.</small></div>`}
    <div class="ev-grid" id="evGrid">${evGridHTML(it.evidence)}</div>`;
  observeLazy(sheet);
}
async function turnTo(itemId, dir) {
  const sheet = $('#itemSheet');
  if (!sheet || itemId === current.itemId) return;
  if (!reduceMotion) { sheet.classList.add(dir > 0 ? 'turn-out-next' : 'turn-out-prev'); await wait(230); }
  current.itemId = itemId;
  renderSheet(); refreshStrip();
  sheet.classList.remove('turn-out-next', 'turn-out-prev');
  if (!reduceMotion) { const c = dir > 0 ? 'turn-in-next' : 'turn-in-prev'; sheet.classList.add(c); setTimeout(() => sheet.classList.remove(c), 360); }
  const card = $(`#strip .it-card[data-item="${CSS.escape(itemId)}"]`); card && card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
}
async function gotoNotebook(dir) {
  const vis = visibleBooks(); const idx = vis.findIndex(n => n.id === openState.nbId);
  const nb = vis[idx + dir]; if (!nb) return;
  const wrap = $('#pageView .pv-wrap');
  if (!reduceMotion && wrap) { wrap.classList.add(dir > 0 ? 'turn-out-next' : 'turn-out-prev'); await wait(230); }
  openState.nbId = nb.id;
  current.itemId = nb.items && nb.items[0] ? nb.items[0].id : null;
  current.cvEdit = nb.type === 'cv' && !S.cv.name;
  try { history.replaceState({ book: nb.id }, ''); } catch { /* تجاهل */ }
  renderPage(); $('#pageView').scrollTop = 0;
  const w2 = $('#pageView .pv-wrap');
  if (!reduceMotion && w2) { const c = dir > 0 ? 'turn-in-next' : 'turn-in-prev'; w2.classList.add(c); setTimeout(() => w2.classList.remove(c), 360); }
}

// تعديل حقول البند — يُحدَّث السجل نفسه ولا يُنشأ سجل مكرر
function onSheetInput(e) {
  const t = e.target; const f = t.dataset.f; if (!f || preview) return;
  const it = curItem(); if (!it || !ITEM_FIELDS.includes(f)) return;
  if (f === 'beneficiaries') { it[f] = t.value === '' ? '' : clampNum(parseInt(t.value, 10), 0, 1e6); }
  else if (f === 'progress') {
    it.progress = clampNum(parseInt(t.value, 10), 0, 100);
    if (it.status === 'done' && it.progress < 100) it.status = 'doing';
    if (it.status === 'todo' && it.progress > 0) it.status = 'doing';
    if (it.progress === 100) it.status = 'done';
    $('#progVal').textContent = ar(it.progress) + '٪'; t.style.setProperty('--p', it.progress + '%');
    $$('#chips .chip').forEach(c => { const on = c.dataset.st === it.status; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
    refreshStrip();
  }
  else if (f === 'date') { it.date = isISODate(t.value) ? t.value : ''; }
  else { it[f] = clampStr(t.value, f === 'title' ? 200 : 4000); }
  if (f === 'title') { const c = $(`#strip .it-card[data-item="${CSS.escape(it.id)}"] .it-title`); if (c) c.textContent = it.title || 'بند بدون عنوان'; }
  refreshStats(); scheduleSave();
}
function setStatus(st) {
  const it = curItem(); if (!it || !STATUS[st]) return;
  it.status = st;
  if (st === 'done') it.progress = 100;
  else if (st === 'todo') it.progress = 0;
  else if (it.progress === 0 || it.progress === 100) it.progress = 50;
  const r = $('#itemSheet input[type=range]'); if (r) { r.value = it.progress; r.style.setProperty('--p', it.progress + '%'); }
  $('#progVal').textContent = ar(it.progress) + '٪';
  $$('#chips .chip').forEach(c => { const on = c.dataset.st === st; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
  refreshStats(); refreshStrip(); save();
}
async function addItem() {
  const nb = getNb(openState.nbId);
  const name = await promptBox('إضافة بند جديد', 'عنوان البند', '', 200); if (!name) return;
  const it = newItem(name); nb.items.push(it); save();
  toast('تمت إضافة البند ✓', 'ok');
  refreshStats(); refreshStrip(); await turnTo(it.id, 1);
}
async function deleteItem(itemId) {
  const nb = getNb(openState.nbId); const i = nb.items.findIndex(x => x.id === itemId); if (i < 0) return;
  const it = nb.items[i];
  if (!await confirmBox(`هل تريدين حذف البند «${it.title}» وجميع شواهده (${ar(it.evidence.length)})؟ لا يمكن التراجع عن الحذف.`)) return;
  await Promise.all(it.evidence.flatMap(e => [DB.del(e.fileId), DB.del(e.thumbId)]));
  nb.items.splice(i, 1);
  if (current.itemId === itemId) current.itemId = (nb.items[i] || nb.items[i - 1] || {}).id || null;
  save(); toast('تم حذف البند', 'ok');
  refreshStats(); refreshStrip(); renderSheet();
}
function moveItem(itemId, dir) {
  const nb = getNb(openState.nbId); const i = nb.items.findIndex(x => x.id === itemId); const j = i + dir;
  if (i < 0 || j < 0 || j >= nb.items.length) return;
  [nb.items[i], nb.items[j]] = [nb.items[j], nb.items[i]];
  save(); refreshStrip(); renderSheet();
}
// السحب والإفلات لإعادة الترتيب
let dragId = null;
function bindStripDrag(pv) {
  pv.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.it-card'); if (!c || preview) return; dragId = c.dataset.item; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch { /* */ } });
  pv.addEventListener('dragend', () => { dragId = null; $$('.it-card', pv).forEach(c => c.classList.remove('dragging', 'drop-target')); });
  pv.addEventListener('dragover', e => {
    if (dragId) { const c = e.target.closest('.it-card'); if (c) { e.preventDefault(); $$('.it-card.drop-target', pv).forEach(x => x !== c && x.classList.remove('drop-target')); c.classList.add('drop-target'); } return; }
    const dz = e.target.closest('[data-drop]'); if (dz && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); dz.classList.add('over'); }
  });
  pv.addEventListener('dragleave', e => { const dz = e.target.closest('[data-drop]'); dz && dz.classList.remove('over'); });
  pv.addEventListener('drop', e => {
    if (dragId) {
      const c = e.target.closest('.it-card'); e.preventDefault(); if (!c) return;
      const nb = getNb(openState.nbId); const from = nb.items.findIndex(x => x.id === dragId); const to = nb.items.findIndex(x => x.id === c.dataset.item);
      if (from > -1 && to > -1 && from !== to) { const [m] = nb.items.splice(from, 1); nb.items.splice(to, 0, m); save(); refreshStrip(); renderSheet(); }
      dragId = null; return;
    }
    const dz = e.target.closest('[data-drop]'); if (!dz || preview) return;
    e.preventDefault(); dz.classList.remove('over');
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length) addFiles(dz.dataset.drop === 'cv' ? S.cv : curItem(), files, null);
  });
}

/* ================= 9) الشواهد ================= */
const KINDS = {
  image: { label: 'صورة', ic: 'image', accept: 'image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif' },
  images: { label: 'مجموعة صور', ic: 'images', accept: 'image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.heic,.heif', multiple: true, as: 'image' },
  pdf: { label: 'ملف PDF', ic: 'pdf', accept: '.pdf,application/pdf' },
  word: { label: 'ملف Word', ic: 'word', accept: '.doc,.docx,.rtf,.odt' },
  ppt: { label: 'PowerPoint', ic: 'ppt', accept: '.ppt,.pptx,.odp' },
  excel: { label: 'ملف Excel', ic: 'excel', accept: '.xls,.xlsx,.csv,.ods' },
  video: { label: 'فيديو', ic: 'video', accept: 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v' },
  audio: { label: 'تسجيل صوتي', ic: 'audio', accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.aac,.opus' },
  link: { label: 'رابط إلكتروني', ic: 'link' },
  drive: { label: 'رابط Google Drive', ic: 'drive' },
  platform: { label: 'رابط منصة تعليمية', ic: 'platform' },
  qr: { label: 'رمز QR', ic: 'qr' },
  note: { label: 'ملاحظة نصية', ic: 'note' },
  other: { label: 'ملف آخر', ic: 'file', accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.zip,.rar,.7z,image/*,video/*,audio/*' }
};
const CV_KINDS = ['pdf', 'images', 'image', 'link', 'drive', 'note', 'other'];
const EXT = {
  image: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif', 'bmp'], pdf: ['pdf'], word: ['doc', 'docx', 'rtf', 'odt'], ppt: ['ppt', 'pptx', 'odp'],
  excel: ['xls', 'xlsx', 'csv', 'ods'], video: ['mp4', 'webm', 'mov', 'm4v', 'ogv'], audio: ['mp3', 'm4a', 'wav', 'ogg', 'aac', 'opus', 'weba'], other: ['txt', 'zip', 'rar', '7z']
};
const LIMIT_MB = { image: 20, pdf: 25, word: 25, ppt: 40, excel: 25, video: 100, audio: 30, other: 30 };
const kindLabel = k => (KINDS[k] && KINDS[k].label) || 'ملف';
const extOf = n => { const m = /\.([a-z0-9]{1,8})$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
function detectKind(file) {
  const e = extOf(file.name), t = (file.type || '').toLowerCase();
  if (e === 'svg' || t.includes('svg') || t.includes('html') || /^(html?|js|mjs|exe|bat|cmd|sh|msi|apk|php)$/.test(e)) return null; // أنواع خطرة غير مسموحة
  if (t.startsWith('image/') || EXT.image.includes(e)) return 'image';
  if (t.startsWith('audio/')) return 'audio';
  for (const k of ['pdf', 'word', 'ppt', 'excel', 'video', 'audio', 'other']) if (EXT[k].includes(e)) return k;
  if (t.startsWith('video/')) return 'video';
  return null;
}
function uploadButtonsHTML(scope) {
  if (preview) return '';
  const kinds = scope === 'cv' ? CV_KINDS : Object.keys(KINDS);
  return `<div class="up-grid">${kinds.map(k => `<button type="button" class="up-btn" data-act="ev-add" data-kind="${k}" data-scope="${scope}"><span class="k-ic k-${KINDS[k].as || (k === 'other' ? 'other' : k)}">${icon(KINDS[k].ic)}</span>${KINDS[k].label}</button>`).join('')}</div>`;
}
function evThumbHTML(ev) {
  if (ev.kind === 'image' && (ev.thumbId || ev.fileId)) return `<img data-lazy="${esc(ev.thumbId || ev.fileId)}" alt="${esc(ev.name)}">`;
  if (['link', 'drive', 'platform', 'qr'].includes(ev.kind) && ev.url) return `<canvas data-qr="${esc(ev.url)}" aria-label="رمز QR"></canvas>`;
  if (ev.kind === 'note') return `<span class="note-snip">${esc(ev.text.slice(0, 180))}</span>`;
  return `<span class="big-ic k-${ev.kind}">${icon(KINDS[ev.kind] ? KINDS[ev.kind].ic : 'file')}</span>`;
}
function evGridHTML(list) {
  if (!list.length) return preview ? '<p class="empty-ev">لا توجد شواهد.</p>' : '';
  return list.map(ev => `
    <div class="ev-card" data-ev="${esc(ev.id)}">
      <button type="button" class="ev-thumb" data-act="ev-preview" aria-label="معاينة ${esc(ev.name)}">${evThumbHTML(ev)}<span class="ev-badge k-${ev.kind}">${icon(KINDS[ev.kind] ? KINDS[ev.kind].ic : 'file')} ${kindLabel(ev.kind)}</span></button>
      <div class="ev-body">
        <p class="ev-name">${esc(ev.name)}</p>
        ${ev.desc ? `<p class="ev-desc">${esc(ev.desc)}</p>` : ''}
        <div class="ev-meta">${fmtDate(ev.date)}${ev.size ? ' · ' + fmtSize(ev.size) : ''}</div>
      </div>
      <div class="ev-actions">
        <button type="button" data-act="ev-preview" title="معاينة" aria-label="معاينة">${icon('eye')}</button>
        <button type="button" data-act="ev-open" title="فتح" aria-label="فتح">${icon('open')}</button>
        <button type="button" data-act="ev-download" title="تنزيل" aria-label="تنزيل">${icon('download')}</button>
        <button type="button" data-act="ev-edit" class="edit-only" title="تعديل" aria-label="تعديل">${icon('edit')}</button>
        <button type="button" data-act="ev-print" title="طباعة" aria-label="طباعة">${icon('print')}</button>
        <button type="button" data-act="ev-qr" title="إنشاء رمز QR" aria-label="إنشاء رمز QR">${icon('qr')}</button>
        <button type="button" data-act="ev-del" class="del edit-only" title="حذف" aria-label="حذف">${icon('trash')}</button>
      </div>
    </div>`).join('');
}
// التحميل الكسول للصور المصغرة — لا تُحمَّل كل المرفقات دفعة واحدة
let lazyObs = null;
function observeLazy(root) {
  $$('canvas[data-qr]', root).forEach(c => { if (!c.dataset.done) { QR.draw(c, c.dataset.qr, 4); c.dataset.done = '1'; } });
  const imgs = $$('img[data-lazy]', root); if (!imgs.length) return;
  const loadOne = async img => { const u = await fileURL(img.dataset.lazy); if (u) { img.onload = () => img.classList.add('loaded'); img.src = u; } img.removeAttribute('data-lazy'); };
  if (!('IntersectionObserver' in window)) { imgs.forEach(loadOne); return; }
  if (!lazyObs) lazyObs = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { lazyObs.unobserve(en.target); loadOne(en.target); } }), { root: null, rootMargin: '200px' });
  imgs.forEach(i => lazyObs.observe(i));
}
function evTarget(scope) { return scope === 'cv' ? S.cv : curItem(); }
function findEv(evId) {
  let e = S.cv.evidence.find(x => x.id === evId); if (e) return { ev: e, owner: S.cv };
  for (const nb of S.notebooks) for (const it of nb.items) { e = it.evidence.find(x => x.id === evId); if (e) return { ev: e, owner: it }; }
  return null;
}
function refreshEvidence() {
  const nb = getNb(openState.nbId);
  if (nb.type === 'cv') { const g = $('#cvEvGrid'); if (g) { g.innerHTML = evGridHTML(S.cv.evidence); observeLazy(g); } refreshStats(); return; }
  const it = curItem(); const g = $('#evGrid'); if (!g || !it) return;
  g.innerHTML = evGridHTML(it.evidence); observeLazy(g);
  const c = $('#evCount'); if (c) c.textContent = ar(it.evidence.length);
  const dz = $('#itemSheet .dropzone b'); if (dz) dz.textContent = it.evidence.length ? 'أضيفي مزيدًا من الشواهد' : 'لا توجد شواهد لهذا البند بعد';
  refreshStats(); refreshStrip();
}

async function addFiles(target, files, wanted) {
  if (!target) return;
  const list = Array.from(files || []); if (!list.length) return;
  if (list.length > 30) return toast('يمكن رفع ٣٠ ملفًا كحد أقصى في المرة الواحدة.', 'err');
  busy(true, `جارٍ معالجة ${ar(list.length)} ملف…`);
  let ok = 0;
  for (const f of list) {
    const kind = detectKind(f);
    const wantKind = wanted ? (KINDS[wanted].as || wanted) : null;
    if (!kind) { toast(`الملف «${f.name}» من نوع غير مسموح به.`, 'err'); continue; }
    if (wantKind && wanted !== 'other' && kind !== wantKind) { toast(`الملف «${f.name}» ليس من نوع «${KINDS[wanted].label}». اختاري الزر المناسب لنوع الملف.`, 'err'); continue; }
    if (f.size > LIMIT_MB[kind] * MB) { toast(`حجم الملف «${f.name}» (${fmtSize(f.size)}) يتجاوز الحد المسموح (${ar(LIMIT_MB[kind])} م.ب).`, 'err'); continue; }
    if (f.size === 0) { toast(`الملف «${f.name}» فارغ.`, 'err'); continue; }
    try {
      let blob = f, thumbId = null, ext = extOf(f.name);
      if (kind === 'image') {
        try {
          const keepGif = f.type === 'image/gif' && f.size < 4 * MB;
          if (!keepGif) { blob = await compressImage(f, 1600, 0.82); ext = 'jpg'; }
          const t = await compressImage(f, 360, 0.72);
          thumbId = uid(); await DB.put(thumbId, { blob: t, name: 'thumb', type: t.type, size: t.size });
        } catch { blob = f; ext = extOf(f.name); thumbId = null; }
      }
      const fileId = uid();
      await DB.put(fileId, { blob, name: f.name, type: blob.type || f.type || 'application/octet-stream', size: blob.size });
      target.evidence.push({ id: uid(), kind, name: clampStr(f.name.replace(/\.[^.]+$/, ''), 200) || 'شاهد', desc: '', date: todayISO(), fileId, thumbId, mime: blob.type || f.type || '', size: blob.size, ext, url: '', text: '' });
      ok++;
    } catch (e) {
      console.error(e);
      toast(`تعذّر حفظ «${f.name}». قد تكون مساحة التخزين ممتلئة أو أن الملف تالف.`, 'err');
    }
  }
  busy(false);
  if (ok) { save(); toast(`تمت إضافة ${ar(ok)} ${ok === 1 ? 'شاهد' : 'شواهد'} بنجاح ✓`, 'ok'); refreshEvidence(); }
}

async function addEvidence(kind, scope) {
  const target = evTarget(scope); if (!target) return toast('اختاري بندًا أولًا.', 'err');
  const k = KINDS[kind]; if (!k) return;
  if (kind === 'audio') return audioDialog(target);
  if (['link', 'drive', 'platform', 'qr', 'note'].includes(kind)) return linkOrNoteDialog(target, kind);
  const files = await pickFiles(k.accept, !!k.multiple);
  if (files.length) addFiles(target, files, kind);
}
function linkOrNoteDialog(target, kind, existing = null) {
  const isNote = kind === 'note';
  const ev = existing || {};
  const hint = kind === 'drive' ? 'الصقي رابط المجلد أو الملف من Google Drive (تأكدي من صلاحية المشاركة).'
    : kind === 'platform' ? 'مثال: رابط درس أو واجب على منصة مدرستي أو أي منصة تعليمية.'
      : kind === 'qr' ? 'أدخلي الرابط الذي تريدين تحويله إلى رمز QR وحفظه كشاهد.' : '';
  const body = `<div class="form-grid">
    <label class="field"><span>اسم الشاهد</span><input class="inp" id="eName" maxlength="200" value="${esc(ev.name || '')}" placeholder="${isNote ? 'مثال: ملاحظة حول تنفيذ النشاط' : 'مثال: رابط الدرس'}"></label>
    ${isNote ? `<label class="field"><span>نص الملاحظة</span><textarea class="inp" id="eText" maxlength="6000" rows="6">${esc(ev.text || '')}</textarea></label>`
      : `<label class="field"><span>الرابط</span><input class="inp" id="eUrl" dir="ltr" inputmode="url" maxlength="2000" value="${esc(ev.url || '')}" placeholder="https://"></label>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}`}
    <label class="field"><span>وصف مختصر (اختياري)</span><input class="inp" id="eDesc" maxlength="1000" value="${esc(ev.desc || '')}"></label>
    <div class="form-err" id="eErr"></div></div>`;
  let data = null;
  return modal({
    title: (existing ? 'تعديل ' : 'إضافة ') + kindLabel(kind), body,
    actions: [{
      label: 'حفظ', cls: 'primary', value: true, validate: w => {
        const name = $('#eName', w).value.trim(); const err = $('#eErr', w);
        if (!name) { err.textContent = 'اكتبي اسم الشاهد.'; return false; }
        if (isNote) { const t = $('#eText', w).value.trim(); if (!t) { err.textContent = 'اكتبي نص الملاحظة.'; return false; } data = { name, text: t, desc: $('#eDesc', w).value.trim() }; return true; }
        const url = safeUrl($('#eUrl', w).value);
        if (!url) { err.textContent = 'الرابط غير صحيح. يجب أن يبدأ بـ https:// أو http://'; return false; }
        if (kind === 'drive' && !/^https?:\/\/(drive|docs)\.google\.com\//i.test(url)) { err.textContent = 'هذا ليس رابط Google Drive صحيحًا (يجب أن يبدأ بـ drive.google.com أو docs.google.com).'; return false; }
        data = { name, url, desc: $('#eDesc', w).value.trim() }; return true;
      }
    }, { label: 'إلغاء', cls: 'ghost', value: false }]
  }).then(v => {
    if (!v || !data) return;
    if (existing) Object.assign(existing, { name: clampStr(data.name, 200), desc: clampStr(data.desc, 1000), url: data.url || existing.url, text: data.text != null ? clampStr(data.text, 6000) : existing.text });
    else target.evidence.push({ id: uid(), kind, name: clampStr(data.name, 200), desc: clampStr(data.desc, 1000), date: todayISO(), fileId: null, thumbId: null, mime: '', size: 0, ext: '', url: data.url || '', text: clampStr(data.text || '', 6000) });
    save(); toast(existing ? 'تم تحديث الشاهد ✓' : 'تمت إضافة الشاهد ✓', 'ok'); refreshEvidence();
  });
}
function audioDialog(target) {
  const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  let rec = null, chunks = [], stream = null, timer = null;
  return modal({
    title: 'تسجيل صوتي',
    body: `<div class="rec-box">
      <p>يمكنك رفع ملف صوتي أو التسجيل مباشرة من الميكروفون.</p>
      <div class="cv-actions">
        <button type="button" class="btn" id="aUp">${icon('upload')} رفع ملف صوتي</button>
        ${canRec ? `<button type="button" class="btn primary" id="aRec">${icon('mic')} بدء التسجيل</button>` : ''}
      </div>
      <p id="aState" class="hint"></p></div>`,
    onOpen: (w, close) => {
      $('#aUp', w).onclick = async () => { const f = await pickFiles(KINDS.audio.accept, false); if (f.length) { close(true); addFiles(target, f, 'audio'); } };
      const btn = $('#aRec', w); if (!btn) return;
      btn.onclick = async () => {
        if (rec && rec.state === 'recording') { rec.stop(); return; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          rec = new MediaRecorder(stream); chunks = [];
          rec.ondataavailable = e => e.data.size && chunks.push(e.data);
          rec.onstop = () => {
            clearInterval(timer); stream.getTracks().forEach(t => t.stop());
            const type = rec.mimeType || 'audio/webm';
            const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'weba';
            const file = new File(chunks, `تسجيل-${todayISO()}.${ext}`, { type });
            close(true); addFiles(target, [file], 'audio');
          };
          rec.start(); let s = 0;
          btn.innerHTML = `<span class="rec-dot"></span> إيقاف وحفظ التسجيل`;
          timer = setInterval(() => { s++; $('#aState', w).textContent = `جارٍ التسجيل… ${ar(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`; if (s >= 600) rec.stop(); }, 1000);
        } catch { $('#aState', w).textContent = 'تعذّر الوصول إلى الميكروفون. تأكدي من منح الإذن للمتصفح.'; }
      };
    }
  }).then(() => { clearInterval(timer); if (rec && rec.state === 'recording') { rec.onstop = null; rec.stop(); } if (stream) stream.getTracks().forEach(t => t.stop()); });
}
async function editEvidence(ev) {
  if (['link', 'drive', 'platform', 'qr', 'note'].includes(ev.kind)) return linkOrNoteDialog(null, ev.kind, ev);
  let data = null;
  await modal({
    title: 'تعديل الشاهد',
    body: `<div class="form-grid">
      <label class="field"><span>اسم الشاهد</span><input class="inp" id="eName" maxlength="200" value="${esc(ev.name)}"></label>
      <label class="field"><span>وصف مختصر</span><textarea class="inp" id="eDesc" maxlength="1000" rows="3">${esc(ev.desc)}</textarea></label>
      <label class="field"><span>تاريخ الإضافة</span><input class="inp" type="date" id="eDate" value="${esc(ev.date)}"></label>
      <label class="field"><span>رابط خارجي للشاهد (اختياري — مثل رابط Drive، يُستخدم في رمز QR)</span><input class="inp" id="eUrl" dir="ltr" maxlength="2000" value="${esc(ev.url)}" placeholder="https://"></label>
      <div class="form-err" id="eErr"></div></div>`,
    actions: [{
      label: 'حفظ التعديل', cls: 'primary', value: true, validate: w => {
        const name = $('#eName', w).value.trim(); const rawUrl = $('#eUrl', w).value.trim(); const url = rawUrl ? safeUrl(rawUrl) : '';
        if (!name) { $('#eErr', w).textContent = 'اكتبي اسم الشاهد.'; return false; }
        if (rawUrl && !url) { $('#eErr', w).textContent = 'الرابط غير صحيح.'; return false; }
        const d = $('#eDate', w).value; data = { name, desc: $('#eDesc', w).value.trim(), date: isISODate(d) ? d : ev.date, url }; return true;
      }
    }, { label: 'إلغاء', cls: 'ghost', value: false }]
  });
  if (!data) return;
  ev.name = clampStr(data.name, 200); ev.desc = clampStr(data.desc, 1000); ev.date = data.date; ev.url = data.url;
  save(); toast('تم تحديث الشاهد ✓', 'ok'); refreshEvidence();
}
async function deleteEvidence(evId) {
  const f = findEv(evId); if (!f) return;
  if (!await confirmBox(`هل تريدين حذف الشاهد «${f.ev.name}»؟`)) return;
  await DB.del(f.ev.fileId); await DB.del(f.ev.thumbId);
  f.owner.evidence = f.owner.evidence.filter(x => x.id !== evId);
  save(); toast('تم حذف الشاهد', 'ok'); refreshEvidence();
}
async function previewEvidence(ev) {
  let media = '';
  if (ev.fileId) {
    const u = await fileURL(ev.fileId);
    if (!u) return toast('تعذّر العثور على الملف. ربما حُذف من المتصفح؛ استوردي نسخة احتياطية تحتوي عليه.', 'err');
    if (ev.kind === 'image') media = `<div class="pv-media"><img src="${u}" alt="${esc(ev.name)}"></div>`;
    else if (ev.kind === 'video') media = `<div class="pv-media"><video src="${u}" controls playsinline></video></div>`;
    else if (ev.kind === 'audio') media = `<div class="pv-media"><audio src="${u}" controls></audio></div>`;
    else if (ev.kind === 'pdf') media = `<div class="pv-media"><iframe src="${u}" title="${esc(ev.name)}"></iframe></div><p class="hint">إن لم تظهر المعاينة على الجوال اضغطي «فتح».</p>`;
    else media = `<div class="pv-media" style="padding:30px"><span class="big-ic k-${ev.kind}">${icon(KINDS[ev.kind] ? KINDS[ev.kind].ic : 'file')}</span><p>لا يمكن معاينة ملفات ${esc(kindLabel(ev.kind))} داخل المتصفح. استخدمي «فتح» أو «تنزيل».</p></div>`;
  } else if (ev.kind === 'note') {
    media = `<div class="pv-media" style="padding:16px;display:block;white-space:pre-wrap;text-align:right">${esc(ev.text)}</div>`;
  } else if (ev.url) {
    media = `<div class="qr-box"><canvas data-qr="${esc(ev.url)}"></canvas><p class="qr-txt" dir="ltr">${esc(ev.url)}</p></div>`;
  }
  modal({
    title: ev.name, size: 'wide',
    body: `${media}${ev.desc ? `<p>${esc(ev.desc)}</p>` : ''}<p class="hint">${esc(kindLabel(ev.kind))} · ${fmtDate(ev.date)}${ev.size ? ' · ' + fmtSize(ev.size) : ''}</p>`,
    actions: [{ label: 'إغلاق', cls: 'ghost', value: null }],
    onOpen: w => { $$('canvas[data-qr]', w).forEach(c => QR.draw(c, c.dataset.qr, 6)); const f = $('.modal-foot', w); const o = document.createElement('button'); o.type = 'button'; o.className = 'btn primary'; o.innerHTML = `${icon('open')} فتح`; o.onclick = () => openEvidence(ev); f.prepend(o); }
  });
}
function openEvidence(ev) {
  if (ev.fileId) {
    const w = window.open('', '_blank'); // يُفتح فورًا لتجنب حظر النوافذ المنبثقة
    fileURL(ev.fileId).then(u => {
      if (!u) { w && w.close(); return toast('تعذّر فتح الملف.', 'err'); }
      if (w) { w.opener = null; w.location.href = u; } else { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click(); }
    });
  } else if (ev.url) { window.open(ev.url, '_blank', 'noopener,noreferrer'); }
  else if (ev.kind === 'note') previewEvidence(ev);
}
async function downloadEvidence(ev) {
  if (ev.fileId) {
    const rec = await DB.get(ev.fileId).catch(() => null);
    if (!rec) return toast('تعذّر العثور على الملف.', 'err');
    return download(rec.blob, `${ev.name}${ev.ext ? '.' + ev.ext : ''}`);
  }
  if (ev.kind === 'note') return download(new Blob([`${ev.name}\n\n${ev.text}`], { type: 'text/plain;charset=utf-8' }), `${ev.name}.txt`);
  if (ev.url) {
    const c = document.createElement('canvas'); QR.draw(c, ev.url, 10);
    c.toBlob(b => b && download(b, `${ev.name}-QR.png`));
    download(new Blob([`[InternetShortcut]\r\nURL=${ev.url}\r\n`], { type: 'text/plain' }), `${ev.name}.url`);
  }
}
function evQrContent(ev) {
  if (ev.url) return ev.url;
  return [ev.name, kindLabel(ev.kind), ev.desc, S.profile.teacher, S.profile.school, fmtDate(ev.date)].filter(Boolean).join('\n').slice(0, 600);
}
function qrEvidence(ev) {
  const content = evQrContent(ev);
  modal({
    title: 'رمز QR للشاهد',
    body: `<div class="qr-box"><canvas id="qrBig"></canvas><p class="qr-txt">${esc(ev.url ? ev.url : 'يحتوي الرمز على بيانات الشاهد النصية.')}</p>
      ${ev.url ? '' : '<p class="hint">لأن الملف محفوظ على جهازك فقط، أضيفي له رابطًا خارجيًا (مثل Drive) من «تعديل» ليفتح الرمز الملف مباشرة.</p>'}</div>`,
    actions: [{ label: 'تنزيل الرمز PNG', cls: 'primary', value: 'dl' }, { label: 'إغلاق', cls: 'ghost', value: null }],
    onOpen: w => { try { QR.draw($('#qrBig', w), content, 8); } catch { $('.qr-txt', w).textContent = 'النص طويل جدًا لإنشاء رمز QR.'; } }
  }).then(v => { if (v === 'dl') { const c = document.createElement('canvas'); QR.draw(c, content, 12); c.toBlob(b => b && download(b, `${ev.name}-QR.png`)); } });
}
async function printEvidence(ev) {
  if (ev.kind === 'pdf' && ev.fileId) { toast('سيُفتح الملف في نافذة جديدة؛ اطبعيه من هناك.', ''); return openEvidence(ev); }
  let inner = '';
  if (ev.kind === 'image' && ev.fileId) inner = `<div class="p-ev"><img src="${await fileURL(ev.fileId)}" alt=""></div>`;
  else if (ev.kind === 'note') inner = `<div style="white-space:pre-wrap;font-size:15px;line-height:1.9">${esc(ev.text)}</div>`;
  else { const c = document.createElement('canvas'); QR.draw(c, evQrContent(ev), 8); inner = `<div class="p-ev"><img src="${c.toDataURL()}" alt="" style="width:60mm"><p dir="ltr">${esc(ev.url || '')}</p></div>`; }
  const html = `<div class="rdoc">${reportHeadHTML('شاهد: ' + ev.name)}
    <div class="r-meta"><div><b>نوع الشاهد:</b> ${esc(kindLabel(ev.kind))}</div><div><b>تاريخ الإضافة:</b> ${fmtDate(ev.date)}</div>${ev.desc ? `<div><b>الوصف:</b> ${esc(ev.desc)}</div>` : ''}</div>
    ${inner}</div>`;
  printDoc(html);
}

/* ================= 10) السيرة الذاتية ================= */
function cvHTML(nb) {
  const c = S.cv; const editing = current.cvEdit && !preview; const ro = editing ? '' : 'readonly';
  return `<article class="paper cv ${editing ? 'editing' : 'viewing'}" id="cvPaper">
    <div class="cv-top">
      <button type="button" class="cv-photo" data-act="cv-photo" ${preview ? 'disabled' : ''} aria-label="إضافة صورة شخصية">
        ${c.photo ? `<img src="${c.photo}" alt="الصورة الشخصية">` : `<span class="ph">${icon('camera')}<span>أضيفي صورتك</span></span>`}
      </button>
      <input class="cv-name" data-c="name" maxlength="120" value="${esc(c.name)}" placeholder="اسم المعلمة" ${ro} aria-label="اسم المعلمة">
      <input class="cv-job" data-c="jobTitle" maxlength="120" value="${esc(c.jobTitle)}" placeholder="المسمى الوظيفي (مثال: معلمة لغتي)" ${ro} aria-label="المسمى الوظيفي">
      <p class="pv-stats" id="nbStats">${headStatsHTML(nb)}</p>
      <div class="cv-actions edit-only">
        ${editing
    ? `<button type="button" class="btn primary" data-act="cv-save">${icon('save')} حفظ</button>`
    : `<button type="button" class="btn primary" data-act="cv-edit">${icon('edit')} تعديل البيانات</button>`}
        <button type="button" class="btn" data-act="cv-photo">${icon('camera')} إضافة صورة</button>
        <button type="button" class="btn" data-act="ev-add" data-kind="pdf" data-scope="cv">${icon('pdf')} رفع السيرة الذاتية PDF</button>
        ${c.photo ? `<button type="button" class="btn ghost" data-act="cv-photo-del">${icon('trash')} إزالة الصورة</button>` : ''}
      </div>
    </div>
    <div class="lines">
      ${CV_LINES.map(([k, l, t]) => `<div class="line-row"><label for="cv_${k}">${l}</label><input id="cv_${k}" type="${t}" data-c="${k}" maxlength="${k === 'email' ? 120 : 160}" value="${esc(c[k])}" ${ro} ${t !== 'text' ? 'dir="ltr" style="text-align:right"' : ''}><span class="err-msg" id="err_${k}"></span></div>`).join('')}
    </div>
    <div class="fields" style="grid-template-columns:1fr">
      ${CV_AREAS.map(([k, l, ph]) => `<label class="field"><span>${l}</span><textarea data-c="${k}" maxlength="4000" rows="${k === 'bio' ? 4 : 3}" placeholder="${esc(editing ? ph : '')}" ${ro}>${esc(c[k])}</textarea></label>`).join('')}
    </div>
    <div class="sec-title">المرفقات</div>
    ${uploadButtonsHTML('cv')}
    ${preview ? '' : `<div class="dropzone" data-drop="cv"><div class="dz-ic"></div><b>أرفقي سيرتك الذاتية بصيغة PDF أو صور شهاداتك</b><small>أو اسحبي الملفات وأفلتيها هنا.</small></div>`}
    <div class="ev-grid" id="cvEvGrid">${evGridHTML(c.evidence)}</div>
    <div class="cv-actions edit-only" style="margin-top:18px">
      ${editing ? `<button type="button" class="btn primary" data-act="cv-save">${icon('save')} حفظ</button>` : `<button type="button" class="btn" data-act="cv-edit">${icon('edit')} تعديل البيانات</button>`}
      <button type="button" class="btn ghost" data-act="close">${icon('back')} العودة إلى المكتبة</button>
    </div>
  </article>`;
}
function bindCV() { /* الأحداث مُفوَّضة على مستوى pageView */ }
function onCvInput(e) {
  const t = e.target; const k = t.dataset.c; if (!k || !CV_KEYS.includes(k) || preview || !current.cvEdit) return;
  S.cv[k] = clampStr(t.value, CV_AREAS.some(a => a[0] === k) ? 4000 : 200);
  const er = $('#err_' + k); if (er) er.textContent = '';
  refreshStats(); scheduleSave();
}
function validateCV() {
  const c = S.cv; let ok = true;
  const setErr = (k, m) => { const el = $('#err_' + k); if (el) el.textContent = m; if (m) ok = false; };
  setErr('email', c.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(c.email) ? 'البريد الإلكتروني غير صحيح.' : '');
  setErr('phone', c.phone && !/^\+?[0-9\s-]{7,16}$/.test(c.phone) ? 'رقم التواصل غير صحيح (أرقام فقط).' : '');
  setErr('idNo', c.idNo && !/^[0-9]{10}$/.test(c.idNo) ? 'رقم الهوية يجب أن يكون ١٠ أرقام.' : '');
  setErr('gradYear', c.gradYear && !/^[0-9٠-٩]{4}/.test(c.gradYear) ? 'اكتبي سنة التخرج بأربعة أرقام.' : '');
  return ok;
}
async function cvPhoto() {
  const [f] = await pickFiles('image/png,image/jpeg,image/webp,image/heic,.heic', false); if (!f) return;
  if (detectKind(f) !== 'image') return toast('اختاري صورة بصيغة JPG أو PNG أو WEBP.', 'err');
  if (f.size > 20 * MB) return toast('حجم الصورة كبير جدًا (الحد ٢٠ م.ب).', 'err');
  try { const b = await compressImage(f, 420, 0.85); S.cv.photo = await blobToDataURL(b); if (save()) toast('تم حفظ الصورة الشخصية ✓', 'ok'); renderPage(); }
  catch { toast('تعذّرت قراءة الصورة. جرّبي صورة أخرى.', 'err'); }
}

/* ================= 11) الإعدادات وإدارة الدفاتر ================= */
let drawerTab = 'general';
function openDrawer(tab) { drawerTab = tab || drawerTab; $('#drawer').hidden = false; $('#drawerBack').hidden = false; renderDrawer(); }
function closeDrawer() { $('#drawer').hidden = true; $('#drawerBack').hidden = true; renderShelves(); renderHeader(); }
function renderDrawer() {
  const d = $('#drawer'); const p = S.profile;
  const tabs = [['general', 'البيانات العامة'], ['books', 'إدارة الدفاتر'], ['backup', 'النسخ الاحتياطي']];
  let body = '';
  if (drawerTab === 'general') {
    body = `<div class="set-sec"><h4>شعار المدرسة</h4>
      <div class="logo-edit"><img src="${p.logo || 'assets/logo-default.svg'}" alt="الشعار الحالي">
        <div class="cv-actions" style="justify-content:flex-start;margin:0"><button type="button" class="btn primary" data-act="logo">${icon('upload')} تغيير الشعار</button>${p.logo ? `<button type="button" class="btn ghost" data-act="logo-del">${icon('trash')} إزالة</button>` : ''}</div></div>
      <p class="hint">PNG أو JPG أو WEBP، وسيتم تصغيره تلقائيًا.</p></div>
    <div class="set-sec form-grid">
      <label class="field"><span>اسم المدرسة</span><input class="inp" data-p="school" maxlength="120" value="${esc(p.school)}"></label>
      <label class="field"><span>اسم المعلمة</span><input class="inp" data-p="teacher" maxlength="120" value="${esc(p.teacher)}"></label>
      <label class="field"><span>العام الدراسي</span><input class="inp" data-p="year" maxlength="40" value="${esc(p.year)}"></label>
      <label class="field"><span>اسم مديرة المدرسة (يظهر في توقيع التقارير)</span><input class="inp" data-p="principal" maxlength="120" value="${esc(p.principal)}"></label>
      <button type="button" class="btn primary" data-act="save">${icon('save')} حفظ</button>
    </div>`;
  } else if (drawerTab === 'books') {
    body = `<p class="hint">غيّري الاسم مباشرة، واضغطي المربع الملوّن لتغيير اللون والأيقونة. استخدمي الأسهم للترتيب.</p>
      <ul class="nb-list">${S.notebooks.map((n, i) => `
        <li class="nb-row ${n.hidden ? 'is-hidden' : ''}" data-nbrow="${esc(n.id)}">
          <button type="button" class="nb-sw" style="background:${n.color}" data-act="nb-style" title="اللون والأيقونة" aria-label="تغيير لون وأيقونة ${esc(n.title)}">${icon(n.icon)}</button>
          <input data-nbt="${esc(n.id)}" maxlength="120" value="${esc(n.title)}" aria-label="اسم الدفتر">
          <span class="acts">
            <button type="button" data-act="nb-up" ${i === 0 ? 'disabled' : ''} title="أعلى" aria-label="نقل لأعلى">${icon('up')}</button>
            <button type="button" data-act="nb-down" ${i === S.notebooks.length - 1 ? 'disabled' : ''} title="أسفل" aria-label="نقل لأسفل">${icon('down')}</button>
            <button type="button" data-act="nb-hide" title="${n.hidden ? 'إظهار' : 'إخفاء'}" aria-label="${n.hidden ? 'إظهار' : 'إخفاء'}">${icon(n.hidden ? 'eyeoff' : 'eye')}</button>
            ${n.type === 'cv' ? '' : `<button type="button" class="del" data-act="nb-del" title="حذف" aria-label="حذف الدفتر">${icon('trash')}</button>`}
          </span>
        </li>`).join('')}</ul>
      <div class="cv-actions" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="add-book">${icon('plus')} إضافة دفتر جديد</button></div>`;
  } else {
    body = `<div class="set-sec"><h4>تصدير نسخة احتياطية (JSON)</h4>
      <p class="hint">تُنزَّل نسخة كاملة من بياناتك يمكنك استيرادها لاحقًا على هذا الجهاز أو جهاز آخر.</p>
      <label class="check"><input type="checkbox" id="bkFiles" checked> تضمين ملفات الشواهد والصور (قد يكبر حجم الملف)</label>
      <div class="cv-actions" style="justify-content:flex-start"><button type="button" class="btn primary" data-act="export-go">${icon('download')} تصدير الآن</button></div></div>
      <div class="set-sec"><h4>استيراد نسخة احتياطية</h4>
      <p class="hint">سيتم استبدال البيانات الحالية بالكامل بالنسخة المستوردة.</p>
      <div class="cv-actions" style="justify-content:flex-start"><button type="button" class="btn" data-act="import">${icon('upload')} اختيار ملف JSON</button></div></div>
      <div class="set-sec"><h4>الملف النموذجي</h4>
      <p class="hint">اعرضي ملفًا مُعبّأً ببيانات وشواهد توضيحية لتري شكل المنصة كاملة، أو ابدئي ملفًا فارغًا خاصًا بك.</p>
      <div class="cv-actions" style="justify-content:flex-start"><button type="button" class="btn" data-act="sample-load">${icon('book')} عرض الملف النموذجي</button><button type="button" class="btn" data-act="sample-clear">${icon('plus')} بدء ملف فارغ</button></div></div>
      <div class="set-sec"><h4>مسح جميع البيانات</h4>
      <p class="hint">يحذف كل البيانات والملفات من هذا المتصفح ويعيد المنصة لحالتها الأولى. صدّري نسخة احتياطية أولًا.</p>
      <div class="cv-actions" style="justify-content:flex-start"><button type="button" class="btn danger" data-act="reset">${icon('trash')} مسح جميع البيانات</button></div></div>
      <p class="hint">آخر حفظ: ${S.updatedAt ? new Date(S.updatedAt).toLocaleString('ar-EG') : '—'}</p>`;
  }
  d.innerHTML = `<div class="drawer-head"><h3>${icon('settings')} الإعدادات</h3><button type="button" class="icon-btn" data-act="drawer-close" aria-label="إغلاق">${icon('close')}</button></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" class="${drawerTab === k ? 'on' : ''}" data-tab="${k}" aria-selected="${drawerTab === k}">${l}</button>`).join('')}</div>
    <div class="drawer-body">${body}</div>`;
}
async function bookStyleDialog(nb, isNew = false) {
  let color = nb.color, ic = nb.icon, title = nb.title;
  const body = `<div class="form-grid">
    ${isNew ? `<label class="field"><span>اسم الدفتر</span><input class="inp" id="bTitle" maxlength="120" value="${esc(title)}" placeholder="مثال: البحوث الإجرائية"></label>` : ''}
    <div class="field"><span>اللون</span><div class="swatches" id="bSw">${PALETTE.map(c => `<button type="button" data-c="${c}" style="background:${c}" class="${c === color ? 'on' : ''}" aria-label="لون ${c}"></button>`).join('')}<input type="color" id="bColor" value="${color}" aria-label="لون مخصص" style="width:40px;height:32px;border:0;background:none"></div></div>
    <div class="field"><span>الأيقونة</span><div class="icon-pick" id="bIc">${BOOK_ICONS.map(k => `<button type="button" data-i="${k}" class="${k === ic ? 'on' : ''}" aria-label="أيقونة">${icon(k)}</button>`).join('')}</div></div>
    <div class="form-err" id="bErr"></div></div>`;
  const ok = await modal({
    title: isNew ? 'إضافة دفتر جديد' : 'لون وأيقونة الدفتر', body,
    actions: [{ label: isNew ? 'إضافة' : 'حفظ', cls: 'primary', value: true, validate: w => { if (isNew) { title = $('#bTitle', w).value.trim(); if (!title) { $('#bErr', w).textContent = 'اكتبي اسم الدفتر.'; return false; } } return true; } }, { label: 'إلغاء', cls: 'ghost', value: false }],
    onOpen: w => {
      $('#bSw', w).addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; color = b.dataset.c; $$('#bSw button', w).forEach(x => x.classList.toggle('on', x === b)); $('#bColor', w).value = color; });
      $('#bColor', w).addEventListener('input', e => { if (hexOk(e.target.value)) { color = e.target.value; $$('#bSw button', w).forEach(x => x.classList.remove('on')); } });
      $('#bIc', w).addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; ic = b.dataset.i; $$('#bIc button', w).forEach(x => x.classList.toggle('on', x === b)); });
    }
  });
  if (!ok) return null;
  nb.color = hexOk(color) ? color : nb.color; nb.icon = BOOK_ICONS.includes(ic) ? ic : nb.icon; if (isNew) nb.title = clampStr(title, 120);
  return nb;
}
async function addBook() {
  const nb = { id: uid(), key: 'custom', type: 'element', title: '', icon: 'plusbook', color: PALETTE[S.notebooks.length % PALETTE.length], hidden: false, items: [] };
  const r = await bookStyleDialog(nb, true); if (!r) return;
  S.notebooks.push(nb); save(); toast('تمت إضافة الدفتر إلى المكتبة ✓', 'ok');
  renderShelves(); if (!$('#drawer').hidden) renderDrawer();
}
async function deleteBook(id) {
  const nb = getNb(id); if (!nb || nb.type === 'cv') return;
  const evc = nb.items.reduce((a, i) => a + i.evidence.length, 0);
  if (!await confirmBox(`هل تريدين حذف دفتر «${nb.title}» بجميع بنوده (${ar(nb.items.length)}) وشواهده (${ar(evc)})؟ لا يمكن التراجع.`)) return;
  await Promise.all(nb.items.flatMap(i => i.evidence.flatMap(e => [DB.del(e.fileId), DB.del(e.thumbId)])));
  S.notebooks = S.notebooks.filter(n => n.id !== id); save(); toast('تم حذف الدفتر', 'ok'); renderDrawer(); renderShelves();
}
async function uploadLogo() {
  const [f] = await pickFiles('image/png,image/jpeg,image/webp', false); if (!f) return;
  if (detectKind(f) !== 'image') return toast('اختاري صورة PNG أو JPG أو WEBP.', 'err');
  if (f.size > 10 * MB) return toast('حجم الشعار كبير جدًا (الحد ١٠ م.ب).', 'err');
  try { const b = await compressImage(f, 360, 0.9, 'image/png'); S.profile.logo = await blobToDataURL(b); if (save()) toast('تم تحديث شعار المدرسة ✓', 'ok'); renderHeader(); if (!$('#drawer').hidden) renderDrawer(); }
  catch { toast('تعذّرت قراءة الصورة.', 'err'); }
}

/* ================= 12) النسخ الاحتياطي ================= */
function allEvidence() { return [...S.cv.evidence, ...S.notebooks.flatMap(n => n.items.flatMap(i => i.evidence))]; }
async function exportBackup(withFiles = true) {
  busy(true, 'جارٍ تجهيز النسخة الاحتياطية…');
  try {
    const files = {};
    if (withFiles) {
      for (const ev of allEvidence()) for (const id of [ev.fileId, ev.thumbId]) {
        if (!id || files[id]) continue;
        const r = await DB.get(id).catch(() => null);
        if (r && r.blob) files[id] = { name: clampStr(r.name, 200), type: r.type || '', data: await blobToDataURL(r.blob) };
      }
    }
    const payload = { app: 'teacher-evidence-portfolio', version: 1, exportedAt: new Date().toISOString(), withFiles, data: S, files };
    const name = `نسخة-احتياطية-ملف-الشواهد-${(S.profile.teacher || 'المعلمة').replace(/\s+/g, '-')}-${todayISO()}.json`;
    download(new Blob([JSON.stringify(payload)], { type: 'application/json' }), name);
    toast('تم تصدير النسخة الاحتياطية بنجاح ✓', 'ok');
  } catch (e) { console.error(e); toast('تعذّر تصدير النسخة الاحتياطية. جرّبي التصدير بدون الملفات.', 'err'); }
  finally { busy(false); }
}
async function importBackup() {
  const [f] = await pickFiles('.json,application/json', false); if (!f) return;
  if (!/\.json$/i.test(f.name)) return toast('اختاري ملف نسخة احتياطية بصيغة JSON.', 'err');
  if (f.size > 900 * MB) return toast('حجم الملف كبير جدًا.', 'err');
  let payload;
  try { payload = JSON.parse(await f.text()); } catch { return toast('الملف تالف أو ليس نسخة احتياطية صحيحة.', 'err'); }
  if (!payload || payload.app !== 'teacher-evidence-portfolio' || !payload.data) return toast('هذا الملف ليس نسخة احتياطية لمنصة ملف الشواهد.', 'err');
  const clean = sanitizeState(payload.data); if (!clean) return toast('بيانات النسخة الاحتياطية غير صالحة.', 'err');
  if (!await confirmBox('سيتم استبدال جميع البيانات الحالية بالنسخة المستوردة. هل تريدين المتابعة؟', 'نعم، استوردي')) return;
  busy(true, 'جارٍ استيراد النسخة الاحتياطية…');
  try {
    const files = payload.files && typeof payload.files === 'object' ? payload.files : {};
    const needed = new Set(); [...clean.cv.evidence, ...clean.notebooks.flatMap(n => n.items.flatMap(i => i.evidence))].forEach(e => { e.fileId && needed.add(e.fileId); e.thumbId && needed.add(e.thumbId); });
    const hasFiles = Object.keys(files).length > 0;
    if (hasFiles) await DB.clear();
    let restored = 0;
    for (const id of needed) {
      const r = files[id];
      if (!r || typeof r.data !== 'string' || !/^data:[\w.+-]+\/[\w.+-]+;base64,/.test(r.data)) continue;
      if (/svg|html|javascript/i.test(r.data.slice(0, 60))) continue;
      const blob = dataURLToBlob(r.data);
      await DB.put(id, { blob, name: clampStr(r.name, 200), type: blob.type, size: blob.size }); restored++;
    }
    S = clean; save(); clearUrlCache();
    renderHeader(); renderShelves(); if (!$('#drawer').hidden) renderDrawer();
    toast(`تم استيراد النسخة الاحتياطية بنجاح ✓${hasFiles ? ` (${ar(restored)} ملف)` : ' (بدون ملفات)'}`, 'ok');
  } catch (e) { console.error(e); toast('حدث خطأ أثناء الاستيراد. قد تكون مساحة المتصفح غير كافية.', 'err'); }
  finally { busy(false); }
}
async function resetAll() {
  if (!await confirmBox('سيتم حذف جميع البيانات والملفات نهائيًا من هذا المتصفح. هل أنت متأكدة؟', 'نعم، امسحي كل شيء')) return;
  await DB.clear().catch(() => {}); localStorage.removeItem(STORE_KEY);
  S = defaultState(); save(); clearUrlCache(); renderHeader(); renderShelves(); renderDrawer();
  toast('تم مسح البيانات وإعادة المنصة لحالتها الأولى.', 'ok');
}

/* ================= 13) التقارير والطباعة ================= */
const REPORT_TYPES = {
  full: 'تقرير شامل لملف المعلمة', element: 'تقرير عنصر محدد', done: 'تقرير البنود المكتملة', pending: 'تقرير البنود غير المكتملة',
  evidence: 'تقرير عدد الشواهد', achievements: 'تقرير الإنجازات', courses: 'تقرير الدورات', initiatives: 'تقرير المبادرات', impact: 'تقرير قياس الأثر'
};
function reportHeadHTML(title, sub = '') {
  const p = S.profile;
  return `<div class="r-head"><img src="${p.logo || 'assets/logo-default.svg'}" alt="شعار المدرسة">
    <div class="mid"><p>${esc(p.school || 'اسم المدرسة')}</p><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><span class="spacer"></span></div>
    <div class="r-meta"><div><b>المعلمة:</b> ${esc(p.teacher || '—')}</div><div><b>المدرسة:</b> ${esc(p.school || '—')}</div><div><b>العام الدراسي:</b> ${esc(p.year || '—')}</div><div><b>تاريخ إعداد التقرير:</b> ${fmtDate(todayISO())}</div></div>`;
}
const signHTML = () => `<div class="sign"><div><b>توقيع المعلمة</b><br>${esc(S.profile.teacher || '')}<small>التوقيع: ....................</small></div><div><b>توقيع مديرة المدرسة</b><br>${esc(S.profile.principal || '')}<small>التوقيع: ....................</small></div></div>`;
function inPeriod(date, from, to) { if (!from && !to) return true; if (!date) return false; return (!from || date >= from) && (!to || date <= to); }
function filterItems(nb, o) { return nb.items.filter(it => inPeriod(it.date, o.from, o.to)); }
function chartSVG(rows) {
  const h = 26, w = 640, lab = 230, H = rows.length * h + 10;
  return `<svg class="chart" viewBox="0 0 ${w} ${H}" role="img" aria-label="نسبة إنجاز العناصر" style="direction:ltr">${rows.map((r, i) => {
    const y = i * h + 5, bw = Math.max(2, (w - lab - 60) * r.pct / 100);
    return `<text x="${w - 4}" y="${y + 16}" text-anchor="end" font-size="12" fill="#444" style="direction:rtl">${esc(r.title.length > 34 ? r.title.slice(0, 33) + '…' : r.title)}</text>
      <rect x="40" y="${y + 5}" width="${w - lab - 60}" height="14" rx="7" fill="#f0e8d6"/>
      <rect x="${40 + (w - lab - 60) - bw}" y="${y + 5}" width="${bw}" height="14" rx="7" fill="${r.color}"/>
      <text x="34" y="${y + 16}" text-anchor="end" font-size="11" fill="#333">${r.pct}%</text>`;
  }).join('')}</svg>`;
}
function itemBlock(nb, it, o, showEmpty = false) {
  const row = (l, v) => (v || showEmpty) ? `<dt>${l}</dt><dd>${esc(v || '—')}</dd>` : '';
  const imgs = it.evidence.filter(e => e.kind === 'image' && inPeriod(e.date, o.evFrom, o.evTo)).slice(0, 8);
  return `<div class="r-item"><h4>${esc(it.title)}${o.showNb ? ` <small style="color:#888">— ${esc(nb.title)}</small>` : ''}</h4>
    <div class="meta"><span class="pill-st ${it.status}">${STATUS[it.status]}</span><span>نسبة الإنجاز: ${ar(it.status === 'done' ? 100 : it.progress)}٪</span><span>التاريخ: ${fmtDate(it.date)}</span>${it.place ? `<span>المكان: ${esc(it.place)}</span>` : ''}${it.target ? `<span>الفئة: ${esc(it.target)}</span>` : ''}${it.beneficiaries !== '' ? `<span>المستفيدون: ${ar(it.beneficiaries)}</span>` : ''}<span>الشواهد: ${ar(it.evidence.length)}</span></div>
    <dl>${row('الوصف', it.desc)}${row('الأهداف', it.goal)}${row('خطوات التنفيذ', it.steps)}${row('النتائج', it.results)}${row('قياس الأثر', it.impact)}${row('التوصيات', it.recommendations)}</dl>
    ${imgs.length ? `<div class="r-imgs">${imgs.map(e => `<img data-rimg="${esc(e.fileId || e.thumbId)}" alt="${esc(e.name)}">`).join('')}</div>` : ''}
    ${it.evidence.filter(e => e.kind !== 'image').length ? `<p style="font-size:12px;color:#666;margin:6px 0 0">شواهد أخرى: ${it.evidence.filter(e => e.kind !== 'image').map(e => esc(e.name) + ' (' + kindLabel(e.kind) + ')').join('، ')}</p>` : ''}
  </div>`;
}
function linesList(text) { const l = String(text || '').split(/\n+/).map(s => s.trim()).filter(Boolean); return l.length ? `<ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p>—</p>'; }
function buildReport(o) {
  const els = S.notebooks.filter(n => n.type === 'element' && !n.hidden);
  const period = (o.from || o.to) ? `الفترة: ${o.from ? fmtDate(o.from) : 'البداية'} — ${o.to ? fmtDate(o.to) : 'الآن'}` : '';
  o.evFrom = null; o.evTo = null;
  let title = REPORT_TYPES[o.type], body = '';
  const statRows = els.map(n => { const its = filterItems(n, o); const done = its.filter(i => i.status === 'done').length; const ev = its.reduce((a, i) => a + i.evidence.length, 0); const pct = its.length ? Math.round(its.reduce((a, i) => a + (i.status === 'done' ? 100 : +i.progress || 0), 0) / its.length) : 0; return { nb: n, title: n.title, color: n.color, count: its.length, done, ev, pct }; });
  const kpis = rows => { const t = rows.reduce((a, r) => a + r.count, 0), d = rows.reduce((a, r) => a + r.done, 0), e = rows.reduce((a, r) => a + r.ev, 0); const p = t ? Math.round(rows.reduce((a, r) => a + r.pct * r.count, 0) / t) : 0; return `<div class="kpis"><div class="kpi"><b>${ar(t)}</b><span>إجمالي البنود</span></div><div class="kpi"><b>${ar(d)}</b><span>بنود مكتملة</span></div><div class="kpi"><b>${ar(e)}</b><span>عدد الشواهد</span></div><div class="kpi"><b>${ar(p)}٪</b><span>نسبة الإنجاز العامة</span></div></div>`; };
  const table = rows => `<table><thead><tr><th>العنصر</th><th>البنود</th><th>المكتمل</th><th>الشواهد</th><th>نسبة الإنجاز</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.title)}</td><td>${ar(r.count)}</td><td>${ar(r.done)}</td><td>${ar(r.ev)}</td><td>${ar(r.pct)}٪</td></tr>`).join('')}</tbody></table>`;
  const listTable = items => items.length ? `<table><thead><tr><th>#</th><th>البند</th><th>العنصر</th><th>الحالة</th><th>الإنجاز</th><th>التاريخ</th><th>الشواهد</th></tr></thead><tbody>${items.map(([n, it], i) => `<tr><td>${ar(i + 1)}</td><td>${esc(it.title)}</td><td>${esc(n.title)}</td><td>${STATUS[it.status]}</td><td>${ar(it.status === 'done' ? 100 : it.progress)}٪</td><td>${fmtDate(it.date)}</td><td>${ar(it.evidence.length)}</td></tr>`).join('')}</tbody></table>` : '<p>لا توجد بنود مطابقة.</p>';
  const pairs = els.flatMap(n => filterItems(n, o).map(it => [n, it]));
  const byKey = k => S.notebooks.find(n => n.key === k);

  if (o.type === 'full') {
    const c = S.cv;
    body += `<h3>ملخص الإنجاز</h3>${kpis(statRows)}${chartSVG(statRows)}${table(statRows)}`;
    if (c.name || c.bio) body += `<h3>بيانات المعلمة</h3><table><tbody>${[['الاسم', c.name], ['المسمى الوظيفي', c.jobTitle], ['التخصص', c.specialty], ['المؤهل', c.qualification], ['سنوات الخبرة', c.experience], ['المواد', c.subjects]].filter(r => r[1]).map(r => `<tr><th style="width:160px">${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>${c.bio ? `<p>${esc(c.bio)}</p>` : ''}`;
    statRows.filter(r => r.count).forEach(r => { body += `<h3>${esc(r.title)} — ${ar(r.pct)}٪</h3>` + filterItems(r.nb, o).map(it => itemBlock(r.nb, it, o)).join(''); });
  } else if (o.type === 'element') {
    const nb = getNb(o.nbId) || els[0]; if (!nb) return '<p>لا توجد عناصر.</p>';
    const row = statRows.find(r => r.nb.id === nb.id) || { count: 0, done: 0, ev: 0, pct: 0 };
    title = `تقرير عنصر: ${nb.title}`;
    body += `<h3>ملخص العنصر</h3>${kpis([row])}<div class="prog" style="margin:6px 0 12px"></div>`;
    body += filterItems(nb, o).map(it => itemBlock(nb, it, o, true)).join('') || '<p>لا توجد بنود في هذه الفترة.</p>';
  } else if (o.type === 'done') {
    const list = pairs.filter(([, it]) => it.status === 'done'); body += `<h3>البنود المكتملة (${ar(list.length)})</h3>${listTable(list)}`;
  } else if (o.type === 'pending') {
    const list = pairs.filter(([, it]) => it.status !== 'done'); body += `<h3>البنود غير المكتملة (${ar(list.length)})</h3>${listTable(list)}`;
  } else if (o.type === 'evidence') {
    const kinds = {}; pairs.forEach(([, it]) => it.evidence.forEach(e => { kinds[e.kind] = (kinds[e.kind] || 0) + 1; })); S.cv.evidence.forEach(e => { kinds[e.kind] = (kinds[e.kind] || 0) + 1; });
    body += `${kpis(statRows)}<h3>الشواهد حسب النوع</h3><table><thead><tr><th>النوع</th><th>العدد</th></tr></thead><tbody>${Object.entries(kinds).map(([k, v]) => `<tr><td>${kindLabel(k)}</td><td>${ar(v)}</td></tr>`).join('') || '<tr><td colspan="2">لا توجد شواهد</td></tr>'}</tbody></table>
      <h3>الشواهد حسب العنصر</h3>${table(statRows)}${chartSVG(statRows.map(r => ({ ...r, pct: r.ev ? Math.min(100, Math.round(r.ev / Math.max(1, ...statRows.map(x => x.ev)) * 100)) : 0 })))}<p class="hint" style="font-size:11px">* أطوال الأشرطة في المخطط نسبية إلى العنصر الأكثر شواهد.</p>`;
  } else if (['achievements', 'courses', 'initiatives'].includes(o.type)) {
    const nb = byKey(o.type);
    const cvKey = o.type === 'achievements' ? 'achievements' : o.type === 'courses' ? 'courses' : null;
    if (cvKey) body += `<h3>${o.type === 'courses' ? 'الدورات المسجلة في السيرة الذاتية' : 'الإنجازات المسجلة في السيرة الذاتية'}</h3>${linesList(S.cv[cvKey])}`;
    if (nb) { o.showNb = false; body += `<h3>${esc(nb.title)}</h3>` + (filterItems(nb, o).map(it => itemBlock(nb, it, o)).join('') || '<p>لا توجد بنود.</p>'); }
    if (o.type === 'courses') { const g = byKey('growth'); if (g) body += `<h3>${esc(g.title)}</h3>` + (filterItems(g, o).map(it => itemBlock(g, it, o)).join('') || '<p>لا توجد بنود.</p>'); }
    if (o.type === 'achievements') { const t = byKey('thanks'); if (t) body += `<h3>${esc(t.title)}</h3>` + (filterItems(t, o).map(it => itemBlock(t, it, o)).join('') || '<p>لا توجد بنود.</p>'); }
  } else if (o.type === 'impact') {
    const list = pairs.filter(([, it]) => it.impact || it.results);
    o.showNb = true;
    body += `<h3>البنود التي وُثّق أثرها (${ar(list.length)})</h3>` + (list.map(([n, it]) => itemBlock(n, it, o)).join('') || '<p>لم يُوثّق أثر أي بند بعد. أضيفي «النتائج» و«الأثر المتحقق» داخل البنود.</p>');
    const nb = byKey('impact'); if (nb) { o.showNb = false; body += `<h3>${esc(nb.title)}</h3>` + (filterItems(nb, o).map(it => itemBlock(nb, it, o)).join('') || '<p>لا توجد بنود.</p>'); }
  }
  return `<div class="rdoc">${reportHeadHTML(title, period)}${body}${signHTML()}<p class="r-foot">أُعدّ هذا التقرير بتاريخ ${fmtDate(todayISO())} — ملف شواهد الأداء الوظيفي للمعلمة</p></div>`;
}
async function resolveReportImages(root) {
  const imgs = $$('img[data-rimg]', root);
  await Promise.all(imgs.map(async img => { const u = await fileURL(img.dataset.rimg); if (u) img.src = u; else img.remove(); img.removeAttribute('data-rimg'); }));
}
function waitImages(root, ms = 4000) {
  const imgs = $$('img', root).filter(i => !i.complete);
  return Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.onload = i.onerror = r; }))), wait(ms)]);
}
async function printDoc(html) {
  const area = $('#printArea'); area.innerHTML = html;
  await resolveReportImages(area); await waitImages(area);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); area.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(() => { if (document.body.classList.contains('printing')) done(); }, 1500); }, 60);
}
function openReports(type = 'full', nbId = null) {
  const els = S.notebooks.filter(n => n.type === 'element' && !n.hidden);
  const o = { type, nbId: nbId || (els[0] && els[0].id), from: '', to: '' };
  const body = `<div class="rep-controls">
      <label class="field"><span>نوع التقرير</span><select class="inp" id="rType">${Object.entries(REPORT_TYPES).map(([k, v]) => `<option value="${k}" ${k === o.type ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field" id="rNbWrap"><span>العنصر</span><select class="inp" id="rNb">${els.map(n => `<option value="${esc(n.id)}" ${n.id === o.nbId ? 'selected' : ''}>${esc(n.title)}</option>`).join('')}</select></label>
      <label class="field"><span>من تاريخ</span><input class="inp" type="date" id="rFrom"></label>
      <label class="field"><span>إلى تاريخ</span><input class="inp" type="date" id="rTo"></label>
      <div class="actions">
        <button type="button" class="btn primary" id="rPrint">${icon('print')} طباعة التقرير</button>
        <button type="button" class="btn" id="rPdf">${icon('pdf')} حفظ PDF</button>
        <span class="hint" style="align-self:center">عند تحديد فترة تُعرض البنود التي لها تاريخ تنفيذ داخلها فقط.</span>
      </div>
    </div><div id="rOut"></div>`;
  modal({
    title: 'التقارير وقياس الأثر', size: 'full', body,
    onOpen: w => {
      const render = async () => {
        o.type = $('#rType', w).value; o.nbId = $('#rNb', w).value; o.from = $('#rFrom', w).value; o.to = $('#rTo', w).value;
        if (o.from && o.to && o.from > o.to) { toast('تاريخ البداية بعد تاريخ النهاية.', 'err'); return; }
        o.showNb = o.type !== 'element';
        $('#rNbWrap', w).style.display = o.type === 'element' ? '' : 'none';
        const out = $('#rOut', w); out.innerHTML = buildReport({ ...o }); await resolveReportImages(out);
      };
      ['#rType', '#rNb', '#rFrom', '#rTo'].forEach(s => $(s, w).addEventListener('change', render));
      $('#rPrint', w).onclick = () => printDoc(buildReport({ ...o }));
      $('#rPdf', w).onclick = () => { toast('من نافذة الطباعة اختاري الوجهة «حفظ بتنسيق PDF».', ''); setTimeout(() => printDoc(buildReport({ ...o })), 700); };
      render();
    }
  });
}

/* ================= 14) مولّد رمز QR (ترميز Byte، مستوى تصحيح M) ================= */
const QR = (() => {
  const ECC = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const BLK = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  const rawMods = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const dataCw = v => Math.floor(rawMods(v) / 8) - ECC[v] * BLK[v];
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  const rsDiv = d => { const r = new Array(d).fill(0); r[d - 1] = 1; let root = 1; for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = gmul(r[j], root); if (j + 1 < d) r[j] ^= r[j + 1]; } root = gmul(root, 2); } return r; };
  const rsRem = (data, div) => { const r = div.map(() => 0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); } return r; };
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];

  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    let v = 1; for (; v <= 40; v++) { if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataCw(v) * 8) break; }
    if (v > 40) throw new Error('too-long');
    const bits = []; const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => push(b, 8));
    const cap = dataCw(v) * 8; push(0, Math.min(4, cap - bits.length)); push(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) push(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    const nb = BLK[v], el = ECC[v], raw = Math.floor(rawMods(v) / 8), nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDiv(el);
    const blocks = []; for (let i = 0, k = 0; i < nb; i++) { const dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length; const ecc = rsRem(dat, div); if (i < nShort) dat.push(0); blocks.push(dat.concat(ecc)); }
    const cw = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) cw.push(b[i]); });

    const size = v * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { mod[y][x] = d; fn[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (x, y) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = []; if (v > 1) { const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; al.push(6); for (let p = size - 7; al.length < n; p -= step) al.splice(1, 0, p); }
    al.forEach((ax, i) => al.forEach((ay, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const fmt = mask => {
      const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412; const g = i => ((b >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true);
    };
    fmt(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) !== 0, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); } }
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < cw.length * 8) { mod[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
      }
    }
    const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const runs = line => { let s = 0, run = 1; for (let i = 1; i <= line.length; i++) { if (i < line.length && line[i] === line[i - 1]) run++; else { if (run >= 5) s += 3 + run - 5; run = 1; } } return s; };
      const pat = /10111010000|00001011101/g;
      for (let y = 0; y < size; y++) { const row = mod[y]; p += runs(row); const s = row.map(b => b ? 1 : 0).join(''); p += ((s.match(pat) || []).length) * 40; row.forEach(b => b && dark++); }
      for (let x = 0; x < size; x++) { const col = mod.map(r => r[x]); p += runs(col); const s = col.map(b => b ? 1 : 0).join(''); p += ((s.match(pat) || []).length) * 40; }
      for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
      const total = size * size; p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
      return p;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) { apply(m); fmt(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } apply(m); }
    apply(best); fmt(best);
    return { size, mod };
  }
  function draw(canvas, text, scale = 6) {
    const { size, mod } = encode(text); const margin = 4; const n = (size + margin * 2) * scale;
    canvas.width = n; canvas.height = n; const x = canvas.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = '#111';
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (mod[r][c]) x.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
    return canvas;
  }
  return { encode, draw: (c, t, s) => { try { return draw(c, t, s); } catch { return c; } } };
})();


/* ================= 14ب) الملف النموذجي (بيانات افتراضية للعرض) ================= */
async function fontsReady() { try { await Promise.race([document.fonts.ready, wait(1500)]); } catch { /* */ } }
// رسم صورة شاهد توضيحية داخل المتصفح (بدون ملفات خارجية)
function sampleImageBlob(title, sub, color, seed) {
  const W = 1200, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, shade(color, 0.55)); g.addColorStop(1, shade(color, -0.05));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // سبورة
  x.fillStyle = '#2f5a46'; x.fillRect(150, 110, 900, 360); x.strokeStyle = '#a0703f'; x.lineWidth = 22; x.strokeRect(150, 110, 900, 360);
  x.fillStyle = '#f6f1e3'; x.textAlign = 'center'; x.direction = 'rtl';
  x.font = '800 62px Tajawal, "Segoe UI", Tahoma, sans-serif'; x.fillText(title.length > 26 ? title.slice(0, 25) + '…' : title, W / 2, 270);
  x.font = '500 38px Tajawal, "Segoe UI", Tahoma, sans-serif'; x.fillStyle = '#e9cf87'; x.fillText(sub, W / 2, 350);
  // طالبات (رؤوس وأجسام مبسطة)
  const cols = ['#e3a184', '#8fb7e0', '#b7a0da', '#e2c66b', '#9fcfae', '#e9b2c2'];
  for (let i = 0; i < 6; i++) {
    const cx = 200 + i * 160, cy = 640 + ((i + seed) % 2) * 18;
    x.fillStyle = cols[(i + seed) % cols.length]; x.beginPath(); x.ellipse(cx, cy + 90, 62, 80, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#3d3d3d'; x.beginPath(); x.arc(cx, cy, 40, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f2d4b8'; x.beginPath(); x.arc(cx, cy + 6, 28, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, H - 54, W, 54); x.fillStyle = '#5a4630';
  x.font = '700 28px Tajawal, "Segoe UI", Tahoma, sans-serif'; x.fillText('صورة توضيحية — ملف نموذجي', W / 2, H - 18);
  return new Promise(r => c.toBlob(b => r(b), 'image/jpeg', 0.85));
}
function sampleAvatar() {
  const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 400, 400); g.addColorStop(0, '#dcebd8'); g.addColorStop(1, '#a9c9a4'); x.fillStyle = g; x.fillRect(0, 0, 400, 400);
  x.fillStyle = '#6b8f66'; x.beginPath(); x.arc(200, 160, 78, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(200, 400, 150, 140, 0, Math.PI, 0); x.fill();
  return c.toDataURL('image/jpeg', 0.85);
}
async function addSampleImage(target, title, sub, color, seed, date) {
  const blob = await sampleImageBlob(title, sub, color, seed);
  const thumb = await compressImage(blob, 360, 0.72);
  const fileId = uid(), thumbId = uid();
  await DB.put(fileId, { blob, name: title + '.jpg', type: 'image/jpeg', size: blob.size });
  await DB.put(thumbId, { blob: thumb, name: 'thumb', type: thumb.type, size: thumb.size });
  target.evidence.push({ id: uid(), kind: 'image', name: title, desc: sub, date, fileId, thumbId, mime: 'image/jpeg', size: blob.size, ext: 'jpg', url: '', text: '' });
}
async function buildSample() {
  await fontsReady();
  const st = defaultState(); st.sample = true;
  st.profile = { school: 'مدرسة النموذج الابتدائية', teacher: 'أ. نورة عبدالله', year: '١٤٤٨هـ', principal: 'أ. هيا محمد', logo: '' };
  Object.assign(st.cv, {
    name: 'أ. نورة عبدالله', jobTitle: 'معلمة لغتي — المرحلة الابتدائية', photo: sampleAvatar(),
    specialty: 'اللغة العربية', qualification: 'بكالوريوس اللغة العربية', university: 'جامعة الملك خالد', gradYear: '2014', experience: '١٠ سنوات',
    stage: 'الابتدائية', grades: 'الرابع والخامس', subjects: 'لغتي', school: 'مدرسة النموذج الابتدائية', eduAdmin: 'الإدارة العامة للتعليم', email: 'teacher@example.com', phone: '0500000000',
    bio: 'معلمة شغوفة بتعليم اللغة العربية، أؤمن بأن كل طالبة قادرة على التميز حين تجد بيئة محفزة وأساليب تعلم متنوعة تراعي قدراتها.',
    vision: 'تعلّم ممتع ومتقن يصنع قارئة واعية وكاتبة مبدعة.',
    mission: 'توظيف استراتيجيات التعلم النشط والتقنيات الحديثة لتنمية مهارات اللغة لدى الطالبات وتعزيز قيمهن.',
    values: 'الإتقان\nالعدل\nالتعاون\nالتعلم المستمر', skills: 'إدارة الصف بفاعلية\nتصميم الأنشطة الرقمية\nتحليل النتائج وبناء الخطط العلاجية\nالتواصل مع أولياء الأمور',
    courses: 'استراتيجيات التعلم النشط — ٢٠ ساعة\nالتقويم من أجل التعلم — ١٢ ساعة\nتوظيف الذكاء الاصطناعي في التعليم — ٨ ساعات',
    achievements: 'المعلمة المتميزة على مستوى المدرسة ١٤٤٧هـ\nتحقيق نسبة إتقان ٩٢٪ في مهارات القراءة لطالبات الصف الرابع',
    experiences: 'معلمة لغتي — ١٠ سنوات\nرائدة نشاط — سنتان\nمنسقة مجتمع التعلم المهني — سنة'
  });
  const places = ['الفصل ٤/أ', 'الفصل ٥/ب', 'مصادر التعلم', 'المسرح المدرسي', 'منصة مدرستي'];
  const targets = ['طالبات الصف الرابع', 'طالبات الصف الخامس', 'زميلات التخصص', 'أولياء الأمور'];
  const dates = ['2026-09-07', '2026-09-15', '2026-09-24', '2026-10-05', '2026-10-14', '2026-10-22', '2026-11-03', '2026-11-12', '2026-11-19', '2026-11-26'];
  let imgCount = 0, n = 0;
  const books = st.notebooks.filter(b => b.type === 'element');
  for (let bi = 0; bi < books.length; bi++) {
    const nb = books[bi]; if (nb.key === 'extra') continue;
    const depth = bi < 12 ? 1 : bi < 22 ? 0.6 : 0.3; // العناصر الأولى أكثر اكتمالًا
    for (let i = 0; i < nb.items.length; i++) {
      const it = nb.items[i], t = it.title, k = (bi + i) % 5;
      const filled = (i / Math.max(1, nb.items.length)) < depth;
      if (!filled) continue;
      n++;
      it.status = k <= 1 ? 'done' : k <= 3 ? 'doing' : 'todo';
      it.progress = it.status === 'done' ? 100 : it.status === 'doing' ? (k === 2 ? 70 : 40) : 0;
      it.date = dates[(bi + i) % dates.length];
      it.place = places[(bi + i) % places.length]; it.target = targets[(bi * 2 + i) % targets.length];
      it.beneficiaries = 18 + ((bi * 7 + i * 5) % 24);
      it.desc = `توثيق «${t}» خلال الفصل الدراسي الأول.`;
      it.goal = `${t} بما يسهم في رفع جودة التعلم وتحسين نواتج الطالبات.`;
      it.steps = 'تحديد الاحتياج وجمع البيانات\nإعداد الخطة والأدوات المناسبة\nالتنفيذ مع الطالبات ومتابعة المشاركة\nالتقويم وتوثيق النتائج';
      if (it.status !== 'todo') {
        it.results = `تم تنفيذ «${t}» بمشاركة ${ar(it.beneficiaries)} مستفيدة، وظهر تفاعل إيجابي واضح.`;
        it.impact = `تحسّن المؤشر المرتبط بنسبة ${ar(8 + (bi + i * 3) % 17)}٪ مقارنة بالقياس القبلي.`;
        it.recommendations = 'الاستمرار في التطبيق وتعميم التجربة على بقية الفصول.';
        it.notes = i % 2 ? 'تم مشاركة التجربة مع زميلات التخصص في مجتمع التعلم.' : '';
      }
      if (it.status === 'done' || (it.status === 'doing' && i === 0)) {
        if (imgCount < 16) { await addSampleImage(it, t, nb.title, nb.color, bi + i, it.date); imgCount++; }
        if ((bi + i) % 3 === 0) it.evidence.push({ id: uid(), kind: 'note', name: 'ملاحظة تنفيذ', desc: '', date: it.date, fileId: null, thumbId: null, mime: '', size: 0, ext: '', url: '', text: `نُفّذ «${t}» وفق الخطة، مع مراعاة الفروق الفردية بين الطالبات وتقديم تغذية راجعة فورية.` });
        if ((bi + i) % 4 === 1) it.evidence.push({ id: uid(), kind: 'platform', name: 'رابط النشاط على المنصة', desc: 'رابط توضيحي في الملف النموذجي', date: it.date, fileId: null, thumbId: null, mime: '', size: 0, ext: '', url: 'https://example.com/lesson/' + (100 + n), text: '' });
        if ((bi + i) % 5 === 2) it.evidence.push({ id: uid(), kind: 'drive', name: 'مجلد الشواهد على Drive', desc: 'رابط توضيحي في الملف النموذجي', date: it.date, fileId: null, thumbId: null, mime: '', size: 0, ext: '', url: 'https://drive.google.com/drive/folders/SAMPLE-' + n, text: '' });
      }
    }
  }
  await addSampleImage(st.cv, 'شهادة شكر وتقدير', 'المعلمة المتميزة ١٤٤٧هـ', '#e2c66b', 3, '2026-09-20');
  return st;
}
async function loadSample(ask = true) {
  if (ask && !await confirmBox('سيتم استبدال جميع البيانات الحالية بالملف النموذجي. هل تريدين المتابعة؟', 'نعم، اعرضي النموذج')) return;
  busy(true, 'جارٍ تجهيز الملف النموذجي…');
  try {
    await DB.clear().catch(() => {}); clearUrlCache();
    S = await buildSample(); save();
  } catch (e) { console.error(e); S = defaultState(); save(); toast('تعذّر تجهيز الملف النموذجي، فبدأنا بملف فارغ.', 'err'); }
  finally { busy(false); }
  renderHeader(); renderShelves(); renderSampleBanner(); if (!$('#drawer').hidden) renderDrawer();
  if (ask) toast('تم تحميل الملف النموذجي ✓', 'ok');
}
async function startBlank() {
  if (!await confirmBox('سيتم حذف البيانات النموذجية والبدء بملف فارغ خاص بك. هل تريدين المتابعة؟', 'نعم، ابدئي ملفي')) return;
  await DB.clear().catch(() => {}); clearUrlCache();
  S = defaultState(); S.sample = false; save();
  renderHeader(); renderShelves(); renderSampleBanner(); if (!$('#drawer').hidden) renderDrawer();
  toast('تم إنشاء ملف فارغ — ابدئي بكتابة بياناتك ✓', 'ok');
}
function renderSampleBanner() { const b = $('#sampleBanner'); if (b) b.hidden = !S.sample; }

/* ================= 15) التشغيل وربط الأحداث ================= */
function fillStaticIcons() {
  $$('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  $('#btnPreview').innerHTML = icon('eye'); $('#btnSettings').innerHTML = icon('menu');
}

async function handleAction(btn, e) {
  const act = btn.dataset.act;
  const evCard = btn.closest('[data-ev]');
  const ev = evCard ? (findEv(evCard.dataset.ev) || {}).ev : null;
  switch (act) {
    case 'save': save(true); break;
    case 'reports': openReports(); break;
    case 'print-all': printDoc(buildReport({ type: 'full', from: '', to: '' })); break;
    case 'export': exportBackup(true); break;
    case 'export-go': exportBackup($('#bkFiles') ? $('#bkFiles').checked : true); break;
    case 'import': importBackup(); break;
    case 'reset': resetAll(); break;
    case 'sample-load': loadSample(true); break;
    case 'sample-clear': startBlank(); break;
    case 'add-book': addBook(); break;
    case 'close': requestClose(); break;
    case 'nb-prev': gotoNotebook(-1); break;
    case 'nb-next': gotoNotebook(1); break;
    case 'nb-rename': { const nb = getNb(openState.nbId); const n = await promptBox('تعديل اسم الدفتر', 'اسم الدفتر', nb.title, 120); if (n) { nb.title = clampStr(n, 120); save(); toast('تم تعديل اسم الدفتر ✓', 'ok'); renderPage(); } break; }
    case 'item-add': addItem(); break;
    case 'item-del': e.stopPropagation(); deleteItem(btn.closest('[data-item]').dataset.item); break;
    case 'item-move': e.stopPropagation(); moveItem(btn.closest('[data-item]').dataset.item, +btn.dataset.dir); break;
    case 'item-go': { const nb = getNb(openState.nbId); const i = nb.items.findIndex(x => x.id === current.itemId) + (+btn.dataset.dir); if (nb.items[i]) turnTo(nb.items[i].id, +btn.dataset.dir); break; }
    case 'status': if (!preview) setStatus(btn.dataset.st); break;
    case 'ev-add': addEvidence(btn.dataset.kind, btn.dataset.scope); break;
    case 'ev-preview': ev && previewEvidence(ev); break;
    case 'ev-open': ev && openEvidence(ev); break;
    case 'ev-download': ev && downloadEvidence(ev); break;
    case 'ev-edit': ev && editEvidence(ev); break;
    case 'ev-del': ev && deleteEvidence(ev.id); break;
    case 'ev-print': ev && printEvidence(ev); break;
    case 'ev-qr': ev && qrEvidence(ev); break;
    case 'cv-edit': current.cvEdit = true; renderPage(); setTimeout(() => { const f = $('#cvPaper .cv-name'); f && f.focus(); }, 50); break;
    case 'cv-save': if (!validateCV()) { toast('يرجى تصحيح الحقول المظللة قبل الحفظ.', 'err'); break; } if (save()) toast('تم حفظ السيرة الذاتية بنجاح ✓', 'ok'); current.cvEdit = false; renderPage(); break;
    case 'cv-photo': if (!preview) cvPhoto(); break;
    case 'cv-photo-del': if (await confirmBox('إزالة الصورة الشخصية؟', 'نعم، أزيليها')) { S.cv.photo = ''; save(); renderPage(); } break;
    case 'logo': uploadLogo(); break;
    case 'logo-del': S.profile.logo = ''; save(); renderHeader(); renderDrawer(); break;
    case 'drawer-close': closeDrawer(); break;
    case 'nb-style': { const nb = getNb(btn.closest('[data-nbrow]').dataset.nbrow); if (await bookStyleDialog(nb)) { save(); renderDrawer(); renderShelves(); } break; }
    case 'nb-up': case 'nb-down': { const id = btn.closest('[data-nbrow]').dataset.nbrow; const i = S.notebooks.findIndex(n => n.id === id), j = i + (act === 'nb-up' ? -1 : 1); if (j >= 0 && j < S.notebooks.length) { [S.notebooks[i], S.notebooks[j]] = [S.notebooks[j], S.notebooks[i]]; save(); renderDrawer(); renderShelves(); } break; }
    case 'nb-hide': { const nb = getNb(btn.closest('[data-nbrow]').dataset.nbrow); nb.hidden = !nb.hidden; save(); renderDrawer(); renderShelves(); break; }
    case 'nb-del': deleteBook(btn.closest('[data-nbrow]').dataset.nbrow); break;
  }
}

function init() {
  S = load();
  fillStaticIcons(); renderHeader(); renderShelves(); setPreview(false);

  // حقول الرأس (اسم المدرسة، المعلمة، العام)
  [['#fSchool', 'school', 120], ['#fTeacher', 'teacher', 120], ['#fYear', 'year', 40]].forEach(([s, k, m]) => {
    $(s).addEventListener('input', e => { if (preview) return; S.profile[k] = clampStr(e.target.value, m); scheduleSave(); });
    $(s).addEventListener('change', () => renderHeader());
  });
  $('#btnPreview').addEventListener('click', () => { setPreview(!preview); toast(preview ? 'وضع المعاينة: عرض فقط بدون تعديل' : 'تم الخروج من وضع المعاينة', ''); });
  $('#btnSettings').addEventListener('click', () => openDrawer('general'));
  $('#logoPlaque').addEventListener('click', () => { if (!preview) uploadLogo(); });
  $('#drawerBack').addEventListener('click', closeDrawer);

  // فتح الدفاتر
  $('#shelves').addEventListener('click', e => {
    const b = e.target.closest('.binder'); if (!b) return;
    if (b.dataset.act === 'add-book') return addBook();
    openNotebook(b.dataset.nb, b);
  });

  // أحداث عامة بالتفويض
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (btn && !btn.closest('#shelves') && !btn.disabled) { handleAction(btn, e); return; }
    const tab = e.target.closest('[data-tab]'); if (tab) { drawerTab = tab.dataset.tab; renderDrawer(); return; }
    const card = e.target.closest('.it-card'); if (card && !e.target.closest('.it-tools')) {
      const nb = getNb(openState.nbId); const from = nb.items.findIndex(x => x.id === current.itemId), to = nb.items.findIndex(x => x.id === card.dataset.item);
      turnTo(card.dataset.item, to >= from ? 1 : -1);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { const card = e.target.closest && e.target.closest('.it-card'); if (card && e.target === card) { e.preventDefault(); card.click(); } }
    if (e.key === 'Escape' && openState && !$('#modalRoot').children.length && $('#drawer').hidden) requestClose();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(true); }
  });

  const pv = $('#pageView');
  pv.addEventListener('input', e => { if (e.target.dataset.f) onSheetInput(e); else if (e.target.dataset.c) onCvInput(e); });
  pv.addEventListener('change', e => { if (e.target.dataset.f === 'date') onSheetInput(e); });
  bindStripDrag(pv);

  // إعدادات: تعديل البيانات والأسماء مباشرة
  $('#drawer').addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.p) { S.profile[t.dataset.p] = clampStr(t.value, t.dataset.p === 'year' ? 40 : 120); scheduleSave(); renderHeader(); }
    if (t.dataset.nbt) { const nb = getNb(t.dataset.nbt); if (nb) { nb.title = clampStr(t.value, 120) || nb.title; scheduleSave(); } }
  });

  // منع فتح الملف عند إفلاته خارج منطقة الإفلات
  window.addEventListener('dragover', e => { if (!e.target.closest || !e.target.closest('[data-drop],.it-card')) e.preventDefault(); });
  window.addEventListener('drop', e => { if (!e.target.closest || !e.target.closest('[data-drop],.it-card')) e.preventDefault(); });

  window.addEventListener('resize', debounce(() => { if (colsFor() !== lastCols && !openState) renderShelves(); }, 150));
  window.addEventListener('beforeunload', () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch { /* */ } });
  window.addEventListener('storage', e => { if (e.key === STORE_KEY && e.newValue && !openState) { const c = sanitizeState(JSON.parse(e.newValue)); if (c) { S = c; renderHeader(); renderShelves(); } } });

  // طلب تخزين دائم من المتصفح (يقلل احتمال حذف الملفات تلقائيًا)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  renderSampleBanner();
  if (!localStorage.getItem(STORE_KEY)) loadSample(false); // أول تشغيل: عرض ملف نموذجي مُعبّأ
}

document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
