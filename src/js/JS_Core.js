const NUL = {}; /* penampung aman bila elemen sudah tidak ada (callback async setelah pindah halaman) */
/* =====================================================================
 * JS_Core — ikon, util, panggilan server, router, shell, login.
 * Navigasi antar layar murni sisi klien (tanpa muat ulang halaman).
 * Setiap panggilan server: tombol dinonaktifkan, ada handler sukses DAN gagal.
 * ===================================================================== */
const S = { token: '', boot: null, view: '', params: null, emp: false, pending: 0, cleanup: null, remember: false };
const VIEWS = {};

const ICONS = {
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  slip: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  checkc: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.2 9.5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M17.5 14.6c2.3.3 3.9 2 3.9 4.4"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-3.8 3.4-6 7.5-6s7.5 2.2 7.5 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  chevr: '<path d="m9 5 7 7-7 7"/>', chevd: '<path d="m6 9 6 6 6-6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  megaphone: '<path d="M3 11v3a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
  camera: '<path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  log: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  clip: '<path d="m20 11-8.6 8.6a5 5 0 0 1-7-7L13 4a3.4 3.4 0 0 1 4.8 4.8L9.2 17.4a1.8 1.8 0 0 1-2.6-2.6L14 7.5"/>',
  send: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.01"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/>',
  dbx: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3M19 6v4M5 12v6c0 1.7 3.1 3 7 3M15 16l5 5M20 16l-5 5"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7.5h2M13 7.5h2M9 11.5h2M13 11.5h2M10 21v-4h4v4"/>',
  sheet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 9v12"/>',
  dash: '<rect x="3.5" y="3.5" width="7" height="8" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="14.5" width="7" height="6" rx="1.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6a9.6 9.6 0 0 1 1.4-.1c6.4 0 10 6.1 10 6.1a17 17 0 0 1-3.3 3.9M6.4 7.6A16.4 16.4 0 0 0 2 12s3.6 6.5 10 6.5c1.4 0 2.7-.3 3.8-.8M9.9 10a3 3 0 0 0 4.1 4.1"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',
  logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  badge: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c.8-1.6 2.2-2.4 4-2.4s3.2.8 4 2.4"/>',
  target: '<circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 8.5a4.3 4.3 0 0 1 .5 8.5z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1.5-4-6-3-4.5-.5M12 9c1.5-4 6-3 4.5-.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  warn: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16v.01"/>'
};
/** Tombol ikon saja dengan keterangan saat disorot/disentuh. */
function ibtn(attrs, icon, tip, cls, badge) { return '<button type="button" class="btn sm ibtn ' + (cls || '') + '" ' + (attrs || '') + ' data-tip="' + tip + '" title="' + tip + '" aria-label="' + tip + '">' + ic(icon) + (badge ? '<span class="ibadge">' + badge + '</span>' : '') + '</button>'; }
document.addEventListener('touchstart', e => { const b = e.target.closest && e.target.closest('[data-tip]'); document.querySelectorAll('[data-tip].tip-on').forEach(x => { if (x !== b) x.classList.remove('tip-on'); }); if (b) { b.classList.add('tip-on'); clearTimeout(b._tt); b._tt = setTimeout(() => b.classList.remove('tip-on'), 1800); } }, { passive: true });
function ic(n, c) { return '<svg class="i ' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }

/* ---------- util ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BLN_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function dp(s) { const p = String(s).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
function fmtDate(s) { if (!s) return '-'; const d = dp(s); return String(d.getUTCDate()).padStart(2, '0') + ' ' + BLN_FULL[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
function fmtDateLong(s) { if (!s) return ''; return HARI[dp(s).getUTCDay()] + ', ' + fmtDate(s); }
function fmtDM(s) { const d = dp(s); return d.getUTCDate() + ' ' + BLN[d.getUTCMonth()]; }
function fmtRange(a, b) {
  if (!b || a === b) return fmtDate(a);
  const x = dp(a), y = dp(b);
  if (x.getUTCFullYear() === y.getUTCFullYear() && x.getUTCMonth() === y.getUTCMonth()) return x.getUTCDate() + '–' + y.getUTCDate() + ' ' + BLN[y.getUTCMonth()] + ' ' + y.getUTCFullYear();
  return fmtDM(a) + ' – ' + fmtDate(b);
}
function fmtStamp(s) { return s ? fmtDate(s) + ', ' + String(s).slice(11, 16) + ' WIB' : '-'; }
const rp = n => (n < 0 ? '-Rp ' : 'Rp ') + String(Math.abs(Math.round(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const initials = n => { const p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
function on(el, ev, sel, fn) { el.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); }
function haversine(a, b, c, d) { const R = 6371000, r = Math.PI / 180, dl = (c - a) * r, dg = (d - b) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dg / 2) ** 2; return Math.round(R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))); }
function nowWIB() { try { return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()).replace(/\./g, ':'); } catch (e) { return new Date().toTimeString().slice(0, 8); } }
function store(k, v, persist) {
  try { if (v === undefined) return sessionStorage.getItem(k) || localStorage.getItem(k) || ''; if (v === null) { sessionStorage.removeItem(k); localStorage.removeItem(k); return; } (persist ? localStorage : sessionStorage).setItem(k, v); } catch (e) { return ''; }
}
/* Sesi: permanen bila 'Ingat sandi' dicentang, hanya selama tab/aplikasi terbuka bila tidak. */
function saveToken(t) { const keep = store('shr_rem') !== '0'; store('shr_token', null); store('shr_token', t, keep); }
/* Sembunyikan / hapus peringatan: disimpan di server per akun, dengan salinan di perangkat sebagai cadangan. */
const prefKey = () => 'shr_pref_' + ((S.boot && S.boot.user && S.boot.user.id) || '');
function prefGet() {
  let l = {}; try { l = JSON.parse(store(prefKey()) || '{}') || {}; } catch (e) { l = {}; }
  const s = (S.boot && S.boot.pref) || {}, hapus = (s.hapus || []).slice();
  (l.hapus || []).forEach(k => { if (hapus.indexOf(k) < 0) hapus.push(k); });
  return { hapus, tunda: Object.assign({}, l.tunda, s.tunda), seen: Object.assign({}, l.seen, s.seen), lipat: 'lipat' in l ? l.lipat : !!s.lipat };
}
function prefSet(d) {
  const p = prefGet(), buang = d.pulih || [];
  p.hapus = p.hapus.filter(k => buang.indexOf(k) < 0).concat((d.hapus || []).filter(k => p.hapus.indexOf(k) < 0)).slice(-60);
  Object.assign(p.tunda, d.tunda); buang.forEach(k => delete p.tunda[k]);
  Object.assign(p.seen, d.seen); if (d.lipat !== undefined) p.lipat = d.lipat;
  store(prefKey(), JSON.stringify(p), true);
  if (S.boot) { S.boot.pref = JSON.parse(JSON.stringify(p)); bootSave(); }
  api('pref.sync', d).catch(() => { /* salinan di perangkat tetap berlaku */ });
}
const prefHilang = k => { const p = prefGet(); return p.hapus.indexOf(k) >= 0 || p.tunda[k] === todayStr(); };
/* Tanya: sembunyikan hari ini, atau hapus permanen. */
function hilangkanDlg(kunci, done) {
  const set = d => { prefSet(d); done(); return true; };
  modal({ title: 'Hilangkan peringatan ini?', body: '<div class="muted" style="font-size:13.5px"><b>Sembunyikan hari ini</b>: muncul lagi besok bila masih berlaku. <b>Hapus</b>: tidak muncul lagi (bisa dipulihkan).</div>', actions: [
    { label: 'Batal', onClick: () => true },
    { label: 'Hapus', cls: 'danger', onClick: () => set({ hapus: [kunci], pulih: [] }) },
    { label: 'Sembunyikan hari ini', cls: 'primary', onClick: () => set({ tunda: { [kunci]: todayStr() } }) }
  ] });
}
function download(name, mime, b64orText, isText) {
  let blob;
  if (isText) blob = new Blob([b64orText], { type: mime });
  else { const bin = atob(b64orText), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new Blob([u], { type: mime }); }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
}
function readFile(file, maxMB) {
  return new Promise((res, rej) => {
    if (file.size > (maxMB || 5) * 1048576) return rej(new Error('Ukuran berkas melebihi ' + (maxMB || 5) + ' MB.'));
    const r = new FileReader(); r.onload = () => res({ name: file.name, mime: file.type, data: r.result, size: file.size }); r.onerror = () => rej(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(file);
  });
}
function pickFile(accept, capture) {
  return new Promise(res => {
    const inp = $('#file-pick'); inp.value = ''; inp.accept = accept || '*/*'; if (capture) inp.setAttribute('capture', capture); else inp.removeAttribute('capture');
    inp.onchange = () => res(inp.files && inp.files[0] || null); inp.click();
  });
}

/* ---------- server ---------- */
/* ---------- cache permintaan baca (di memori) ----------
 * Panggilan baca yang sama dalam 30 detik dijawab langsung dari memori. Semua panggilan tulis
 * mengosongkan cache. Permintaan yang sedang berjalan dipakai bersama (tanpa panggilan ganda). */
const RC = new Map(), RC_TTL = 30000, READS = new Set(window.__READS__ || []), WRITES = new Set(window.__WRITES__ || []);
const stable = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
const rcClone = r => { try { return structuredClone(r); } catch (e) { return JSON.parse(JSON.stringify(r)); } };
const RC_STALE = 180000, RC_STALE_LONG = 6 * 3600 * 1000;
/* Layar utama dibuka dari data tersimpan (langsung tampil), lalu data terbaru diambil diam-diam dan layar disegarkan bila ada yang berubah. */
const SWR_NOT = new Set(['att.today']);
const RCP_OK = new Set(['dash.summary', 'emp.list', 'rec.dash', 'att.list', 'lv.all', 'lv.track', 'ktr.list', 'kpi.get', 'sp.list', 'rpt.absen', 'shift.list', 'cal.list', 'ann.admin', 'pub.list', 'lok.list', 'home.sum', 'lv.meta', 'lv.mine', 'lv.approvals', 'ann.list', 'myins.list', 'kn.mine', 'mytr.list', 'att.alerts', 'profile.edit.list', 'profile.edit.count', 'profile.get', 'audit.list', 'lv.approvals']);
let rcpT = 0;
function rcDirty() { if (!rcpT) rcpT = setTimeout(() => { rcpT = 0; rcSave(); }, 2000); }
addEventListener('pagehide', () => { try { rcSave(); } catch (e) { /* abaikan */ } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { try { rcSave(); } catch (e) { /* abaikan */ } } });
function rcSave() {
  try {
    const uid = S.boot && S.boot.user && S.boot.user.id; if (!uid) return;
    const ents = []; let size = 0;
    [...RC.entries()].sort((a, b) => b[1].t - a[1].t).forEach(([k, h]) => {
      if (!RCP_OK.has(k.split('|')[0]) || h.v === undefined) return;
      const s = JSON.stringify(h.v); if (s.length > 200000 || size + s.length > 1500000) return;
      size += s.length; ents.push({ k, t: h.t, v: h.v });
    });
    localStorage.setItem('shr_rc2', JSON.stringify({ u: uid, e: ents }));
  } catch (e) { /* kuota penuh / diblokir: abaikan */ }
}
function rcLoad(uid) {
  try {
    const o = JSON.parse(localStorage.getItem('shr_rc2') || 'null'); if (!o || o.u !== uid) return;
    o.e.forEach(x => { if (Date.now() - x.t < 24 * 3600 * 1000 && !RC.has(x.k)) RC.set(x.k, { p: Promise.resolve(x.v), t: Math.min(x.t, Date.now() - RC_TTL - 1), v: x.v }); /* dari penyimpanan = dianggap basi: tampil langsung, lalu disegarkan */ });
  } catch (e) { /* abaikan */ }
}
function cacheWipe() { try { RC.clear(); localStorage.removeItem('shr_rc2'); localStorage.removeItem('shr_bootc'); } catch (e) { /* abaikan */ } }
let swrT = 0;
function swrChanged(name) {
  clearTimeout(swrT);
  swrT = setTimeout(() => {
    if (!S.boot || !S.view) return;
    if (!viewNames().has(name) || (S.touchAt || 0) > (S.viewAt || 0)) return;
    if (document.querySelector('#modal-root .scrim')) return;
    const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    go(S.view, S.params, { soft: true });
  }, 300);
}
document.addEventListener('pointerdown', () => { S.touchAt = Date.now(); }, true);
document.addEventListener('keydown', () => { S.touchAt = Date.now(); }, true);
function api(name, payload) {
  /* dibaca = langsung hilang dari beranda; daftar pengumuman diambil ulang */
  if (name === 'ann.read') { memoBaca(payload && payload.id); return rawApi(name, payload).then(r => { rcTouch('ann.tutup'); setTimeout(pollNow, 1500); return r; }); }
  if (READS.has(name)) {
    if (S.viewReads) S.viewReads.add(name);
    const k = name + '|' + stable(payload || {}), h = RC.get(k), age = h ? Date.now() - h.t : 1e12;
    if (h && age < RC_TTL) return h.p.then(rcClone);
    if (h && age < (SWR_NOT.has(name) ? RC_STALE : RC_STALE_LONG)) {
      /* basi tapi masih layak: tampil langsung, data terbaru diambil diam-diam; bila berbeda, layar yang sedang terbuka disegarkan */
      if (!h.rv) { h.rv = true; rawApi(name, payload).then(r => { if (RC.get(k) === h) { const changed = h.v === undefined || JSON.stringify(h.v) !== JSON.stringify(r); RC.set(k, { p: Promise.resolve(r), t: Date.now(), v: r }); rcDirty(); if (changed) swrChanged(name); } }, () => { h.rv = false; }); }
      return h.p.then(rcClone);
    }
    const p = rawApi(name, payload), ent = { p, t: Date.now() }; RC.set(k, ent);
    p.then(r => { ent.v = r; rcDirty(); nextPage(name, payload, r); }, () => RC.delete(k));
    return p.then(rcClone);
  }
  if (!WRITES.has(name)) return rawApi(name, payload);
  return rawApi(name, payload).then(r => { rcTouch(name); prefetchSoon(); if (name === 'ann.save') memoRefresh(); if (name === 'lv.decide' || name === 'ann.tutup') setTimeout(pollNow, 1500); return r; }, e => { rcTouch(name); throw e; });
}
/* Data yang dipakai layar yang sedang terbuka (dari daftar prefetch dan yang benar-benar diminta). */
function viewNames() {
  let n = []; try { n = (PRE[S.view] ? PRE[S.view]() : []).map(c => c[0]); } catch (e) { n = []; }
  return new Set(n.concat([...(S.viewReads || [])]));
}
/* Setelah menyimpan: data sejenis & layar ini dibuang (harus segar). Layar lain tetap tampil seketika, lalu diperbarui diam-diam. */
function rcTouch(name) {
  const ns = name.split('.')[0], mine = viewNames();
  RC.forEach((h, k) => {
    const n = k.split('|')[0];
    if (n.split('.')[0] === ns || /^(dash|home|notif)\./.test(n) || mine.has(n)) RC.delete(k);
    else { h.t = Math.min(h.t, Date.now() - RC_TTL - 1); h.rv = false; }
  });
}
/* Daftar berhalaman: halaman berikutnya diambil diam-diam, jadi klik "Berikutnya" langsung tampil. */
function nextPage(name, payload, r) {
  try {
    const pg = payload && Number(payload.page), size = r && Number(r.pageSize), tot = r && Number(r.total);
    if (!pg || !size || !tot || pg * size >= tot || pg >= 30) return;
    setTimeout(() => prefetch(name, Object.assign({}, payload, { page: pg + 1 })), 300);
  } catch (e) { /* abaikan */ }
}
const prefetch = (name, payload) => { try { return api(name, payload).catch(() => {}); } catch (e) { return Promise.resolve(); } };
function onApiResp(r, resolve, reject) {
  if (r && r.success) return resolve(r.data);
  const e = new Error((r && r.error) || 'Permintaan gagal.'); e.code = r && r.code; e.resp = r;
  if (e.code === 'LOGIN' && S.boot) { store('shr_token', null); remHide(); cacheWipe(); S.token = ''; S.boot = null; showLogin('Sesi berakhir. Silakan masuk kembali.'); }
  reject(e);
}
const netErr = (reject, err) => { const e = new Error('Koneksi bermasalah. Periksa internet Anda lalu coba lagi.'); e.code = 'NET'; e.raw = err; reject(e); };
/* Penanda "Menyimpan…" selama ada penyimpanan yang belum dijawab server. */
let kirimN = 0, kirimT = 0;
function kirimSpin(d) {
  kirimN += d;
  let el = document.getElementById('kirim-spin');
  clearTimeout(kirimT);
  if (kirimN <= 0) { kirimN = 0; if (el) el.hidden = true; return; }
  kirimT = setTimeout(() => {
    if (!el) { el = document.createElement('div'); el.id = 'kirim-spin'; el.setAttribute('role', 'status'); el.innerHTML = '<i></i><span>Menyimpan…</span>'; document.body.appendChild(el); }
    el.hidden = false;
  }, 250);
}
async function rawApi(name, payload) {
  if (!WRITES.has(name) || name === 'ann.tutup' || name === 'myins.read') return rawApiUlang(name, payload);
  kirimSpin(1);
  try { return await rawApiUlang(name, payload); } finally { kirimSpin(-1); }
}
/* "sistem sibuk/ramai" = belum ada yang ditulis: aman diulang otomatis */
async function rawApiUlang(name, payload) {
  const tk = S.token || '';
  for (let i = 0; ; i++) {
    try { return await rawApi1(name, payload); }
    catch (e) { if (e.code !== 'LOCK' || i >= 3 || (S.token || '') !== tk) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1) + Math.random() * 700)); }
  }
}
function rawApi1(name, payload) {
  /* Jawaban untuk sesi yang sudah berganti (keluar lalu masuk akun lain) dibuang: tidak boleh menimpa akun baru atau menendangnya keluar. */
  const tk = S.token || '', stale = () => (S.token || '') !== tk && name !== 'login' && name !== 'logout';
  return new Promise((resolve0, reject0) => {
    const resolve = v => { if (!stale()) resolve0(v); }, reject = e => { if (!stale()) reject0(e); };
    if (window.NEXTONE_API) {
      /* mode mandiri (dihosting di luar Google): POST JSON, text/plain agar tanpa preflight CORS */
      /* jaringan yang menggantung tidak boleh membuat layar berputar selamanya */
      const ac = window.AbortController ? new AbortController() : null, tulis = WRITES.has(name);
      const batas = ac && setTimeout(() => ac.abort(), tulis ? 330000 : 60000);
      fetch(window.NEXTONE_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ n: name, p: payload || {}, t: S.token || '' }), redirect: 'follow', signal: ac ? ac.signal : undefined })
        .then(r => r.json()).then(r => { clearTimeout(batas); if (!stale()) onApiResp(r, resolve, reject); }, err => { clearTimeout(batas); if (tulis && err && err.name === 'AbortError') { const e = new Error('Server belum menjawab. Periksa dulu apakah data sudah tersimpan sebelum mengulang.'); e.code = 'LAMA'; reject(e); } else netErr(reject, err); });
      return;
    }
    google.script.run
      .withSuccessHandler(r => { if (!stale()) onApiResp(r, resolve, reject); })
      .withFailureHandler(err => netErr(reject, err))
      .rpc(name, payload || {}, S.token || '');
  });
}
async function apiRetry(name, payload, tries) {
  for (let i = 0; ; i++) {
    try { return await api(name, payload); }
    catch (e) { if (e.code !== 'NET' || i >= (tries || 2)) throw e; await new Promise(r => setTimeout(r, 400 + Math.random() * 900)); }
  }
}
/* ---------- aksi "seketika" (optimistic) ----------
 * Tampilan langsung berubah saat diklik (baris hilang), server dikonfirmasi di belakang layar.
 * Bila server menolak/gagal, baris dikembalikan dan pesan kesalahan tampil. */
function vanish(node) {
  if (!node) return () => {};
  node.classList.add('vanish'); const t = setTimeout(() => { node.hidden = true; }, 170);
  return () => { clearTimeout(t); node.hidden = false; node.classList.remove('vanish'); };
}
async function optimistic(name, payload, o) {
  o = o || {}; const view = S.view, undo = vanish(o.node);
  try {
    const r = await api(name, payload);
    if (o.ok) o.ok(r);
    if (o.after && S.view === view) o.after(r);   /* segarkan layar hanya bila pengguna masih di sini */
    return r;
  } catch (e) {
    undo(); if (e.code !== 'LOGIN') toast(e.message || 'Gagal menyimpan, coba lagi.', 'err');
    if (o.fail) o.fail(e);
  }
}
/* ---------- simpan di latar ----------
 * Klik Simpan langsung terasa selesai; server menyusul. Bila gagal, form muncul lagi dengan isian utuh. */
let PENDING = 0;
window.addEventListener('beforeunload', e => { if (PENDING) { e.preventDefault(); e.returnValue = ''; } });
async function latar(sc, job) {
  const root = sc.parentNode; sc.remove(); PENDING++;
  let ok = false;
  try { const r = await job(); ok = r !== false && r !== undefined; }
  catch (e) { if (e.code === 'LOGIN') ok = true; else toast('Belum tersimpan: ' + (e.message || 'coba lagi'), 'err'); }
  PENDING--;
  if (!ok && S.boot) root.appendChild(sc);
}
/** Tombol simpan tanpa form popup. o: {btn, msg, ok(r), gagal(e)} */
function kirim(job, o) {
  o = o || {}; if (o.btn) { if (o.btn.disabled) return; o.btn.disabled = true; }
  if (o.msg) toast(o.msg, 'ok');
  PENDING++;
  return job().then(r => { if (o.ok) o.ok(r); }, e => { if (e.code === 'LOGIN') return; toast('Belum tersimpan: ' + (e.message || 'coba lagi'), 'err'); if (o.gagal) o.gagal(e); })
    .finally(() => { PENDING--; if (o.btn) o.btn.disabled = false; });
}
/* Penolakan server yang tidak ditangani tombol tetap diberi pesan, bukan diam saja. */
window.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && r.code && r.code !== 'LOGIN') { e.preventDefault(); toast(r.message, 'err'); } });
async function busy(btn, fn) {
  if (btn) { if (btn.disabled) return; btn.disabled = true; btn.classList.add('loading'); }
  try { return await fn(); }
  catch (e) { if (e.code !== 'LOGIN') toast(e.message || 'Terjadi kesalahan.', 'err'); return undefined; }
  finally { if (btn) { btn.disabled = false; btn.classList.remove('loading'); } }
}

/* ---------- toast & modal ---------- */
function toast(msg, type, ms) {
  const el = document.createElement('div'); el.className = 'toast ' + (type || ''); el.setAttribute('role', 'status');
  el.innerHTML = (type === 'ok' ? ic('checkc') : type === 'err' ? ic('warn') : '') + '<span>' + esc(msg) + '</span>';
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms || (type === 'err' ? 6000 : 3200));
}
function modal(o) {
  const root = $('#modal-root'), scrim = document.createElement('div'); scrim.className = 'scrim';
  scrim.innerHTML = '<div class="sheet ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><button type="button" class="mx" data-mx aria-label="Tutup" title="Tutup">&times;</button><h3>' + esc(o.title || '') + '</h3>' + (o.sub ? '<div class="h-sub" style="margin-bottom:12px">' + esc(o.sub) + '</div>' : '') +
    '<div class="mbody">' + (o.body || '') + '</div><div class="acts">' + (o.actions || []).map((a, i) => '<button class="btn ' + (a.cls || '') + '" data-i="' + i + '">' + esc(a.label) + '</button>').join('') + '</div></div>';
  const api_ = { el: scrim, body: $('.mbody', scrim), close() { if (!scrim.isConnected) return; try { scrim.dispatchEvent(new Event('remove')); } catch (e) { /* abaikan */ } scrim.remove(); } };
  /* Tutup lewat tanda silang, klik di luar kotak, atau Esc: menjalankan tombol Batal/Tutup bila ada (agar pembersihan berjalan).
     Formulir yang sedang diisi (sticky) meminta konfirmasi dulu. */
  const cancelIdx = (o.actions || []).findIndex(a => /^(batal|tutup|kembali|nanti|lewati)/i.test(a.label || ''));
  let asking = false;
  const requestClose = async () => {
    if (asking || !scrim.isConnected) return;
    if (o.sticky && $('input:not([type=hidden]):not([type=radio]):not([type=checkbox]),textarea', scrim) && !(await (asking = true, confirmDlg('Tutup tanpa menyimpan?', 'Data yang sudah diisi akan hilang.', 'Ya, tutup', true).finally(() => { asking = false; })))) return;
    if (cancelIdx >= 0 && o.actions[cancelIdx].onClick) { try { const r = await o.actions[cancelIdx].onClick(api_); if (r === false) return; } catch (e) { /* tutup saja */ } }
    api_.close();
  };
  api_.requestClose = requestClose;
  scrim.addEventListener('mousedown', e => { if (e.target === scrim) requestClose(); });
  on(scrim, 'click', '[data-mx]', () => requestClose());
  on(scrim, 'click', '[data-i]', async b => { const a = o.actions[+b.dataset.i]; if (!a.onClick) return api_.close(); if (a.latar) return latar(scrim, () => a.onClick(api_)); const r = await busy(b, () => a.onClick(api_)); if (r !== false && a.close !== false && r !== undefined) api_.close(); });
  scrim.__m = api_; root.appendChild(scrim);
  const f = $('input,select,textarea', scrim); if (f && !o.noFocus) setTimeout(() => f.focus(), 50);
  return api_;
}
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const all = document.querySelectorAll('#modal-root .scrim'); const top = all[all.length - 1]; if (top && top.__m) { e.preventDefault(); top.__m.requestClose(); } });
function confirmDlg(title, msg, ok, danger) {
  return new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    const m = modal({ title, body: '<div class="muted" style="font-size:13.5px">' + msg + '</div>', actions: [
      { label: 'Batal', onClick: () => { fin(false); return true; } },
      { label: ok || 'Ya, lanjutkan', cls: danger ? 'danger' : 'primary', onClick: () => { fin(true); return true; } }] });
    m.el.addEventListener('remove', () => fin(false));
  });
}
function promptDlg(title, label, ok, placeholder, required) {
  return new Promise(res => {
    let val = null;
    const m = modal({ title, body: '<label class="f">' + esc(label) + '</label><textarea class="in" id="pd-val" placeholder="' + esc(placeholder || '') + '"></textarea>', actions: [
      { label: 'Batal', onClick: () => { res(null); return true; } },
      { label: ok || 'Kirim', cls: 'primary', onClick: (mm) => { const v = $('#pd-val', mm.el).value.trim(); if (required && !v) { toast('Kolom ini wajib diisi.', 'err'); return false; } res(v); return true; } }] });
  });
}

/* ---------- router & shell ---------- */
const isDesk = () => !!S.boot && S.boot.user.isAdmin && !S.emp;
/* ---------- kotak statistik yang bisa diklik ---------- */
const STAT_TG = [
  [/^Karyawan (Aktif|Tetap)|^Total Karyawan/, 'emp', { status: 'aktif' }],
  [/^(Kehadiran Hari Ini|Hadir Hari Ini|Rata-rata Kehadiran)/, 'att', {}],
  [/^(Terlambat \/ Belum|Total Keterlambatan)/, 'att', { status: 'Terlambat' }],
  [/^(Persetujuan Menunggu|Menunggu Persetujuan)/, 'req', { status: 'Menunggu' }],
  [/^(Cuti Disetujui|Izin & Sakit|Koreksi Disetujui)/, 'req', { status: 'semua' }],
  [/^(Total Jam Disetujui|Estimasi Upah Lembur)/, 'lembur', { status: 'Disetujui' }, 'salary'],
  [/^(Payroll|Sinkronisasi Payroll|Total Gaji)/, 'pay', {}, 'salary'],
  [/^Sinkronisasi Sheet/, 'set', {}, 'super'],
  [/^(Lowongan Aktif|Total Pelamar|Lead Time)/, 'rec', { scroll: 'lead' }],
  [/^Permintaan Karyawan/, 'rec', { scroll: 'permintaan' }],
  [/^Karyawan Kontrak/, 'ktr', { filter: 'aktif' }], [/^Habis/, 'ktr', { filter: 'habis' }], [/^Masa Percobaan/, 'ktr', { filter: 'probation' }],
  [/^Rata-rata Skor KPI/, 'kpi', { filter: 'semua' }], [/^Mencapai Target/, 'kpi', { filter: 'baik' }], [/^Perlu Bimbingan/, 'kpi', { filter: 'bimbingan' }], [/^Progres Evaluasi/, 'kpi', { filter: 'belum' }],
  [/^SP Aktif/, 'sp', { filter: 'aktif' }], [/^Menunggu Tanda/, 'sp', { filter: 'belumttd' }], [/^Berakhir Bulan Ini/, 'sp', { filter: 'berakhir' }], [/^Total Diterbitkan/, 'sp', { filter: 'semua' }],
  [/^Hari Kerja/, 'jadwal', {}],
  [/^Aktivitas Hari Ini/, 'audit', { kat: '' }], [/^Sinkronisasi Terakhir/, 'audit', { kat: 'sync' }], [/^Perubahan Data Sensitif/, 'audit', { kat: 'pay' }], [/^Gagal/, 'audit', { kat: 'gagal' }]
];
function tg(view, params) { return ' data-tg="' + view + '"' + (params && Object.keys(params).length ? " data-tp='" + JSON.stringify(params).replace(/'/g, '&#39;') + "'" : '') + ' role="button" tabindex="0"'; }
/** Atribut klik untuk kotak berdasar judulnya. Tanpa tujuan khusus, kotak menggulir ke tabel data di halaman yang sama. */
function tgFor(label) {
  const lb = String(label).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim(), u = S.boot && S.boot.user || {};
  let m = STAT_TG.find(x => x[0].test(lb));
  if (S.view === 'lembur' && /^(Persetujuan|Menunggu)/.test(lb)) m = [0, 'lembur', { status: 'Menunggu' }];
  if (m && m[3] === 'salary' && !u.canSalary) m = null;
  if (m && m[3] === 'super' && !u.isSuper) m = null;
  if (!m) return S.view === 'dash' ? '' : tg(S.view, { scroll: '_t' });
  return tg(m[1], m[1] === S.view && !m[2].scroll && !Object.keys(m[2]).length ? { scroll: '_t' } : m[2]);
}
function jumpScroll(root, sc) { const t = sc === '_t' ? $('.tbl-wrap, .lrow, .twocol', root) : $('[data-sec="' + sc + '"]', root); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function openTg(t) {
  let p = null; try { p = t.dataset.tp ? JSON.parse(t.dataset.tp) : null; } catch (e) { p = null; }
  if (t.dataset.tg === S.view && p && p.scroll && Object.keys(p).length === 1) return jumpScroll($('#view'), p.scroll);
  go(t.dataset.tg, p);
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-tg]'); if (!t || !$('#root').contains(t)) return; const inner = e.target.closest('button,a,input,select,textarea'); if (inner && inner !== t && t.contains(inner)) return; openTg(t); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.tg) { e.preventDefault(); openTg(e.target); } });

const empDesk = () => window.innerWidth >= 981;
let _rzT = 0;
window.addEventListener('resize', () => { clearTimeout(_rzT); _rzT = setTimeout(() => { if (S.boot && S.shell === 'm' && !!S.ed !== empDesk() && VIEWS[S.view]) go(S.view, S.params); }, 150); });
function setCleanup(fn) { S.cleanup = fn; }
function go(name, params, opt) {
  if (name === 'tindakan' && !isDesk()) name = 'tindakanM';
  if (typeof badgeLihat === 'function') badgeLihat(name);
  if (S.cleanup) { try { S.cleanup(); } catch (e) { /* abaikan */ } S.cleanup = null; }
  const v = VIEWS[name]; if (!v) return;
  if (!modulOk(name)) { toast('Modul ini tidak tersedia untuk peran Anda.', 'err'); return; }
  if (v.shell === 'd' && !isDesk()) { S.emp = false; if (!S.boot.user.isAdmin) return go('home'); }
  if (v.shell === 'm' && isDesk()) S.emp = true;
  const ed = v.shell === 'm' && empDesk();
  const needShell = !$('#view') || S.shell !== v.shell || (v.shell === 'm' && !!S.edR !== ed);
  S.ed = ed; S.edR = ed; S.view = name; S.params = params || null; S.shell = v.shell;
  if (needShell) renderShell(); else updateNav();
  const soft = !!(opt && opt.soft), old = $('#view'), el = old.cloneNode(false), sy = soft ? [old.scrollTop, window.scrollY] : null; S.viewAt = Date.now(); el.className = ''; old.replaceWith(el); if (!soft) { el.scrollTop = 0; window.scrollTo(0, 0); }
  const sk = setTimeout(() => { if (S.view === name && el.isConnected && !el.firstElementChild) el.innerHTML = '<div style="padding:48px 0"><div class="skel" style="height:60px"></div></div>'; }, 80);
  S.viewReads = new Set();
  let ret;
  try { ret = v.render(el, params || {}); } catch (e) { ret = Promise.reject(e); }
    Promise.resolve(ret).then(() => { clearTimeout(sk); if (sy) { el.scrollTop = sy[0]; window.scrollTo(0, sy[1]); } }, () => clearTimeout(sk));
  if (ret && ret.catch) ret.catch(e => { if (e.code !== 'LOGIN') el.innerHTML = errorCard(e); });
  if (params && params.scroll) Promise.resolve(ret).then(() => setTimeout(() => jumpScroll(el, params.scroll), 400)).catch(() => {});
  const side = $('.side'); if (side) side.classList.remove('open');
}
function errorCard(e) {
  return '<div class="card" style="margin:16px"><div class="row">' + ic('warn', 'lg') + '<div class="grow"><b>Tidak dapat memuat</b><div class="muted" style="font-size:13px">' + esc(e.message) + '</div></div></div><button class="btn block" style="margin-top:12px" onclick="go(S.view,S.params)">Coba lagi</button></div>';
}
/* Data awal tiap layar. Diambil lebih dulu (paralel dengan bootstrap, saat kursor/jari mendekati menu, dan saat idle) supaya layar langsung terisi. */
const _per = () => todayStr().slice(0, 7), _tg = () => todayStr();
const PRE = {
  instruksi: () => [['myins.list', {}]],
  kpiSaya: () => [['kn.mine', {}]], trainSaya: () => [['mytr.list', {}]],
  dash: () => [['dash.summary', {}]],
  emp: () => [['emp.list', { q: '', dept: '', status: 'aktif', page: 1, pageSize: 10 }]],
  rec: () => [['rec.dash', {}]],
  att: () => [['att.list', { tanggal: '', q: '', status: '', page: 1, pageSize: 12 }]],
  req: () => [['lv.all', { tipe: 'cuti', status: 'semua', filter: 'semua', q: '', jenis: '', periode: _per(), page: 1 }]],
  lembur: () => [['lv.all', { tipe: 'lembur', status: 'semua', filter: 'semua', q: '', periode: _per(), page: 1 }]],
  ktr: () => [['ktr.list', { filter: 'semua', q: '', page: 1 }]],
  kpi: () => [['kpi.get', { filter: 'semua', q: '', page: 1, periode: '' }]],
  sp: () => [['sp.list', { filter: 'semua', q: '', page: 1 }]],
  lap: () => [['rpt.absen', { periode: _per(), q: '', dept: '', page: 1 }]],
  jadwal: () => [['shift.list', {}], ['cal.list', {}]],
  pengum: () => [['ann.admin', {}], ['pub.list', {}]],
  lok: () => [['lok.list', {}]],
  set: () => [['set.get', {}]], menu: () => [['menu.get', {}]], ttd: () => [['ttd.get', {}]], brand: () => [['brand.get', {}]], vendor: () => [['vendor.get', {}]],
  audit: () => [['audit.list', { q: '', kat: '', page: 1, pageSize: 12 }]],
  pay: () => [['pay.get', { periode: '' }]],
  home: () => [['att.today', {}], ['home.sum', {}]], absen: () => [['att.today', {}]],
  cuti: () => [['lv.meta', {}], ['lv.mine', {}]], slip: () => [['slip.list', {}]], profil: () => [['profile.get', {}]], ann: () => [['ann.list', {}]],
  approvals: () => [['lv.approvals', {}]],
  profilEdit: () => [['profile.edit.list', {}]]
};
function prefetchView(name) { try { (PRE[name] ? PRE[name]() : []).forEach(c => prefetch(c[0], c[1])); } catch (e) { /* abaikan */ } }
/* Isi cache SEMUA layar utama dengan satu (dua) panggilan "batch" ke server, bukan belasan panggilan terpisah.
 * Hasilnya: klik menu apa pun langsung tampil dari memori. Bila server lama belum mengenal "batch", jatuh ke cara lama (satu per satu). */
function viewQueue() {
  const u = S.boot && S.boot.user || {};
  const all = S.shell === 'd' ? ['emp', 'att', 'req', 'rec', 'lembur', 'ktr', 'kpi', 'sp', 'lap', 'jadwal', 'pengum', 'lok', 'audit'].concat(u.canSalary ? ['pay'] : []).concat(u.isAdmin ? ['profilEdit'] : []).concat(u.isSuper ? ['set', 'menu', 'ttd', 'brand'] : []) : ['home', 'cuti', 'slip', 'profil', 'ann', 'approvals'];
  return all.filter(n => PRE[n] && (VIEWS[n] || n === 'home') && modulOk(n));
}
function prefetchBatch(names) {
  const list = [], seen = new Set(), now = Date.now();
  names.forEach(n => { try { (PRE[n] ? PRE[n]() : []).forEach(c => {
    if (!READS.has(c[0])) return;
    const k = c[0] + '|' + stable(c[1] || {}), h = RC.get(k);
    if (seen.has(k) || (h && now - h.t < RC_TTL)) return;
    seen.add(k); list.push([c[0], c[1] || {}, k]);
  }); } catch (e) { /* abaikan */ } });
  if (!list.length) return Promise.resolve();
  const chunks = []; for (let i = 0; i < list.length; i += 12) chunks.push(list.slice(i, i + 12));
  return Promise.all(chunks.map(ch => rawApi('batch', { calls: ch.map(c => [c[0], c[1]]) }).then(d => {
    ((d && d.results) || []).forEach((r, i) => {
      if (!r || !r.success || !ch[i]) return;
      const k = ch[i][2], old = RC.get(k);
      RC.set(k, { p: Promise.resolve(r.data), t: Date.now(), v: r.data });
      if (old && old.v !== undefined && JSON.stringify(old.v) !== JSON.stringify(r.data)) swrChanged(ch[i][0]);
    });
    rcDirty();
  }))).catch(e => { if (e && (e.code === 'NOFN' || e.code === 'NET' || e.code === 'BAD')) S.noBatch = true; });
}
let psT = 0;
function prefetchSoon() {   /* setelah menyimpan sesuatu cache dikosongkan; isi ulang layar lain di belakang layar */
  clearTimeout(psT);
  psT = setTimeout(() => { if (!S.boot) return; const q = viewQueue().filter(n => n !== S.view); if (S.noBatch) q.slice(0, 4).forEach(prefetchView); else prefetchBatch(q); }, 1800);
}
function prefetchIdle() {
  const q = viewQueue();
  const slow = () => { const w = q.slice(); const step = () => { const n = w.shift(); if (!n) return; prefetchView(n); setTimeout(step, 600); }; setTimeout(step, 900); };
  const kick = () => setTimeout(() => { if (S.noBatch) return slow(); prefetchBatch(q).then(() => { if (S.noBatch) slow(); }); }, 400);
  if (window.requestIdleCallback) requestIdleCallback(kick, { timeout: 1500 }); else kick();
  /* kembali ke aplikasi setelah >2 menit di latar: segarkan semua diam-diam */
  let hid = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hid = Date.now(); return; }
    if (hid && Date.now() - hid > 120000 && S.boot && !S.noBatch) prefetchBatch(viewQueue());
    hid = 0;
  });
}
const NAV_MODUL = { ajuan: 'cuti', rec: 'rekrutmen', ktr: 'kontrak', ktrDet: 'kontrak', kpi: 'kpi', sp: 'sp', att: 'absensi', ba: 'berita_acara', baAdm: 'berita_acara', req: 'cuti', lembur: 'cuti', pay: 'payroll', lap: 'laporan', audit: 'laporan', jadwal: 'jadwal', absen: 'absensi', cuti: 'cuti', approvals: 'cuti', slip: 'payroll', piutang: 'piutang', jenisCuti: 'cuti', tarifLembur: 'cuti', izinJam: 'cuti', faceAdmin: 'wajah', rpt: 'laporan', instruksi: 'instruksi', instruksiAdm: 'instruksi', training: 'training', kpiSaya: 'kpisaya', trainSaya: 'trainsaya', kpiForm: 'kpisaya', kpiFormD: 'kpisaya', kpiAdm: 'kpisaya' };
const modulOk = name => { const k = NAV_MODUL[name]; if (!k) return true; const m = S.boot && S.boot.modul; return !m || m.indexOf(k) >= 0; };
function navItems() {
  const u = S.boot.user;
  if (isDesk()) {
    const hid = S.boot.menuHidden || [];
    const it = (k, ic_, lb, bd) => [k, ic_, lb, bd];
    const ok = x => !NAV_MODUL[x[0]] || (hid.indexOf(NAV_MODUL[x[0]]) < 0 && modulOk(x[0]));
    const grp = (key, icon, label, kids) => { kids = kids.filter(ok); return kids.length === 1 ? kids[0] : kids.length ? ['@', icon, label, key, kids] : null; };
    const out = [
      it('dash', 'dash', 'Dashboard'), it('tindakan', 'checkc', 'Tindakan', S.tindN || 0),
      grp('g-peg', 'users', 'Karyawan', [it('emp', 'users', 'Data Karyawan'), it('profilEdit', 'edit', 'Perubahan Profil', S.profPending || 0), it('ktr', 'badge', 'Kontrak'), it('rec', 'building', 'Rekrutmen'), it('sp', 'alert', 'Surat Peringatan')]),
      grp('g-kin', 'target', 'Kinerja', [it('kpi', 'target', 'KPI & Kinerja'), it('kpiAdm', 'target', 'Penilaian KPI'), it('training', 'badge', 'Training')]),
      grp('g-hadir', 'clock', 'Kehadiran', [it('att', 'clock', 'Monitoring Absensi'), it('lap', 'log', 'Rekap Absensi'), it('baAdm', 'file', 'Berita Acara'), it('jadwal', 'calendar', 'Jadwal & Libur'), it('faceAdmin', 'camera', 'Face Recognition')]),
      grp('g-cuti', 'calendar', 'Pengajuan', [it('req', 'file', 'Cuti & Izin', S.pending), it('lembur', 'clock', 'Lembur'), it('izinJam', 'alert', 'Telat & Pulang Cepat'), it('jenisCuti', 'badge', 'Jenis Cuti')]),
      u.canSalary ? grp('g-pay', 'wallet', 'Payroll', [it('pay', 'wallet', 'Penggajian'), it('tarifLembur', 'clock', 'Tarif Lembur'), it('piutang', 'slip', 'Piutang Karyawan')]) : null,
      it('rpt', 'log', 'Laporan'), it('instruksiAdm', 'send', 'Instruksi Harian'), it('pengum', 'megaphone', 'Pengumuman')
    ].filter(x => x && (x[0] === '@' || ok(x)));
    out.push(['-']);
    const adm_ = [];
    if (u.isAdmin || u.isSuper) adm_.push(it('lok', 'pin', 'Lokasi Kerja'));
    if (u.isSuper) adm_.push(it('set', 'sliders', 'Pengaturan Umum'), it('menu', 'menu', 'Visibilitas Menu'), it('ttd', 'badge', 'TTD Digital'), it('brand', 'image', 'Logo & Tampilan'));
    if (u.isVendor) adm_.push(it('vendor', 'shield', 'Layanan Vendor'));
    if (modulOk('audit')) adm_.push(it('audit', 'shield', 'Log Audit'));
    const g2 = grp('g-set', 'sliders', 'Pengaturan', adm_); if (g2) out.push(g2);
    return out;
  }
  if (S.ed) {
    const ed = [['home', 'home', 'Dashboard', 0], ['instruksi', 'send', 'Instruksi', S.insUnread || 0], ['absen', 'pin', 'Absensi'], ['ba', 'file', 'Berita Acara'], ['cuti', 'calendar', 'Cuti & Izin'], ['slip', 'slip', 'Slip Gaji'], ['kpiSaya', 'target', 'KPI Saya'], ['trainSaya', 'badge', 'Training Saya'], ['ann', 'megaphone', 'Pengumuman'], ['profil', 'user', 'Profil Saya']];
    if (u.canApprove) ed.push(['approvals', 'checkc', 'Persetujuan', S.pending], ['team', 'users', 'Tim Saya']);
    ed.splice(1, 0, ['tindakan', 'clock', 'Tindakan', S.tindN || 0]);
    return ed.filter(x => modulOk(x[0]));
  }
  const mob = u.canApprove ? [['home', 'home', 'Beranda'], ['absen', 'pin', 'Absen'], ['approvals', 'checkc', 'Persetujuan', S.pending], ['team', 'users', 'Tim Saya'], ['slip', 'slip', 'Slip']] : [['home', 'home', 'Beranda'], ['absen', 'pin', 'Absen'], ['cuti', 'calendar', 'Cuti'], ['slip', 'slip', 'Slip']];
  return mob.filter(x => modulOk(x[0]));
}
const NAV_ALIAS = { ajuan: 'req', profil: 'home', ann: 'home', empDetail: 'emp', empImport: 'emp', src: 'emp', quota: 'req', spNew: 'sp', kpiFormD: 'kpiAdm', ktrDet: 'ktr' };
function renderShell() {
  const u = S.boot.user, root = $('#root'), items = navItems();
  const ro = S.boot.lisensi && !S.boot.lisensi.writable ? '<div class="roflag">Mode baca saja: ' + esc(S.boot.lisensi.catatan || 'lisensi tidak aktif') + '</div>' : '';
  document.body.classList.toggle('has-m', S.shell === 'm' && !S.ed);
  if (S.shell === 'd') {
    root.innerHTML = '<div class="d-top"><button class="iconbtn" id="burger" aria-label="Menu">' + ic('menu') + '</button><div class="brandmini"><i' + brandCls() + '>' + brandMark() + '</i>' + wm('inline') + '</div></div>' +
      '<div class="d-app"><aside class="side"><div class="brand"><i' + brandCls() + '>' + brandMark() + '</i><div>' + wm() + '<small>' + esc(S.boot.cfg.nama_perusahaan) + '</small></div><button class="side-close" id="side-close" type="button" aria-label="Tutup menu">' + ic('back') + '</button></div>' +
      '<nav id="nav">' + items.map(navBtn).join('') + '</nav>' +
      '<div class="me" id="me-ph" style="cursor:pointer" title="Ubah foto profil">' + avatarHtml('sm', u.initials, u.foto) + '<div class="grow"><b style="font-size:13px;display:block">' + esc(u.nama) + '</b><small class="muted">' + esc(u.peran) + '</small></div></div>' +
      '<div class="side-foot"><button class="navi" id="to-notif" title="Notifikasi & Aplikasi" aria-label="Notifikasi & Aplikasi">' + ic('bell') + '<span>Notifikasi</span></button>' + (u.isVendor ? '' : '<button class="navi" id="to-emp" title="Tampilan karyawan">' + ic('user') + '<span>Karyawan</span></button>') + '<button class="navi" id="do-logout">' + ic('logout') + '<span>Keluar</span></button></div>' + pwBy() + '</aside>' +
      '<main class="d-main">' + ro + '<div id="view"></div></main></div>';
    $('#burger').onclick = () => $('.side').classList.toggle('open');
    $('#side-close').onclick = () => $('.side').classList.remove('open');
    if ($('#to-emp')) $('#to-emp').onclick = () => { S.emp = true; go('home'); };
    $('#to-notif').onclick = openNotifSettings;
    $('#me-ph').onclick = openPhotoDialog;
  } else if (S.ed) {
    root.innerHTML = '<div class="d-top"><button class="iconbtn" id="burger" aria-label="Menu">' + ic('menu') + '</button><div class="brandmini"><i' + brandCls() + '>' + brandMark() + '</i>' + wm('inline') + '</div></div>' +
      '<div class="d-app e-app"><aside class="side"><div class="brand"><i' + brandCls() + '>' + brandMark() + '</i><div>' + wm() + '<small>' + esc(S.boot.cfg.nama_perusahaan) + '</small></div><button class="side-close" id="side-close" type="button" aria-label="Tutup menu">' + ic('back') + '</button></div>' +
      '<nav id="nav">' + items.map(navBtn).join('') + '</nav>' +
      '<div class="me" id="me-ph" style="cursor:pointer" title="Ubah foto profil">' + avatarHtml('sm', u.initials, u.foto) + '<div class="grow"><b style="font-size:13px;display:block">' + esc(u.nama) + '</b><small class="muted">' + esc(u.jabatan || u.peran) + '</small></div></div>' +
      '<div class="side-foot"><button class="navi" id="to-notif" title="Notifikasi & Aplikasi" aria-label="Notifikasi & Aplikasi">' + ic('bell') + '<span>Notifikasi</span></button>' + (u.isAdmin ? '<button class="navi" id="to-hr" title="Tampilan HR">' + ic('users') + '<span>HR</span></button>' : '') + '<button class="navi" id="do-logout">' + ic('logout') + '<span>Keluar</span></button></div>' + pwBy() + '</aside>' +
      '<main class="d-main e-main">' + ro + '<div id="view"></div></main></div>';
    $('#burger').onclick = () => $('.side').classList.toggle('open');
    $('#side-close').onclick = () => $('.side').classList.remove('open');
    $('#to-notif').onclick = openNotifSettings; $('#me-ph').onclick = openPhotoDialog;
    const th = $('#to-hr'); if (th) th.onclick = () => { S.emp = false; go('dash'); };
  } else {
    root.innerHTML = '<div class="m-app">' + ro + '<div id="view"></div><nav class="m-nav" id="nav">' + items.map(navBtn).join('') + '</nav></div>';
  }
  on($('#nav'), 'click', '[data-nav]', b => go(b.dataset.nav));
  on($('#nav'), 'click', '[data-grp]', b => { const g = b.closest('.navgrp'), o = !g.classList.contains('open'); g.classList.toggle('open', o); b.setAttribute('aria-expanded', o); (S.navOpen = S.navOpen || {})[b.dataset.grp] = o; });
  ['pointerover', 'touchstart', 'focusin'].forEach(ev => $('#nav').addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-nav]'); if (b) prefetchView(b.dataset.nav); }, { passive: true }));
  const lo = $('#do-logout'); if (lo) lo.onclick = doLogout;
  updateNav();
  if ((u.canApprove || u.isAdmin) && !S.pendingLoaded) { S.pendingLoaded = true; refreshPending(); }
  startPoll();
  if (!S.idleDone) { S.idleDone = true; prefetchIdle(); }
}
/** Logotype merek: "next" tebal + "ONE" kecil renggang, satu baris. mode 'stack' (atas-bawah) atau 'inline'. */
const pwBy = () => '<div class="pw-by"><span>Powered by</span><img src="' + NO_LOGO + '" alt="Next One"><small style="opacity:.6">v1.1</small></div>';
const wm = mode => '<img class="wm-img' + (mode === 'inline' ? ' inl' : '') + '" src="' + NO_LOGO + '" alt="Next One">';
const wmText = t => String(t).indexOf('Next One') === 0 ? wm('inline') + esc(String(t).slice(8)) : esc(t);
function navOpen_(key) { S.navOpen = S.navOpen || {}; return !!S.navOpen[key]; }
function navBtn(it) {
  if (it[0] === '-') return '<div class="navsep"></div>';
  if (it[0] === '@') {
    const cur = NAV_ALIAS[S.view] || S.view, has = it[4].some(k => k[0] === cur), open = navOpen_(it[3]) || has, cnt = it[4].reduce((n, k) => n + (k[3] || 0), 0);
    return '<div class="navgrp' + (open ? ' open' : '') + (has ? ' has-on' : '') + '" data-g="' + it[3] + '"><button class="navi navgh" data-grp="' + it[3] + '" aria-expanded="' + open + '">' + ic(it[1]) + '<span>' + esc(it[2]) + '</span>' + (cnt ? '<span class="badge gbadge">' + cnt + '</span>' : '') + '<i class="chv">' + ic('chevd', 'sm') + '</i></button><div class="subs">' + it[4].map(k => '<button data-nav="' + k[0] + '" class="navi sub" aria-label="' + esc(k[2]) + '"><span>' + esc(k[2]) + '</span>' + (k[3] ? '<span class="badge">' + k[3] + '</span>' : '') + '</button>').join('') + '</div></div>';
  }
  return '<button data-nav="' + it[0] + '" class="' + (S.shell === 'd' || S.ed ? 'navi' : '') + '" aria-label="' + esc(it[2]) + '">' + ic(it[1]) + (S.shell === 'd' ? '<span>' + esc(it[2]) + '</span>' : '<span>' + esc(it[2]) + '</span>') +
    (it[3] ? '<span class="badge">' + it[3] + '</span>' : '') + '</button>';
}
function updateNav() {
  const v = S.view === 'tindakanM' ? 'tindakan' : S.view;
  const cur = S.ed ? (v === 'kpiForm' ? 'kpiSaya' : v) : (NAV_ALIAS[v] || v);
  $$('#nav [data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === cur));
  $$('#nav .navgrp').forEach(g => { const has = !!g.querySelector('[data-nav].on'); g.classList.toggle('has-on', has); if (has) { g.classList.add('open'); (S.navOpen = S.navOpen || {})[g.dataset.g] = true; const h = g.querySelector('.navgh'); if (h) h.setAttribute('aria-expanded', 'true'); } });
}
async function refreshPending() {
  try {
    const r = await api('lv.approvals', {}); S.pending = r.counts.semua;
    if (S.boot && S.boot.user.isAdmin) { try { S.profPending = (await api('profile.edit.count')).n || 0; } catch (e2) { /* abaikan */ } }
    const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); }
  } catch (e) { /* tidak kritis */ }
}
async function doLogout() {
  api('logout').catch(() => {}); try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) { /* abaikan */ } /* keluar langsung tampil; pencabutan token di server berjalan di belakang */
  store('shr_token', null); remHide(); cacheWipe(); S.token = ''; S.boot = null; S.emp = false; S.ed = false; S.edR = false; S.view = ''; S.params = null; S.pending = 0; S.profPending = 0; S.insUnread = 0; S.tindN = 0; S._tind = []; S.pendingLoaded = false; S.shell = ''; licLast = 0; showLogin();
}

/* ---------- login ---------- */
const NO_LOGO = 'data:image/webp;base64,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';
const NO_STACK = 'data:image/webp;base64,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';
const NO_MARK = 'data:image/webp;base64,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';
/* ---------- gambar login & header ---------- */
/* v: '' = bawaan, 'none' = dihapus, angka = unggahan superadmin (disimpan di perangkat agar tampil instan). */
const ART_NAME = { header: 'head', login: 'login' };
const artDefault = j => window.NEXTONE_API ? 'art-' + ART_NAME[j] + '.jpg' : ((window.__ART__ || {})[ART_NAME[j]] || '');
const artCache = j => { try { return JSON.parse(store('shr_art_' + j) || 'null'); } catch (e) { return null; } };
const artVer = j => j === 'login' ? ((window.__BRAND__ && window.__BRAND__.loginV !== undefined) ? window.__BRAND__.loginV : (store('shr_loginv') || '')) : ((S.boot && S.boot.cfg && S.boot.cfg.banner_v) || '');
function artSrc(j) {
  const v = artVer(j); if (v === 'none') return ''; if (!v) return artDefault(j);
  const o = artCache(j); return o && o.img ? o.img : artDefault(j);
}
const artKind = j => { const v = artVer(j); return v === 'none' ? 'none' : (v && artCache(j)) ? 'own' : 'def'; };
function heroBanner(title, sub, right, cls) {
  const k = artKind('header');
  return '<div class="hero-ban ' + k + ' ' + (cls || '') + '">' + (k === 'none' ? '' : '<img class="hb-img" alt="" src="' + esc(artSrc('header')) + '">') + '<div class="hb-t">' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '<b>' + esc(title) + '</b></div>' + (right ? '<div class="hb-r">' + right + '</div>' : '') + '</div>';
}
function paintHero() {
  const k = artKind('header');
  document.querySelectorAll('.hero-ban').forEach(h => {
    h.classList.remove('def', 'own', 'none'); h.classList.add(k);
    let i = h.querySelector('.hb-img');
    if (k === 'none') { if (i) i.remove(); return; }
    if (!i) { i = document.createElement('img'); i.className = 'hb-img'; i.alt = ''; h.prepend(i); }
    i.src = artSrc('header');
  });
}
function paintLogin() {
  const l = $('.login'); if (!l) return;
  const k = artKind('login'); l.classList.toggle('noart', k === 'none'); l.classList.toggle('own', k === 'own');
  const i = l.querySelector('.lg-art-img'); if (i && k !== 'none') i.src = artSrc('login');
}
function loadArt(j) {
  const v = artVer(j), repaint = j === 'login' ? paintLogin : paintHero;
  if (j === 'login') store('shr_loginv', v || null, true);
  if (!v || v === 'none') { store('shr_art_' + j, null); return repaint(); }
  const o = artCache(j); if (o && o.v === v) return repaint();
  api(j === 'login' ? 'art.pub' : 'banner.get').then(d => { if (!d || !d.gambar) return; store('shr_art_' + j, JSON.stringify({ v: d.v, img: d.gambar }), true); repaint(); }).catch(() => {});
}
function showLogin(msg, denied) {
  document.body.classList.remove('has-m');
  const root = $('#root');
  root.innerHTML = '<div class="login' + (artKind('login') === 'none' ? ' noart' : artKind('login') === 'own' ? ' own' : '') + '"><div class="lg-art"><img class="lg-art-img" alt="" src="' + esc(artSrc('login')) + '"><div class="lg-art-t"><span>Powered by</span><img src="' + NO_LOGO + '" alt="Next One"></div></div><div class="box"><div class="lg-head"><div class="logo-sq lg-big' + (brandLogo() ? ' has-img' : '') + '">' + brandMark() + '</div><h1 class="lg-wm" style="margin:0;line-height:1;' + (brandLogo() ? 'display:none' : '') + '"><img src="' + NO_STACK + '" alt="Next One" style="width:min(250px,80%);height:auto"></h1><div class="lg-co" id="lg-co">&nbsp;</div></div>' +
    (msg ? '<div class="banner ' + (denied ? 'red' : 'amber') + '" style="margin-bottom:12px">' + ic('warn') + '<span>' + esc(msg) + '</span></div>' : '') +
    '<form class="card" id="lg-form" autocomplete="on"><div class="field"><label class="f" for="lg-nik">No. Induk Karyawan</label><input class="in mono" id="lg-nik" autocomplete="username" value="' + esc(store('shr_nik')) + '" required></div>' +
    '<div class="field" style="position:relative"><div class="row between"><label class="f" for="lg-pw">Password</label><button type="button" class="link" id="lg-forgot" style="font-size:12px">Lupa password?</button></div>' +
    '<input class="in" id="lg-pw" type="password" autocomplete="current-password" required><button type="button" class="eye" id="lg-eye" aria-label="Tampilkan password" style="top:27px">' + ic('eye') + '</button></div>' +
    '<label class="lg-rem"><input type="checkbox" id="lg-rem"' + (store('shr_rem') !== '0' ? ' checked' : '') + '><span>Ingat sandi</span></label>' +
    '<button class="btn primary block lg" id="lg-go" type="submit">' + ic('logout') + 'Masuk</button>' +
    '</form>' +
    '<div class="lg-alt"><div class="muted" style="font-size:12.5px">Atau masuk tanpa password dengan</div><div class="lg-ics">' +
    '<button type="button" class="lg-ic" id="lg-g" data-tip="Gmail" aria-label="Masuk dengan Gmail"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg></button>' +
    '<button type="button" class="lg-ic" id="lg-m" data-tip="Email lain (email PT / non-Gmail)" aria-label="Masuk dengan email"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#475569" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></button>' +
    '</div></div>' +
    '<div class="lg-by"><span>Powered by</span><img src="' + NO_LOGO + '" alt="Next One"></div>' +
    '</div></div>';
  loadLoginBrand();
  $('#lg-m').onclick = () => emailLogin();
  $('#lg-g').onclick = () => googleLogin();
  $('#lg-eye').onclick = () => { const p = $('#lg-pw'); const h = p.type === 'password'; p.type = h ? 'text' : 'password'; ($('#lg-eye')||NUL).innerHTML = ic(h ? 'eyeoff' : 'eye'); };
  $('#lg-forgot').onclick = () => toast('Hubungi HR Admin untuk mereset password Anda.');
  $('#lg-form').onsubmit = async e => {
    e.preventDefault();
    await busy($('#lg-go'), async () => {
      const nik = $('#lg-nik').value, pw = $('#lg-pw').value, rem = $('#lg-rem').checked;
      store('shr_rem', rem ? '1' : '0', true);
      const r = await api('login', { nik: nik, password: pw });
      S.token = r.token; S.remember = rem; saveToken(r.token);
      if (rem) { store('shr_nik', nik, true); try { if (window.PasswordCredential && navigator.credentials) await navigator.credentials.store(new PasswordCredential({ id: nik, password: pw, name: nik })); } catch (e) { /* abaikan */ } }
      else store('shr_nik', null);
      await start();
    });
  };
}


/* ---------- masuk tanpa password ---------- */
async function afterLogin(r) { S.token = r.token; S.remember = true; saveToken(r.token); await start(); }

function emailLogin(hint) {
  let step = 1, email = '', tmr = 0;
  const m = modal({ title: 'Masuk dengan email', sub: hint || 'Kode 6 digit dikirim ke email Anda yang terdaftar di sistem (Gmail, email PT, atau email lain).', sticky: true,
    body: '<div id="ol-b"></div>', actions: [{ label: 'Batal', onClick: () => { clearInterval(tmr); } }] });
  const box = m.el.querySelector('#ol-b');
  const draw = () => {
    if (step === 1) {
      box.innerHTML = '<div class="field"><label class="f" for="ol-e">Email terdaftar</label><input class="in" id="ol-e" type="email" autocomplete="email" inputmode="email" placeholder="nama@perusahaan.com" value="' + esc(email) + '"></div><button class="btn primary block" id="ol-send">Kirim kode</button>';
      const go = () => busy(box.querySelector('#ol-send'), async () => {
        email = box.querySelector('#ol-e').value.trim();
        const r = await api('auth.otpRequest', { email }); step = 2; draw();
        if (r && r.demoKode) toast('Mode demo: kode Anda ' + r.demoKode, 'ok');
      });
      box.querySelector('#ol-send').onclick = go; box.querySelector('#ol-e').onkeydown = e => { if (e.key === 'Enter') go(); };
      setTimeout(() => { const i = box.querySelector('#ol-e'); if (i) i.focus(); }, 50);
    } else {
      box.innerHTML = '<div class="muted" style="font-size:13px;margin-bottom:10px">Jika <b>' + esc(email) + '</b> terdaftar, kode sudah dikirim. Berlaku 10 menit; cek juga folder Spam.</div><div class="field"><label class="f" for="ol-c">Kode 6 digit</label><input class="in mono" id="ol-c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" style="letter-spacing:.3em;font-size:20px;text-align:center"></div><button class="btn primary block" id="ol-ok">Masuk</button><div class="row between" style="margin-top:10px"><button class="link" id="ol-back" type="button" style="font-size:12.5px">Ganti email</button><button class="link" id="ol-re" type="button" style="font-size:12.5px" disabled></button></div>';
      let left = 45; const re = box.querySelector('#ol-re'), tick = () => { re.disabled = left > 0; re.textContent = left > 0 ? 'Kirim ulang (' + left + ')' : 'Kirim ulang kode'; if (left > 0) left--; };
      clearInterval(tmr); tick(); tmr = setInterval(() => { if (!document.body.contains(box)) { clearInterval(tmr); return; } tick(); }, 1000);
      const go = () => busy(box.querySelector('#ol-ok'), async () => {
        const r = await api('auth.otpVerify', { email, kode: box.querySelector('#ol-c').value }); clearInterval(tmr); m.close(); await afterLogin(r, true);
      });
      box.querySelector('#ol-ok').onclick = go; box.querySelector('#ol-c').onkeydown = e => { if (e.key === 'Enter') go(); };
      box.querySelector('#ol-back').onclick = () => { step = 1; clearInterval(tmr); draw(); };
      re.onclick = () => busy(re, async () => { const r = await api('auth.otpRequest', { email }); left = 45; toast('Kode baru dikirim.', 'ok'); if (r && r.demoKode) toast('Mode demo: kode Anda ' + r.demoKode, 'ok'); });
      setTimeout(() => { const i = box.querySelector('#ol-c'); if (i) i.focus(); }, 50);
    }
  };
  draw();
}

function googleLogin() {
  const cid = window.__GCID__ || '';
  const viaEmail = m => emailLogin(m || 'Kode 6 digit dikirim ke Gmail Anda yang terdaftar di sistem.');
  if (!cid) { viaEmail(); return; }
  const done = async resp => { try { const r = await api('auth.google', { credential: resp }); await afterLogin(r, true); } catch (e) { toast(e.message || 'Masuk dengan Google gagal.', 'err'); } };
  const direct = () => {
    const run = () => {
      try {
        google.accounts.id.initialize({ client_id: cid, callback: r => done(r.credential), cancel_on_tap_outside: false });
        google.accounts.id.prompt(n => { if ((n.isNotDisplayed && n.isNotDisplayed()) || (n.isSkippedMoment && n.isSkippedMoment())) viaEmail('Pilihan akun Google tidak bisa ditampilkan di sini. Gunakan kode yang dikirim ke Gmail Anda.'); });
      } catch (e) { viaEmail(); }
    };
    if (window.google && google.accounts && google.accounts.id) return run();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = run; s.onerror = () => viaEmail('Google tidak dapat dijangkau. Gunakan kode yang dikirim ke Gmail Anda.');
    document.head.appendChild(s);
  };
  /* Dalam pembungkus aplikasi (PWA) pilihan akun Google ditampilkan oleh pembungkus (alamat web stabil), lalu kredensial diteruskan ke sini. */
  if (window.parent !== window) {
    let acked = false, to = 0;
    const onMsg = e => {
      const d = e.data; if (e.source !== window.parent || !d || d.t !== 'nextone-g') return;
      if (d.ack) { acked = true; clearTimeout(to); return; }
      window.removeEventListener('message', onMsg);
      if (d.credential) done(d.credential); else viaEmail('Login Google dibatalkan. Anda bisa memakai kode yang dikirim ke Gmail.');
    };
    window.addEventListener('message', onMsg);
    to = setTimeout(() => { if (!acked) { window.removeEventListener('message', onMsg); direct(); } }, 1200);
    try { window.parent.postMessage({ t: 'nextone-g-req', cid }, '*'); } catch (e) { clearTimeout(to); window.removeEventListener('message', onMsg); direct(); }
    return;
  }
  direct();
}

function bootSave() { try { localStorage.setItem('shr_bootc', JSON.stringify({ t: Date.now(), k: String(S.token).slice(-14), b: S.boot })); } catch (e) { /* abaikan */ } }
function bootLoad() {
  try { const o = JSON.parse(localStorage.getItem('shr_bootc') || 'null'); if (o && o.b && o.k === String(S.token).slice(-14) && Date.now() - o.t < 30 * 86400000) return o.b; } catch (e) { /* abaikan */ }
  return null;
}
function applyBoot(b) {
  S.boot = b;
  if (b.newToken) { S.token = b.newToken; saveToken(b.newToken); delete b.newToken; }
  bootSave();
}
function openFirst() {
  const page = window.__PAGE__ || '', u = S.boot.user;
  if (page === 'nilai') { const n = (S.boot.nilai || [])[0]; if (n) setTimeout(() => nilaiDlg(n.id), 300); else api('nilai.pending').then(l => { S.boot.nilai = l; if (l[0]) nilaiDlg(l[0].id); }).catch(() => {}); }
  const map = { persetujuan: u.isAdmin ? 'req' : (u.canApprove ? 'approvals' : 'home'), slip: 'slip', cuti: 'cuti', payroll: u.canSalary ? 'pay' : 'home', absen: 'absen' };
  window.__PAGE__ = '';
  let first = map[page] || (u.isAdmin ? 'dash' : 'home');
  if (first === 'cuti' && u.canApprove) first = 'home';
  go(first);
}
/* Perubahan paket/menu dari penjual: cek tiap ±30 dtk saat aplikasi terlihat (dan saat dibuka kembali); menu langsung menyesuaikan tanpa muat ulang. */
let licBusy = false, licLast = 0;
async function licPoll(force) {
  if (licBusy || !S.boot || !S.token || document.visibilityState === 'hidden') return;
  if (!force && Date.now() - licLast < 25000) return;
  licBusy = true; licLast = Date.now();
  try {
    const r = await rawApi('lic.sync');
    if (!r || !S.boot) return;
    const before = JSON.stringify([S.boot.modul, S.boot.menuHidden, S.boot.lisensi]);
    S.boot.modul = r.modul; S.boot.menuHidden = r.menuHidden; S.boot.lisensi = Object.assign({}, S.boot.lisensi, r.lisensi);
    if (JSON.stringify([S.boot.modul, S.boot.menuHidden, S.boot.lisensi]) === before) return;
    bootSave();
    const nowOk = modulOk(S.view) && !((NAV_MODUL[S.view] && (S.boot.menuHidden || []).indexOf(NAV_MODUL[S.view]) >= 0));
    renderShell();
    if (nowOk) go(S.view, S.params, { soft: true }); else { toast('Menu ini tidak lagi termasuk paket Anda.', 'ok'); go(S.boot.user.isAdmin ? 'dash' : 'home'); }
  } catch (e) { /* diam: jaringan putus atau sesi habis ditangani panggilan lain */ }
  finally { licBusy = false; }
}
function licStart() {
  if (S.licT) return; S.licT = setInterval(() => licPoll(false), 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') licPoll(false); });
  window.addEventListener('focus', () => licPoll(false));
}
async function start(cached) {
  if (cached) { S.boot = cached; rcLoad(cached.user.id); }
  else { const b = await api('bootstrap'); const prev = S.boot; RC.clear(); applyBoot(b); rcLoad(S.boot.user.id); }
  store('shr_first', S.boot.user.isAdmin ? 'dash' : 'home', true);
  S.pendingLoaded = false; S.pending = 0; S.emp = false;
  openFirst();
  loadArt('header');
  if (window.NEXTONE_API && S.boot.user.isSuper && S.boot.cfg && S.boot.cfg.app_url === '') api('set.appUrl', { url: location.origin + location.pathname }).then(r => { S.boot.cfg.app_url = r.app_url; bootSave(); }).catch(() => {});
  licStart(); setTimeout(() => licPoll(true), 4000); remInit();
  if (cached) {
    /* validasi sesi & ambil bootstrap terbaru di belakang layar */
    api('bootstrap').then(b => {
      const a = JSON.stringify(S.boot); applyBoot(b);
      memoPaint();
      if (JSON.stringify(S.boot) !== a) { const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); } }
    }).catch(e => {
      if (e.code === 'LOGIN') { store('shr_token', null); remHide(); cacheWipe(); S.token = ''; S.boot = null; showLogin('Sesi berakhir. Silakan masuk kembali.'); }
    });
  }
}

async function boot() {
  S.token = store('shr_token') || '';
  if (S.token) { const f = store('shr_first'); prefetchView(f); }
  try { const cb = S.token ? bootLoad() : null; await start(cb); }
  catch (e) {
    if (e.code === 'LOGIN') { cacheWipe(); showLogin(); }
    else if (e.code === 'DENIED') showLogin(e.message, true);
    else ($('#root')||NUL).innerHTML = '<div class="login"><div class="box">' + errorCard(e).replace('go(S.view,S.params)', 'boot()') + '</div></div>';
  }
}
/* Link Google Sheet/Drive: lewat pemilih akun agar tidak muncul "Maaf, saat ini tidak dapat membuka file" saat browser memakai banyak akun Google. */
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="https://docs.google.com/"],a[href^="https://drive.google.com/"]'); if (!a) return;
  e.preventDefault();
  if (window.__srv) { toast('Mode demo: Google Sheet contoh tidak nyata. Di aplikasi terpasang tombol ini membuka Sheet yang ditautkan.', 'ok'); return; }
  window.open('https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(a.href), '_blank', 'noopener');
}, true);
