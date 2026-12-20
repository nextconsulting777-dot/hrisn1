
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
/* Sesi: permanen bila 'Ingat sandi' dicentang, hanya selama tab/aplikasi terbuka bila tidak. */
function saveToken(t) { const keep = store('shr_rem') !== '0'; store('shr_token', null); store('shr_token', t, keep); }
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
const NO_LOGO = 'data:image/webp;base64,UklGRjQVAABXRUJQVlA4WAoAAAAQAAAAKwEARwAAQUxQSIEIAAABoIVt2yFHeqsnY+6Obaw1WNu2bSsa27Zt27ayNpLl2J5MOun3oOr//q8qlaQPI2ICEKpNEwe1vR3x0ReO0535djxkEs1T4x+plHaNd5SivGI8wwH6WoyMc/xkcTKeEQGOWDCeAWB/3CQSAbZZfBe/cBwHeNniy/iF9wEZ4p1lRDfGPVAty3Q34peF4HgAHfeRPDIMcUwH4sLVyqKgfufgTb/+svTz2j4BVV4bPrNtE48Ce/npNP/9hi8NNtN71W0Ftx6U/3mR3gRK1+cnBhzYmbZr5660tOO984Cfad1U6WlaRgvlH3bQvBNwQm4/Fe/QqLCb4hjJY/mHRYJFobeBquXthlBzYL5hiWBJ2D1P3a9tnrtA3XzD0ryD2jeKKnxL7W4Frc/V/jU4QDL192g4juPlRHKfI5Y5bgCOEwEcAEtkABwnrM6q8WEBjTEFauTNcwRzPEL7Zuqf9ALwv0G1ukZRU4Lhksfe+ejVu6r6UvaOd7v179HqsUY2JRz/SntNN8Q4Ldzm+cBXTK+q5ZA1Fe6jsByA+kty6H2ip1bl4Udpzl51i6AQUkhmR93kNZKryGg0mpMTIwkc4/l9lO47febsKXYMKfqZ5eHAs1BCGVxJxmQkIwr3SooCyyj/TOPSnbQ9cK8BwHkKsyR7KHwdoO7EcHrcF37kErej/UEo3iBBRVqvsxtKccxFrhSUlnCi6WUKlwOI6vQLp1/9oRUV52m0IGOuGLNuoOIumwzqXihjwIcSNjNQCgDU7R9KlelzB4sHNe7zQ32w7DzVixrwjYRewyXP+9A3lIb6RYuvNZALeKkkg/onTY5oiqsChdvhQ/9QyvStn6gkFWeqNJXEdH4WdKKfYwx4Q8KbAaRJHD96h9G99N+RdNC4wS/t+obStDyaLWMdA9IkUeB2Ct+Au7DS1DDaGIAJkoMKZ6Dawubb/q367bDoZlgm6lYCQCRR9JWpkIR9sEfwIwBEUGzvwZ83kzHD2R2/pWdknGkdRgxiKdO1VByq01z2QzW4K/4i+tYrgdImMO4TsKoBz0o4icISLuMmesc4EKGdFIiFphkaNXWainbD/J2EXqmS62FOkAw0Yb1EmgjxVwZyXHj9bxeLKbCagYp74B+kolIeXwtWQtpR8BfgeEGSY8qA2QHwg2AqAMdxnPC5nMFc4/Wqxtv+jRK1l9T3oLC2CAKWhvkRgbCswP2jYArgIJRHKJw7psEGHt9oJPh3maiW5DLXpYYYsyE/zBxDMwEW2X0Jyx/yACoOaKzyvasiFZfDP4gjkmtdzxtIHsuk8ByFr0pglQ7b7wSTEdIPa7TAIQ3eAKC9xv0BQ5agqStZop4susumXN7ztQZwu8pPAM5qQLu52gVBC1fPALQRYYDsPfgwMaQuouJIAL9r8EZcR8WRgcsU3OjqE4Bk2euCGIm8p5PGFQBuUfkbszQqqLUIwM2ubgFoIypNeT+7r0PvoML/cP+swfcOKvyCwJ23+VKy53Q08/z58xcuZGVlZ2dHs6PRaFZWNl8UpVvw8lyR8MK4ZVM/rCBrNnFUJa+HhyUJXmn/8WdfpHzZ9UrBFVRM8bhcRfW1XPeoIYd/I4Af0jbTKi0I/ek9R5RKZnhtI70c4DS9RwkWasB7Z0CQ6+oZSAaB9pNtdgbgD5KbJ20leVzyBsk2HrOYI/ieZ4ctWDR/x/0CKm4zNAnGklx1iwuSR/3bZYqZeIfFNsEkrdnkbLi7kd8LXiXJGq4ZjAm+4VpYfqzxoAGbA9E8BNYI9kjKLV00d/as2bMXLPxhAOB4PU5Vi02CiUp1yQ3w7kveLTrEk67ppOAHfm3zqwbMtYNwBrnqNo/XBGwv+I/CcXDgTd1lshWCo0qjyOIGkN+ZXiOvI7sBmCb6mVss6lNxnAArAtAud93uAQn7ehX9k1KYFwoySkn4pGiQgD89eNXlV95fy2Yvj8A8jTS9QSKFrCUC8BvTUL5anTqmQRpXSS4OQKXckCm4zauNhDnjn7//lUUU9zHdReGj+FjCBMnTEu/pNuQWwWdkcRHIw8AMUTq9IwYqnoF4lm/fwM/mAbjdC1GJJswUpgNIl+yUlLYbY7dN8AVZQlIGzcgemCXKIKMkD8H7bo1UWXXf3vWlhdoFwW2Gy3251TRF0gBANQnfFuBHSSxGcqTNHh4TjCFhfNOFcSQSRX9xFcRbNArLMM8v5Iqo4BYDXvehNYxXUzgb7g4SlhQ8JPEcbdOfrGAid5veIMsCiHJhF1E614iKU3E1LAv5NM2f5mrZGvhAbRDM5ySFPbBPki7AGpuxNiXJbwzdyBtMb5LlAFxLt2ib6HONB2wwwZ9L/WlGoUWO4FYB7lf6CObBFCbBu6qEnQT42WK8DXqQqzw6k5sgKgsAYywyOEe0VyEK6wq+/I/cdrsERVcppNeHuTGFJ2BuK2ETAcbLJlphFcnlw+bFyAMQvkte7EKmzdmRCxbP33i3qyEVh9lhjh9tfXHwoCRB4KA4hc+IgCabLP55BMYIilDaVIC/JKyGiAFVZks22CGV3uMhbUs28rhGRuNo10yNCgpF/SjpC1BlQLuWrVq3bt26Wy/AESC1c0pycnJSUnLfqhaA8+q0H86QjGUs/LQGhBFcOjj10w/fe/+DD95v+TSkpbu0TExMTExKTGwztqkEQJ1H3k1p26FDmxGPKABvjV884ePSEF8xYVgpD7w3tifgAHCAlOFdO3ft2mnENS4q/gTNKXppKEi/pvGSSoLejfkAJw9J04BuT61/EM4OAAdOUHKvE7zSVJyihByl60Iqv9pJo7LWNTqTUKDOUhgL9Xc0tqJA3YL26fDxRbu1KFjPtNsNX2v+bZGMgnVh2h56G34/ust0ZFAEBexLVowaOnjggH59+/Tu3r3re5ciiEUebjVkSNunqqLgDQBWUDggjAwAAHA3AJ0BKiwBSAA+MRaJQyIhIRNpnowgAwS0BuQcQAMqJ2n7X12lfuu/jn+UPy+Vv+0/gr8l+V0OR2Ffs/7T+ZfzO/0v+l9kv6Q9gD9TP956VXqk/ar1Afrp/xv8J7sv+1/Xb3D/r7+t3+A+QD+W/3jrIv3F9gT+Qf3z0zv2z+Cj+vf7n9sPgP/YL/4fu98AHoAcLf/XPQ50vyaMgpz6fYObliaNDlQ6g36w9bH0K/1mQruLJIxMtqrjZzflbNqi2Jt2+XArurbtQydp6I1KMyNlyKJfKPOxFZJr9pt2eSpI2MrBe/0DqDAHqygPGRk4P5ynDLM17YiWbP6m8enuozQNLjxpLzY7FsrE8hQyzgwtdlL9xR+GQGBLBju8HNpnLYdfnlXjPKMVxq4Y1MC+CJYg6cdqND9SrFa20jvLyP51kwnyHJ1fJ9HUiJSEMhsJTlEKo2+mDqA4rqJw/sj6onkSke0nYg5q94F6RugshICj9mjllI6parfp3mva2FFSAw4BaU1juMRNom/gfT6D2BzxQknfBUjREX8t3AROQnjCg6L4GQDaQRj/UjN7Snuh0BzszldBpyyslgT74rj0P2wrC17IAP7wE4Pf8iZZx+CJnuLMIY1GR9HG0B0FkhrHsdWOkEm1uZZ6g9xdlSULnmVi9u5Re/sU8bzRRfssXpLFJQPOyX/O/+DVx+Q9V+3xHLs/qMTiFMfmhRNWO+/80jnzxEEfPDYfRHlkMwTlY4TCZ+YwaioL6Q7/WZ6oyfE4Ed2wbMzq4CcfCBqXpUX/49xOT6MZBplcmb+jvttWGeLLHnCDVrEPJNcbNtX6sXKzfWCU6bGDrlkW2bYBknjjJFIC9WvAAAAM3uT6hQA66JnJvpwvbrXynilf7p8AsUxRkqEaO2E5ypYZqr1ZeD4zeYz9eN5yvoSUWK5Qa/v/H0qDvqtTgVA76UXoRpdAzuypObIBTJ8nhbrcQJD8WKnuOk/5Ea78kiAv+q+Yw45N9VH0d3tGw51EBZaQNlrV74kRvrT2xtAPHjOTS0I4We5+0D+tKPfXfvcauSrDleBlhu8aaMx3B9lx0M6ApOfDjCKjpvCzWV7JSwFY53dmdJQ6m34jz6C4Lu+pJW4SFpRFjRf9/9MU/39ReAV49mwp0MBGp0+9lIlcW6G2+06y9RQ06mmZHb1SSG1Kv+RcZB2kLrwcXTcQi8NZ3iEClJColu+X10b3sj84n4L+p2g/026ih5/F8Wn1e0E2+DE1n2iz//isTR/gAS21g1GG39MvKu/wMMqThz2Qy9pBJwUFJqzr0pNshFvNsxSOfXuCcTgO19GHsXMmhlocLuvkPQ07JdTG24eeu03uKgZTdCKeK5YYklCnecT6eOV52XQNvkVjWLRNHg2+WJzRRqc9y+oWRcQ61dr/+pZGlHDPvDDEMvfkm1umgU2GgHR+rv5O+HIcsrqcFf5L/cyfCAwMiFp8C6z1ACS+Vz9Ezc3V5AenC3X9d7gEdgP3PdblG5g0bTAXXPSze1WixXr2Vmk9qsmVSSHJ7UHGhClKYuiuR4PmEwBY220v7w9ckMc6ZZXQTMf3wCBX15n57kHuPYIFBUvxkk+jciG1nf5epU8lEQyPwarXku7/qJCkiq6vhVt2XWfhcGtt9u/u+Mxyk/277CiJDpjUbKlCsCGCDc/lqMHmDhfP5xq/9Q1zaH5/Q3W/RY1h1WMLRhiX3Wh61NvNoamAKaLDFWGRorJy9lxR5QcflIRNoF63dHtwVt28nKmV3+qAAbB/3zRJQoX9gNHNmSzSzmXfNhFWZeHJVBZ29Y/P+sHb6XWjxW4N8E44hCyQXmv/tbWnvKSbsYZ78Elg5MyWAA+jg5KQOX8fS0+AQNH5IIndtCLxwBcUpW5B3ycm+BbGSA034duSlmdJAjZRZ8H3St9pK/2amRWqu3qL4dWG/kW1cfWNeNnlZmqwF84jNE2bCE5GC6L+KH5wkVBNhijGzaLy1R50ttYt2/hd/Biy7Prqx/x1Ovb94PInBVFth7XEX/751Kym6xG8Sg1NRcy7QOVUQwpzRpW467qoUoTk5nmbFk+qrH9a+44Ca5jkmC9ugLlctrFxOG8Rpic6lBNwaoqlb6H0n2aC1eHM2QwqiP6+qTCGPj7opVBS7wh3g/nxT68xCsr5merBnrHilji/+tz0YBv4dffpXSkXCTk+M1H9ZRxiaLFznGsdMUfojAaCVL+cNwQ6JrqEEL3cMuc4JIXliKkMfjvW4ggvIkKO4UxSo4AwJQuOWOXVNCwPcigCUWcy2S6Yw9KOiRN2ntJD3oK3KoSfqxUPZ1rSFge9r3LG1k5C/TrKgXKZ1MpgEhf+ldrE7EBHJwmSdUDOmVOSwRM4ZRJJAWJ5cRBUy03pNnCXBMP8ppGSFxyjNCLXZuEmRsE12HQF7fWqb304wiTOkOi3+4o6VE8eUKE8pYRoUnz2tvQWQ1m4+6kmm5ZLoRdKjubU28crdmPjoeJJT/NR8j6u0EoWHZ+VSaif4PzbMn1CXUgdAQyvuuVfyd/9Tv/+3xOFsnDuSk5zA2W0dudryd9HXPy2onbqo2OoTecATv/43pSU0XepOwUW923Py4ek9zn1j5OCYjSeMP/eqxpw1xAatjgkwZtq305gn9j/TxJQpGuSS8S2c2HPplwy0rzWaSwU5v41OWots0KlB/Uu7r9LM/JnuTWYb9SrmdhvSTcKU3uEVpnC0rQ4ocqTIRYV6QSqqPsTxLRzPR8hXKfJqGxAfN64scZ29NSRb9F14a4nupDkbwxu81ayUAgeHe96SSy1I53EfpYqmFIUkMC098ESsqHhVccw5AKRuAB252CdeBAzQ3sRg+kbHjwBIA61gAcS3fxYnN+tjCK3ocZiuqtichh1n/RPPELuK3nh4J93fd4rbqRJ+le/avr0HDaDbUo4VB3yne+svJlhDlJeCZF3ibqBB1BhVX8ejBlB7dN7mBeGfaTpMZqO7huIJO6tfDOAu02Damf/zoP/xNWf/Sjt6WMj/m6nno1D3+8L7HX7L3Nn3Z58Eh9zpf98luc0gn7/g/KdDVjK3HekauXe9zm/F0LUBOUUUcj0hVq7aWIRA9XYj+rqXbLpSmAyqEBrRok9hjPKt2IAJVu/f91gNBn6epQiTVSYaZjkH7JxAHg/SAE9JF0/sWZlM8fUNlCn5h+ppowmsYd3jdT7PVlyNkRunymGXI1W8V8qTqqbuOIiNF5n+PXgKJhK/UfqiYFl1/uItw5qht3EcJqB983MMImcHyhNxKSn82+b38hSGfg9RJDc4nYQfC85NT5WMVpqeXo/D00i/uMAOrVDkoVdEEYKjpj0ttu8YXVXoJkwf5F/4GshhDtcDcGMXFK3nhlNErI7DUADOoQRl6bdC4e0z9Mg6Ng/nX7KoplaIIiW7j7MCkUkJ2/XriQOtD9HTko5TOnsuslSlJU58W3vjGSN8+a6JfDywQK15/XexhF5yz5H8uxkvxcmwTjf6GY4n8kwjcCEWUatJvyF1n5AgMYbXSNj1Irbn8sYNarF+Snqpyf5ukdh/fP/uvsokedsv49eG96Tp4H2ouHQJz+OwykmfJniy9oiZojs4RFwVnFQi3jRNjn/9NjbOoZ1HSkD0xqWpg07Zu0UbxSWimoBDimT8O02pZd4JHeQZm9kjrNLKJH5eYcjZDDyaReWKeZKZ/FcNx55YylTr64Ve2pfryXyInpklWahqwE7Y1zOZynuDzxHzTmejturL0rg/dhxUPvOZUBR5fSy+jKTnQRcG4e9OVQ6/ILSlPHLtWCXswmirBQ6bIlvA4aNEZWy8zBSWapE1NavwQLqaT94gJuCCKhG/+7gGhQRy4Z8GTzHt45OWTpIdx9dVxoWDCxG7b0lxgLf070Q46Hd+IBYbgfEKl/mKR9zT2KJdzpT1VH+gE/rJKU606P4QrY+IR8H3lEOqjhzfh+w8+/hO4ZeycF3b4g1fGh1LXp3vZ34QYtaf7Y8k21Ap6OI2fXyYFyaVGlCzlrUcSaAr0v906uOv1wSenk4b+ge/UBi8QEJnjl0mwO3s/vXHbMxREclPVtsT8VebqytrK5bwXh85fxqncA+auU5QhdfjkdKR3375tyi7ACE5uOmL/rtsnthlbvN70BBlALDkbi9WEq7IIM9ltE57zaDQbdlQA0/BPZPGo+n47aJ4cofXdbqvWHRhvwTiFPm45r/79AyIUe6RisZPv9lv/+svK79omTb2PPSMptCyIMOU34Xb4AAAAC1ZAFKrVvw2IQWEIf40MvwAAAAAAAAAAAA';
const NO_STACK = 'data:image/webp;base64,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';
function showLogin(msg, denied) {
  document.body.classList.remove('has-m');
  const root = $('#root');
  root.innerHTML = '<div class="login"><div class="box"><div class="lg-head"><div class="logo-sq lg-big' + (brandLogo() ? ' has-img' : '') + '">' + brandMark() + '</div><h1 class="lg-wm" style="margin:0;line-height:1;' + (brandLogo() ? 'display:none' : '') + '"><img src="' + NO_STACK + '" alt="Next One" style="height:170px;width:auto"></h1><div class="lg-co" id="lg-co">&nbsp;</div></div>' +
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
    '<div class="lg-by"><span>by</span><img src="' + NO_LOGO + '" alt="Next One"></div>' +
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
