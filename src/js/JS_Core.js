
const NUL = {}; /* penampung aman bila elemen sudah tidak ada (callback async setelah pindah halaman) */
/* =====================================================================
 * JS_Core — ikon, util, panggilan server, router, shell, login.
 * Navigasi antar layar murni sisi klien (tanpa muat ulang halaman).
 * Setiap panggilan server: tombol dinonaktifkan, ada handler sukses DAN gagal.
 * ===================================================================== */
const S = { token: '', boot: null, view: '', params: null, emp: false, pending: 0, cleanup: null, remember: false };
const VIEWS = {};

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  slip: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/>',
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
const RCP_OK = new Set(['dash.summary', 'emp.list', 'rec.dash', 'att.list', 'lv.all', 'ktr.list', 'kpi.get', 'sp.list', 'rpt.absen', 'shift.list', 'cal.list', 'ann.admin', 'pub.list', 'lok.list', 'home.sum', 'lv.meta', 'lv.mine', 'lv.approvals', 'ann.list', 'myins.list', 'kn.mine', 'mytr.list']);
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
    let mine = false; try { mine = (PRE[S.view] ? PRE[S.view]() : []).some(c => c[0] === name); } catch (e) { mine = false; }
    if (!mine || (S.touchAt || 0) > (S.viewAt || 0)) return;
    if (document.querySelector('#modal-root .scrim')) return;
    const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    go(S.view, S.params, { soft: true });
  }, 300);
}
document.addEventListener('pointerdown', () => { S.touchAt = Date.now(); }, true);
document.addEventListener('keydown', () => { S.touchAt = Date.now(); }, true);
function api(name, payload) {
  if (READS.has(name)) {
    const k = name + '|' + stable(payload || {}), h = RC.get(k), age = h ? Date.now() - h.t : 1e12;
    if (h && age < RC_TTL) return h.p.then(rcClone);
    if (h && age < (SWR_NOT.has(name) ? RC_STALE : RC_STALE_LONG)) {
      /* basi tapi masih layak: tampil langsung, data terbaru diambil diam-diam; bila berbeda, layar yang sedang terbuka disegarkan */
      if (!h.rv) { h.rv = true; rawApi(name, payload).then(r => { if (RC.get(k) === h) { const changed = h.v === undefined || JSON.stringify(h.v) !== JSON.stringify(r); RC.set(k, { p: Promise.resolve(r), t: Date.now(), v: r }); rcDirty(); if (changed) swrChanged(name); } }, () => { h.rv = false; }); }
      return h.p.then(rcClone);
    }
    const p = rawApi(name, payload), ent = { p, t: Date.now() }; RC.set(k, ent);
    p.then(r => { ent.v = r; rcDirty(); }, () => RC.delete(k));
    return p.then(rcClone);
  }
  if (!WRITES.has(name)) return rawApi(name, payload);
  return rawApi(name, payload).then(r => { RC.clear(); return r; }, e => { RC.clear(); throw e; });
}
const prefetch = (name, payload) => { try { return api(name, payload).catch(() => {}); } catch (e) { return Promise.resolve(); } };
function onApiResp(r, resolve, reject) {
  if (r && r.success) return resolve(r.data);
  const e = new Error((r && r.error) || 'Permintaan gagal.'); e.code = r && r.code; e.resp = r;
  if (e.code === 'LOGIN' && S.boot) { store('shr_token', null); cacheWipe(); S.token = ''; S.boot = null; showLogin('Sesi berakhir. Silakan masuk kembali.'); }
  reject(e);
}
const netErr = (reject, err) => { const e = new Error('Koneksi bermasalah. Periksa internet Anda lalu coba lagi.'); e.code = 'NET'; e.raw = err; reject(e); };
function rawApi(name, payload) {
  /* Jawaban untuk sesi yang sudah berganti (keluar lalu masuk akun lain) dibuang: tidak boleh menimpa akun baru atau menendangnya keluar. */
  const tk = S.token || '', stale = () => (S.token || '') !== tk && name !== 'login' && name !== 'logout';
  return new Promise((resolve0, reject0) => {
    const resolve = v => { if (!stale()) resolve0(v); }, reject = e => { if (!stale()) reject0(e); };
    if (window.NEXTONE_API) {
      /* mode mandiri (dihosting di luar Google): POST JSON, text/plain agar tanpa preflight CORS */
      fetch(window.NEXTONE_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ n: name, p: payload || {}, t: S.token || '' }), redirect: 'follow' })
        .then(r => r.json()).then(r => { if (!stale()) onApiResp(r, resolve, reject); }, err => netErr(reject, err));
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
  scrim.innerHTML = '<div class="sheet ' + (o.wide ? 'wide' : '') + '" role="dialog" aria-modal="true"><h3>' + esc(o.title || '') + '</h3>' + (o.sub ? '<div class="h-sub" style="margin-bottom:12px">' + esc(o.sub) + '</div>' : '') +
    '<div class="mbody">' + (o.body || '') + '</div><div class="acts">' + (o.actions || []).map((a, i) => '<button class="btn ' + (a.cls || '') + '" data-i="' + i + '">' + esc(a.label) + '</button>').join('') + '</div></div>';
  const api_ = { el: scrim, body: $('.mbody', scrim), close() { scrim.remove(); } };
  scrim.addEventListener('mousedown', e => { if (e.target === scrim && !o.sticky) api_.close(); });
  on(scrim, 'click', '[data-i]', async b => { const a = o.actions[+b.dataset.i]; if (!a.onClick) return api_.close(); const r = await busy(b, () => a.onClick(api_)); if (r !== false && a.close !== false && r !== undefined) api_.close(); });
  root.appendChild(scrim);
  const f = $('input,select,textarea', scrim); if (f && !o.noFocus) setTimeout(() => f.focus(), 50);
  return api_;
}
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
  const sk = setTimeout(() => { if (S.view === name && el.isConnected && !el.firstElementChild) el.innerHTML = '<div style="padding:6px 0"><div class="skel" style="height:70px;margin:0 0 14px"></div><div class="skel" style="height:44px;margin:10px 0"></div><div class="skel" style="height:44px;margin:10px 0"></div><div class="skel" style="height:44px;margin:10px 0"></div></div>'; }, 80);
  const ret = v.render(el, params || {});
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
  approvals: () => [['lv.approvals', {}]]
};
function prefetchView(name) { try { (PRE[name] ? PRE[name]() : []).forEach(c => prefetch(c[0], c[1])); } catch (e) { /* abaikan */ } }
function prefetchIdle() {
  const u = S.boot && S.boot.user || {};
  const all = S.shell === 'd' ? ['emp', 'att', 'req', 'rec', 'lembur', 'ktr', 'kpi', 'sp', 'lap', 'jadwal', 'pengum', 'lok', 'audit'].concat(u.canSalary ? ['pay'] : []).concat(u.isSuper ? ['set', 'menu', 'ttd', 'brand'] : []) : ['cuti', 'slip', 'profil', 'ann', 'approvals'];
  const q = all.filter(n => PRE[n] && VIEWS[n] && modulOk(n));
  const step = () => { const n = q.shift(); if (!n) return; prefetchView(n); setTimeout(step, 600); };
  const kick = () => setTimeout(step, 900);
  if (window.requestIdleCallback) requestIdleCallback(kick, { timeout: 3000 }); else kick();
}
const NAV_MODUL = { rec: 'rekrutmen', ktr: 'kontrak', kpi: 'kpi', sp: 'sp', att: 'absensi', req: 'cuti', lembur: 'cuti', pay: 'payroll', lap: 'laporan', audit: 'laporan', jadwal: 'jadwal', absen: 'absensi', cuti: 'cuti', approvals: 'cuti', slip: 'payroll', piutang: 'piutang', jenisCuti: 'cuti', tarifLembur: 'cuti', izinJam: 'cuti', faceAdmin: 'wajah', rpt: 'laporan', instruksi: 'instruksi', instruksiAdm: 'instruksi', training: 'training', kpiSaya: 'kpisaya', trainSaya: 'trainsaya', kpiForm: 'kpisaya', kpiFormD: 'kpisaya', kpiAdm: 'kpisaya' };
const modulOk = name => { const k = NAV_MODUL[name]; if (!k) return true; const m = S.boot && S.boot.modul; return !m || m.indexOf(k) >= 0; };
function navItems() {
  const u = S.boot.user;
  if (isDesk()) {
    const hid = S.boot.menuHidden || [];
    const it = (k, ic_, lb, bd) => [k, ic_, lb, bd];
    const ok = x => !NAV_MODUL[x[0]] || (hid.indexOf(NAV_MODUL[x[0]]) < 0 && modulOk(x[0]));
    const grp = (key, icon, label, kids) => { kids = kids.filter(ok); return kids.length === 1 ? kids[0] : kids.length ? ['@', icon, label, key, kids] : null; };
    const out = [
      it('dash', 'dash', 'Dashboard'),
      grp('g-peg', 'users', 'Kepegawaian', [it('emp', 'users', 'Data Karyawan'), it('rec', 'building', 'Rekrutmen'), it('ktr', 'badge', 'Monitoring Kontrak'), it('kpi', 'target', 'KPI & Kinerja'), it('kpiAdm', 'target', 'Penilaian KPI'), it('training', 'badge', 'Training'), it('sp', 'alert', 'Surat Peringatan')]),
      grp('g-hadir', 'clock', 'Kehadiran', [it('att', 'clock', 'Monitoring Absensi'), it('jadwal', 'calendar', 'Jadwal & Hari Libur'), it('faceAdmin', 'camera', 'Face Recognition'), it('jenisCuti', 'badge', 'Jenis Cuti'), it('req', 'file', 'Pengajuan Izin/Cuti', S.pending),
        u.canSalary ? it('tarifLembur', 'wallet', 'Tarif Lembur') : null, it('lembur', 'clock', 'Pengajuan Lembur'), it('izinJam', 'alert', 'Izin Terlambat & Pulang Cepat'), it('lap', 'log', 'Rekap Absensi')].filter(Boolean)),
      u.canSalary ? grp('g-pay', 'wallet', 'Payroll', [it('pay', 'wallet', 'Payroll'), it('piutang', 'slip', 'Piutang Karyawan')]) : null,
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
    const ed = [['home', 'home', 'Dashboard', 0], ['instruksi', 'send', 'Instruksi', S.insUnread || 0], ['absen', 'pin', 'Absensi'], ['cuti', 'calendar', 'Cuti & Izin'], ['slip', 'slip', 'Slip Gaji'], ['kpiSaya', 'target', 'KPI Saya'], ['trainSaya', 'badge', 'Training Saya'], ['ann', 'megaphone', 'Pengumuman'], ['profil', 'user', 'Profil Saya']];
    if (u.canApprove) ed.push(['approvals', 'checkc', 'Persetujuan', S.pending], ['team', 'users', 'Tim Saya']);
    return ed.filter(x => modulOk(x[0]));
  }
  const mob = u.canApprove ? [['home', 'home', 'Beranda'], ['absen', 'pin', 'Absen'], ['approvals', 'checkc', 'Persetujuan', S.pending], ['team', 'users', 'Tim Saya'], ['slip', 'slip', 'Slip']] : [['home', 'home', 'Beranda'], ['absen', 'pin', 'Absen'], ['cuti', 'calendar', 'Cuti'], ['slip', 'slip', 'Slip']];
  return mob.filter(x => modulOk(x[0]));
}
const NAV_ALIAS = { profil: 'home', ann: 'home', empDetail: 'emp', empImport: 'emp', src: 'emp', quota: 'req', spNew: 'sp', kpiFormD: 'kpiAdm' };
function renderShell() {
  const u = S.boot.user, root = $('#root'), items = navItems();
  const ro = S.boot.lisensi && !S.boot.lisensi.writable ? '<div class="roflag">Mode baca saja: ' + esc(S.boot.lisensi.catatan || 'lisensi tidak aktif') + '</div>' : '';
  document.body.classList.toggle('has-m', S.shell === 'm' && !S.ed);
  if (S.shell === 'd') {
    root.innerHTML = '<div class="d-top"><button class="iconbtn" id="burger" aria-label="Menu">' + ic('menu') + '</button>' + wm('inline') + '</div>' +
      '<div class="d-app"><aside class="side"><div class="brand"><i' + brandCls() + '>' + brandMark() + '</i><div>' + wm() + '<small>' + esc(S.boot.cfg.nama_perusahaan) + '</small></div><button class="side-close" id="side-close" type="button" aria-label="Tutup menu">' + ic('back') + '</button></div>' +
      '<nav id="nav">' + items.map(navBtn).join('') + '</nav>' +
      '<div class="me" id="me-ph" style="cursor:pointer" title="Ubah foto profil">' + avatarHtml('sm', u.initials, u.foto) + '<div class="grow"><b style="font-size:13px;display:block">' + esc(u.nama) + '</b><small class="muted">' + esc(u.peran) + '</small></div></div>' +
      '<button class="navi" id="to-notif" style="margin-top:8px">' + ic('bell') + 'Notifikasi & Aplikasi</button>' + (u.isVendor ? '' : '<button class="navi" id="to-emp">' + ic('user') + 'Tampilan karyawan</button>') + '<button class="navi" id="do-logout">' + ic('logout') + 'Keluar</button></aside>' +
      '<main class="d-main">' + ro + '<div id="view"></div></main></div>';
    $('#burger').onclick = () => $('.side').classList.toggle('open');
    $('#side-close').onclick = () => $('.side').classList.remove('open');
    if ($('#to-emp')) $('#to-emp').onclick = () => { S.emp = true; go('home'); };
    $('#to-notif').onclick = openNotifSettings;
    $('#me-ph').onclick = openPhotoDialog;
  } else if (S.ed) {
    root.innerHTML = '<div class="d-top"><button class="iconbtn" id="burger" aria-label="Menu">' + ic('menu') + '</button>' + wm('inline') + '</div>' +
      '<div class="d-app e-app"><aside class="side"><div class="brand"><i' + brandCls() + '>' + brandMark() + '</i><div>' + wm() + '<small>' + esc(S.boot.cfg.nama_perusahaan) + '</small></div><button class="side-close" id="side-close" type="button" aria-label="Tutup menu">' + ic('back') + '</button></div>' +
      '<nav id="nav">' + items.map(navBtn).join('') + '</nav>' +
      '<div class="me" id="me-ph" style="cursor:pointer" title="Ubah foto profil">' + avatarHtml('sm', u.initials, u.foto) + '<div class="grow"><b style="font-size:13px;display:block">' + esc(u.nama) + '</b><small class="muted">' + esc(u.jabatan || u.peran) + '</small></div></div>' +
      '<button class="navi" id="to-notif" style="margin-top:8px">' + ic('bell') + 'Notifikasi & Aplikasi</button>' + (u.isAdmin ? '<button class="navi" id="to-hr">' + ic('users') + 'Tampilan HR</button>' : '') + '<button class="navi" id="do-logout">' + ic('logout') + 'Keluar</button></aside>' +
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
  if ((u.canApprove) && !S.pendingLoaded) { S.pendingLoaded = true; refreshPending(); }
  startPoll();
  if (!S.idleDone) { S.idleDone = true; prefetchIdle(); }
}
/** Logotype merek: "next" tebal + "ONE" kecil renggang, satu baris. mode 'stack' (atas-bawah) atau 'inline'. */
const wm = mode => '<span class="wm' + (mode === 'inline' ? ' inl' : '') + '"><span class="wm1">next</span><span class="wm2">ONE</span></span>';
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
  const cur = S.ed ? (S.view === 'kpiForm' ? 'kpiSaya' : S.view) : (NAV_ALIAS[S.view] || S.view);
  $$('#nav [data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === cur));
  $$('#nav .navgrp').forEach(g => { const has = !!g.querySelector('[data-nav].on'); g.classList.toggle('has-on', has); if (has) { g.classList.add('open'); (S.navOpen = S.navOpen || {})[g.dataset.g] = true; const h = g.querySelector('.navgh'); if (h) h.setAttribute('aria-expanded', 'true'); } });
}
async function refreshPending() {
  try {
    const r = await api('lv.approvals', {}); S.pending = r.counts.semua;
    const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); }
  } catch (e) { /* tidak kritis */ }
}
async function doLogout() {
  api('logout').catch(() => {}); /* keluar langsung tampil; pencabutan token di server berjalan di belakang */
  store('shr_token', null); cacheWipe(); S.token = ''; S.boot = null; S.emp = false; S.ed = false; S.edR = false; S.view = ''; S.params = null; S.pending = 0; S.insUnread = 0; S.pendingLoaded = false; S.shell = ''; licLast = 0; showLogin();
}

/* ---------- login ---------- */
function showLogin(msg, denied) {
  document.body.classList.remove('has-m');
  const root = $('#root');
  root.innerHTML = '<div class="login"><div class="box"><div style="text-align:center;margin-bottom:22px"><div class="logo-sq' + (brandLogo() ? ' has-img' : '') + '">' + brandMark() + '</div><h1 style="margin:0;line-height:1">' + wm() + '</h1><div class="muted" id="lg-co">&nbsp;</div></div>' +
    (msg ? '<div class="banner ' + (denied ? 'red' : 'amber') + '" style="margin-bottom:12px">' + ic('warn') + '<span>' + esc(msg) + '</span></div>' : '') +
    '<form class="card" id="lg-form" autocomplete="on"><div class="field"><label class="f" for="lg-nik">No. Induk Karyawan</label><input class="in mono" id="lg-nik" autocomplete="username" required></div>' +
    '<div class="field" style="position:relative"><div class="row between"><label class="f" for="lg-pw">Password</label><button type="button" class="link" id="lg-forgot" style="font-size:12px">Lupa password?</button></div>' +
    '<input class="in" id="lg-pw" type="password" autocomplete="current-password" required><button type="button" class="eye" id="lg-eye" aria-label="Tampilkan password" style="top:27px">' + ic('eye') + '</button></div>' +
    '<button class="btn primary block lg" id="lg-go" type="submit">' + ic('logout') + 'Masuk</button>' +
    '</form>' +
    '<div class="lg-alt"><div class="muted" style="font-size:12.5px">Atau masuk tanpa password dengan</div><div class="lg-ics">' +
    '<button type="button" class="lg-ic" id="lg-g" data-tip="Gmail" aria-label="Masuk dengan Gmail"><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg></button>' +
    '<button type="button" class="lg-ic" id="lg-m" data-tip="Email lain (email PT / non-Gmail)" aria-label="Masuk dengan email"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#475569" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg></button>' +
    '</div></div>' +
    '</div></div>';
  loadLoginBrand();
  $('#lg-m').onclick = () => emailLogin();
  $('#lg-g').onclick = () => googleLogin();
  $('#lg-eye').onclick = () => { const p = $('#lg-pw'); const h = p.type === 'password'; p.type = h ? 'text' : 'password'; ($('#lg-eye')||NUL).innerHTML = ic(h ? 'eyeoff' : 'eye'); };
  $('#lg-forgot').onclick = () => toast('Hubungi HR Admin untuk mereset password Anda.');
  $('#lg-form').onsubmit = async e => {
    e.preventDefault();
    await busy($('#lg-go'), async () => {
      const r = await api('login', { nik: $('#lg-nik').value, password: $('#lg-pw').value });
      S.token = r.token; S.remember = true; store('shr_token', r.token, true);
      await start();
    });
  };
}


/* ---------- masuk tanpa password ---------- */
async function afterLogin(r) { S.token = r.token; S.remember = true; store('shr_token', r.token, true); await start(); }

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
  if (b.newToken) { S.token = b.newToken; store('shr_token', b.newToken, true); delete b.newToken; }
  bootSave();
}
function openFirst() {
  const page = window.__PAGE__ || '', u = S.boot.user;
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
  licStart(); setTimeout(() => licPoll(true), 4000);
  if (cached) {
    /* validasi sesi & ambil bootstrap terbaru di belakang layar */
    api('bootstrap').then(b => {
      const a = JSON.stringify(S.boot); applyBoot(b);
      if (JSON.stringify(S.boot) !== a) { const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); } }
    }).catch(e => {
      if (e.code === 'LOGIN') { store('shr_token', null); cacheWipe(); S.token = ''; S.boot = null; showLogin('Sesi berakhir. Silakan masuk kembali.'); }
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
