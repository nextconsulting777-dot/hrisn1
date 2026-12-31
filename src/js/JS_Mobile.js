/* =====================================================================
 * JS_Mobile — layar karyawan & manajer (mobile first)
 * ===================================================================== */
function statusChip(s) {
  const m = { 'Tepat Waktu': 'mint', 'Terlambat': 'amber', 'Cuti': 'blue', 'Izin': 'blue', 'Sakit': 'blue', 'Alpa': 'red', 'Menunggu Persetujuan': 'amber', 'Menunggu': 'amber', 'Belum Konfirmasi': 'amber', 'Belum Absen': '', 'Disetujui': 'mint', 'Ditolak': 'red', 'Dikunci': 'mint', 'Dihitung': 'amber', 'Berlanjut': 'amber', 'Draft': '', 'Libur': '', 'Dibatalkan': '' };
  return '<span class="chip ' + (m[s] || '') + '">' + esc(s) + '</span>';
}
function mHeader(title, sub, opt) {
  opt = opt || {};
  return '<div class="m-top">' + (opt.back ? '<button class="backbtn" data-back aria-label="Kembali">' + ic('back') + '</button>' : '<div class="brandmini"><i' + brandCls() + '>' + brandMark() + '</i>' + (brandLogo() && !opt.brand ? '' : wmText(opt.brand || 'Next One')) + '</div>') + '<div class="grow"></div>' + (opt.right || '') + '</div>' +
    '<div class="m-head"><div class="grow"><h1>' + esc(title) + '</h1>' + (sub ? '<div class="muted" style="font-size:12.5px">' + esc(sub) + '</div>' : '') + '</div>' + (opt.badge || '') + '</div>';
}
function bindBack(el, to) { const b = $('[data-back]', el); if (b) b.onclick = () => go(to || 'home'); }

/* ---------- geolokasi & kamera ---------- */
const Geo = {
  last: null, id: null, err: null,
  start(cb) {
    this.stop();
    if (!navigator.geolocation) { this.err = 0; cb(); return; }
    this.id = navigator.geolocation.watchPosition(p => { this.last = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; this.err = null; cb(); },
      e => { this.err = e.code || 2; cb(); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  },
  stop() { if (this.id !== null && navigator.geolocation) navigator.geolocation.clearWatch(this.id); this.id = null; },
  once() {
    return new Promise((res, rej) => {
      if (this.last) return res(this.last);
      if (!navigator.geolocation) return rej(new Error('Perangkat tidak mendukung lokasi.'));
      navigator.geolocation.getCurrentPosition(p => { this.last = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; res(this.last); },
        e => rej(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk situs ini di pengaturan browser.' : 'Lokasi belum terbaca. Pastikan GPS aktif lalu coba lagi.')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 15000 });
    });
  },
  office() {
    const u = S.boot.user, l = u.lokasi, c = S.boot.cfg, L = u.lokasiSemua || [], p = this.last;
    if (L.length > 1 && p) return L.slice().sort((a, b) => (haversine(p.lat, p.lng, a.lat, a.lng) - a.radius) - (haversine(p.lat, p.lng, b.lat, b.lng) - b.radius))[0];
    return L[0] || l || { nama: 'Kantor Utama', lat: c.office_lat, lng: c.office_lng, radius: c.radius };
  },
  dist() { const o = this.office(); return this.last ? haversine(this.last.lat, this.last.lng, o.lat, o.lng) : null; }
};
function locPillHtml() {
  const o = Geo.office(), d = Geo.dist();
  if (S.boot.user.wfa) return '<span class="locpill">' + ic('pin', 'sm') + 'WFA/WFH · bebas lokasi' + (d !== null ? ' (' + (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : d + ' m') + ')' : '') + '</span>';
  if (Geo.err === 1) return '<span class="locpill bad">' + ic('pin', 'sm') + 'Izin lokasi ditolak</span>';
  if (d === null) return '<span class="locpill wait">' + ic('pin', 'sm') + 'Mencari lokasi…</span>';
  return d <= o.radius ? '<span class="locpill">' + ic('pin', 'sm') + 'Dalam radius ' + ((S.boot.user.lokasiSemua || []).length > 1 ? esc(o.nama) + ' ' : '') + '(' + d + ' m)</span>' : '<span class="locpill bad">' + ic('pin', 'sm') + 'Di luar radius (' + (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : d + ' m') + ')</span>';
}
let camWhy = '';
async function startCam(video) {
  camWhy = '';
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camWhy = 'Browser ini tidak mendukung kamera langsung (butuh koneksi HTTPS).'; return null; }
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 } }, audio: false });
    video.srcObject = stream; video.setAttribute('playsinline', ''); video.muted = true; await video.play();
    return stream;
  } catch (e) {
    camWhy = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'Izin kamera belum diberikan atau diblokir browser.' : e && e.name === 'NotFoundError' ? 'Kamera tidak ditemukan di perangkat ini.' : e && e.name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain.' : 'Kamera tidak dapat diaktifkan.';
    return null;
  }
}
function snap(video) {
  const w = Math.min(640, video.videoWidth || 640), h = Math.round(w * (video.videoHeight || 480) / (video.videoWidth || 640));
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(video, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.68);
}
async function fileToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Foto tidak dapat dibaca.')); i.src = url; });
    const sc = Math.min(1, 640 / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.68);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Beranda ---------- */
function attCardHtml() {
  const t = S.boot.today, o = S.boot.cfg, r = t.row;
  let chip = '<span class="chip">Belum absen</span>', btn = '', note = '';
  if (t.state === 'masuk') chip = statusChip(r.status);
  if (t.state === 'selesai') chip = '<span class="chip mint">Selesai</span>';
  if (t.state === 'cuti') chip = '<span class="chip blue">' + esc(r.status) + '</span>';
  if (t.state === 'belum') btn = '<button class="btn primary block lg" data-go="absen">' + ic('camera') + 'Absen Masuk</button>';
  if (t.state === 'masuk') btn = '<button class="btn primary block lg" data-go="absen">' + ic('pin') + 'Absen Pulang</button>';
  if (t.state === 'selesai') note = '<div class="reqbox" style="margin:0"><div class="t">Masuk ' + esc(r.jam_masuk) + ' · Pulang ' + esc(r.jam_pulang) + ' WIB</div></div>';
  if (t.state === 'cuti') note = '<div class="reqbox" style="margin:0"><div class="t">Hari ini tercatat ' + esc(r.status) + '.</div></div>';
  if (t.state === 'masuk') note = '<div class="reqbox" style="margin:0"><div class="t">Masuk ' + esc(r.jam_masuk) + ' WIB' + (r.menit_terlambat ? ' · terlambat ' + r.menit_terlambat + ' mnt' : '') + '</div></div>';
  const hol = t.libur ? '<div class="banner amber" style="margin-bottom:10px">' + ic('calendar', 'sm') + '<span>Hari libur: ' + esc(t.libur) + '</span></div>' : (t.akhirPekan ? '<div class="banner amber" style="margin-bottom:10px">' + ic('calendar', 'sm') + '<span>Hari ini akhir pekan.</span></div>' : '');
  return '<div class="status-row"><div class="h-title">Absensi Hari Ini</div>' + chip + '</div>' +
    '<div class="mono muted" style="font-size:12px;margin:3px 0 12px">' + esc(o.jam_masuk) + ' - ' + esc(o.jam_pulang) + ' WIB · Reguler</div>' + hol +
    (t.state === 'belum' || t.state === 'masuk' ? '<div class="status-row" style="margin-bottom:6px"><div id="home-loc">' + locPillHtml() + '</div><span class="muted" style="font-size:12px">' + esc(o.nama_perusahaan.split(' ').slice(0, 3).join(' ')) + '</span></div>' : '') +
    (t.state === 'belum' ? '<div class="row muted" style="font-size:11.5px;margin:8px 0 12px">' + ic('camera', 'sm') + 'Kamera depan siap untuk foto selfie absen</div>' : '<div style="height:8px"></div>') +
    note + (note && btn ? '<div style="height:10px"></div>' : '') + btn +
    (t.state === 'belum' || t.state === 'masuk' ? '<div class="r" style="margin-top:12px;text-align:center;font-size:12px"><span class="muted">Kendala GPS atau lupa absen? </span><button class="link" data-go="cuti" data-tab="koreksi">Ajukan koreksi</button></div>' : '');
}
/* Dashboard karyawan: tampilan HP (kartu bertumpuk + grid pintasan) dan laptop (kartu statistik + widget). */
const hmSec = x => { const m = /^(\d{1,2}):(\d{2})/.exec(x || ''); return m ? (+m[1] * 3600 + +m[2] * 60) : null; };
const fmtHMS = n => { n = Math.max(0, Math.floor(n)); return [Math.floor(n / 3600), Math.floor(n % 3600 / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':'); };
const fmtDur = n => { const h = Math.floor(n / 3600), m = Math.round(n % 3600 / 60); return h + 'j ' + String(m).padStart(2, '0') + 'm'; };
const initialsOf = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
function heroCalc() {
  const t = S.boot.today, o = S.boot.cfg, r = t.row || {}, nowS = (Date.now() / 1000 + 7 * 3600) % 86400, a = hmSec(r.jam_masuk), b = hmSec(r.jam_pulang);
  const shift = Math.max(3600, (hmSec(o.jam_pulang) || 61200) - (hmSec(o.jam_masuk) || 28800));
  let el = 0; if (t.state === 'masuk' && a != null) el = Math.max(0, nowS - a); else if (t.state === 'selesai' && a != null && b != null) el = Math.max(0, b - a);
  return { el, shift, pct: Math.min(100, Math.round(el / shift * 100)), rem: Math.max(0, shift - el) };
}
const heroRemText = (t, c) => t.state === 'masuk' ? 'sisa ' + fmtDur(c.rem) : t.state === 'selesai' ? 'selesai' : 'shift ' + fmtDur(c.shift);
function heroTick() {
  const tm = $('#h-timer'); if (!tm) return false; const t = S.boot.today, c = heroCalc();
  tm.textContent = fmtHMS(c.el); const b = $('#h-bar'); if (b) b.style.width = c.pct + '%';
  const p = $('#h-pct'); if (p) p.textContent = c.pct + '% dari ' + fmtDur(c.shift); const r = $('#h-rem'); if (r) r.textContent = heroRemText(t, c); return true;
}
function heroHtml() {
  const t = S.boot.today, o = S.boot.cfg, r = t.row || {}, c = heroCalc();
  let label = 'BELUM ABSEN', dot = 'off', btn = '<button class="hgo" data-absen>' + ic('camera', 'sm') + 'Absen Masuk</button>';
  if (t.state === 'masuk') { label = r.menit_terlambat ? 'MASUK · TERLAMBAT' : 'SUDAH MASUK'; dot = r.menit_terlambat ? 'warn' : 'on'; btn = '<button class="hgo" data-absen>' + ic('pin', 'sm') + 'Absen Pulang</button>'; }
  if (t.state === 'selesai') { label = 'SELESAI'; dot = 'on'; btn = '<span class="hdone">' + ic('check', 'sm') + 'Tercatat</span>'; }
  if (t.state === 'cuti') { label = String(r.status || 'CUTI').toUpperCase(); dot = 'blue'; btn = ''; }
  const hol = t.libur ? '<div class="hnote">' + ic('calendar', 'sm') + 'Hari libur: ' + esc(t.libur) + '</div>' : (t.akhirPekan ? '<div class="hnote">' + ic('calendar', 'sm') + 'Hari ini akhir pekan</div>' : '');
  const act = t.state === 'belum' || t.state === 'masuk';
  return '<div class="hero"><div class="ht"><span class="hchip"><i class="' + dot + '"></i>' + esc(label) + '</span><span class="hshift">Shift ' + esc(o.jam_masuk) + '–' + esc(o.jam_pulang) + '</span></div>' + hol +
    '<div class="hmid"><div><div class="hlbl">Jam kerja hari ini</div><div class="hbig" id="h-timer">' + fmtHMS(c.el) + '</div></div>' + btn + '</div>' +
    '<div class="hbar"><i id="h-bar" style="width:' + c.pct + '%"></i></div><div class="hbl"><span id="h-pct">' + c.pct + '% dari ' + fmtDur(c.shift) + '</span><span id="h-rem">' + heroRemText(t, c) + '</span></div>' +
    '<div class="hstats"><div><small>MASUK</small><b>' + esc(r.jam_masuk || '--:--') + '</b></div><div><small>' + (r.jam_pulang ? 'PULANG' : 'TARGET PULANG') + '</small><b>' + esc(r.jam_pulang || o.jam_pulang) + '</b></div><div><small>TERLAMBAT</small><b class="' + (r.menit_terlambat ? 'warn' : '') + '">' + (r.menit_terlambat ? r.menit_terlambat + ' mnt' : '—') + '</b></div></div>' +
    (act ? '<div class="hfoot"><div id="home-loc">' + locPillHtml() + '</div><button class="link" data-go="cuti" data-tab="koreksi">Ajukan koreksi</button></div>' : '') + '</div>';
}
const greetWord = () => { const h = parseInt(nowWIB().slice(0, 2), 10); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
function ringSvg(pct, size, label, sub) {
  const r = 34, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="var(--sand)" stroke-width="8"/><circle cx="40" cy="40" r="' + r + '" fill="none" stroke="var(--brand)" stroke-width="8" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 40 40)"/></svg><div class="rc"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div></div>';
}
function homeQuick() {
  const TC = { 1: 'var(--peach)', 2: 'var(--teal-bg)', 3: 'var(--amber-bg)', 4: 'var(--blue-bg)' };
  const QA = [['absen', '', 'pin', 'Absen', 1], ['tindakan', '', 'checkc', 'Tindakan', 2], ['cuti', '', 'calendar', 'Cuti', 2], ['cuti', 'lembur', 'clock', 'Lembur', 3], ['cuti', 'koreksi', 'alert', 'Koreksi', 4], ['ba', '', 'file', 'Berita Acara', 4], ['slip', '', 'slip', 'Slip Gaji', 1], ['profil', '', 'wallet', 'Piutang', 2], ['kpiSaya', '', 'target', 'KPI', 3], ['trainSaya', '', 'badge', 'Training', 4], ['instruksi', '', 'send', 'Instruksi', 1], ['ann', '', 'megaphone', 'Info', 2], ['profil', '', 'user', 'Profil', 3]];
  return '<div class="qgrid">' + QA.filter(q => (q[3] !== 'Piutang' || modulOk('piutang')) && modulOk(q[0])).map(q => '<button class="qa t' + q[4] + '" ' + (q[0] === 'absen' ? 'data-absen' : 'data-go="' + q[0] + '"') + (q[1] ? ' data-tab="' + q[1] + '"' : '') + '><i style="background:' + TC[q[4]] + '">' + ic(q[2]) + '</i><span>' + q[3] + '</span>' + (q[0] === 'tindakan' && S.tindN ? '<em>' + S.tindN + '</em>' : '') + '</button>').join('') + '</div>';
}
function homeRiwayat(sm) {
  if (!sm) return '<div class="skel" style="height:120px;margin:0"></div>';
  if (!sm.riwayat.length) return '<div class="muted" style="font-size:12.5px;padding:8px 0">Belum ada riwayat absensi.</div>';
  return sm.riwayat.slice(0, 5).map((a, i) => '<div class="mrow"><div class="dtile"><b>' + esc(a.tanggal.slice(8)) + '</b><small>' + esc(BLN[parseInt(a.tanggal.slice(5, 7), 10) - 1]) + '</small></div><div class="grow"><b style="font-size:13px">' + (a.jam_masuk ? 'Masuk ' + esc(a.jam_masuk) : esc(a.status)) + '</b><div class="muted" style="font-size:11.5px">' + (a.jam_pulang ? 'Pulang ' + esc(a.jam_pulang) + ' WIB' : a.jam_masuk ? 'Belum pulang' : '-') + (a.menit ? ' · telat ' + a.menit + ' mnt' : '') + '</div></div>' + statusChip(a.status) + '</div>').join('');
}
function homeReq(sm) {
  if (!sm) return '<div class="skel" style="height:120px;margin:0"></div>';
  if (!sm.pengajuan.length) return '<div class="muted" style="font-size:12.5px;padding:8px 0">Belum ada pengajuan.</div>';
  return sm.pengajuan.slice(0, 4).map(r => '<div class="mrow"><div class="grow"><b style="font-size:13px">' + esc(r.label) + '</b><div class="muted" style="font-size:11.5px">' + esc(fmtDate(r.mulai)) + (r.selesai && r.selesai !== r.mulai ? ' – ' + esc(fmtDate(r.selesai)) : '') + '</div></div>' + statusChip(r.status) + '</div>').join('');
}
function annIsi() {
  const an = S.boot.pengumuman, list = (an.terbaru || []).filter(a => !a.dibaca && !a.ditutup);
  return (list.length ? list.map(a => '<button type="button" class="mrow ann-row" data-hann="' + esc(a.id) + '"><span class="ic-dot">' + ic('megaphone', 'sm') + '</span><span class="grow"><b style="font-size:13px">' + esc(a.judul) + '</b></span>' + ic('chevr', 'sm') + '</button>').join('') : '<div class="muted" style="font-size:12.5px;padding:8px 0">Tidak ada pengumuman baru.</div>') +
    (an.belumDibaca ? '<div class="muted" style="font-size:11.5px;margin-top:8px">' + an.belumDibaca + ' belum dibaca</div>' : '');
}
const homeAnn = () => '<div class="ann-wrap">' + annIsi() + '</div>';
function homeSlip(sm) {
  const sl = S.boot.slip;
  return (sl ? '<div class="mrow"><span class="ic-dot">' + ic('slip', 'sm') + '</span><div class="grow"><b style="font-size:13px">Slip Gaji ' + esc(sl.label) + '</b><div class="muted" style="font-size:11.5px">Terbit ' + esc(fmtDate(sl.terbit)) + '</div></div><button class="btn sm" id="dl-slip">' + ic('download', 'sm') + 'Unduh</button></div>' : '<div class="muted" style="font-size:12.5px;padding:4px 0">Belum ada slip gaji terbit.</div>') +
    (sm && sm.piutang > 0 ? '<div class="mrow"><span class="ic-dot">' + ic('wallet', 'sm') + '</span><div class="grow"><b style="font-size:13px">Sisa Piutang</b><div class="muted" style="font-size:11.5px">Dipotong cicilan lewat payroll</div></div><b>' + esc(rp(sm.piutang)) + '</b></div>' : '');
}
function homeTrain(sm) {
  if (!sm) return '<div class="skel" style="height:80px;margin:0"></div>';
  const t = sm.training, b = t.berikut;
  return '<div class="grid2" style="gap:10px"><div class="tile"><div class="lb">Akan datang</div><div class="nm">' + t.akan + '</div></div><div class="tile"><div class="lb">Lulus</div><div class="nm">' + t.lulus + '</div></div></div>' +
    (b ? '<div class="mrow" style="margin-top:6px"><span class="ic-dot">' + ic('badge', 'sm') + '</span><div class="grow"><b style="font-size:13px">' + esc(b.judul) + '</b><div class="muted" style="font-size:11.5px">' + esc(fmtDate(b.mulai)) + '</div></div></div>' : '');
}
function homeIns(sm) {
  const x = sm && sm.instruksi && sm.instruksi.terbaru; if (!x || (!x.hariIni && x.dibaca)) return '';
  const pri = x.prioritas === 'Penting';
  return '<button class="insn ins-home' + (pri ? ' pri' : '') + '" data-go="instruksi"><div class="ins-top"><span class="ins-ic">' + ic('send', 'sm') + '</span><div class="grow"><b>Instruksi dari ' + esc(x.jabatan || 'Atasan') + '</b><small>' + esc(x.pengirim) + ' · ' + esc(x.hariIni ? 'Hari ini' : fmtDate(x.tanggal)) + '</small></div>' + (pri ? '<span class="chip red">Penting</span>' : '') + (sm.instruksi.belum ? '<span class="badge">' + sm.instruksi.belum + '</span>' : '<span class="chip mint">Dipahami</span>') + '</div>' +
    '<div class="ins-judul">' + esc(x.judul) + '</div><div class="ins-isi">' + esc(x.isi) + (x.isi.length >= 160 ? '…' : '') + '</div>' +
    '<div class="ins-from"><span class="ins-av">' + esc(initialsOf(x.pengirim)) + '</span><span class="grow">' + esc(x.pengirim) + (x.jabatan ? ' · ' + esc(x.jabatan) : '') + '</span><span class="ins-cta">Baca & balas ' + ic('chevr', 'sm') + '</span></div></button>';
}
function homeKpi(sm) {
  if (!sm) return '<div class="skel" style="height:80px;margin:0"></div>';
  const k = sm.kpiForm || {}, wait = k.menunggu ? '<button class="kn-wait" data-go="kpiSaya" data-tab="tim">' + ic('clock', 'sm') + ' ' + k.menunggu + ' formulir KPI tim menunggu persetujuan Anda</button>' : '';
  if (!k.ada) return '<div class="row" style="gap:12px;align-items:center"><div class="grow"><b>Formulir KPI ' + esc(k.tahun) + '</b><div class="muted" style="font-size:12px">Belum dibuat.</div></div><button class="btn sm primary" data-go="kpiSaya">Buat</button></div>' + wait;
  const bl = k.bulanLalu || {}, m = bl.mine, win = bl.jendela === 'buka' && k.status === 'Disetujui' ? '<button class="kn-wait mint" data-go="kpiSaya">' + ic('calendar', 'sm') + ' Pengisian KPI ' + esc(bl.label) + ' dibuka s/d ' + esc(knTgl(bl.sampai)) + '</button>' : '';
  const lalu = m ? '<div class="kn-last"><div><small>Nilai KPI ' + esc(bl.label) + '</small><b style="color:' + KN_COL(m.kriteria) + '">' + (m.skor != null ? dfmt(m.skor) : 'Belum diisi') + '</b></div>' + (m.kriteria ? '<span class="chip">' + esc(m.kriteria) + '</span>' : '') + '</div>' : '';
  const v = k.final != null ? k.final : k.A;
  return '<div class="row" style="gap:14px;align-items:center">' + ringSvg(Math.min(100, v || 0), 84, v != null ? dfmt(v) : '-', k.final != null ? 'nilai akhir' : 'sementara') + '<div class="grow"><div class="row" style="gap:8px;flex-wrap:wrap">' + knChip(k.status) + (k.kriteria ? '<b style="font-size:12px;color:' + KN_COL(k.kriteria) + '">' + esc(k.kriteria) + '</b>' : '') + '</div><div class="muted" style="font-size:12px;margin-top:4px">Periode ' + esc(k.tahun) + ' · data bulanan terisi ' + (k.isi || 0) + '%</div>' + (k.status === 'Revisi' && k.catatan ? '<div class="kn-cat" style="margin-top:6px">' + esc(k.catatan) + '</div>' : '') + '</div></div>' + lalu + win + wait;
}
function homeTrain(sm) {
  if (!sm) return '<div class="skel" style="height:80px;margin:0"></div>';
  const t = sm.training, b = t.berikut;
  return '<div class="grid2" style="gap:10px"><div class="tile"><div class="lb">Akan datang</div><div class="nm">' + t.akan + '</div></div><div class="tile"><div class="lb">Lulus</div><div class="nm">' + t.lulus + '</div></div></div>' +
    (b ? '<div class="mrow" style="margin-top:6px"><span class="ic-dot">' + ic('badge', 'sm') + '</span><div class="grow"><b style="font-size:13px">' + esc(b.judul) + '</b><div class="muted" style="font-size:11.5px">' + esc(fmtDate(b.mulai)) + '</div></div></div>' : '');
}
function homeHtml(sm) {
  // pemberitahuan tindakan tampil ringkas tepat di bawah header/memo
  const list = tindList(S.absAlert, sm, true); tindBadge(list.length);
  const m = memoWrap();
  return homeHtmlBase(sm).replace(m, () => m + tindNotif(list));
}
function homeHtmlBase(sm) {
  const B = S.boot, u = B.user, first = u.nama.split(' ')[0], t = B.today, c = B.cuti, an = B.pengumuman;
  const hello = greetWord() + ',', dt = fmtDateLong(t.tanggal);
  const wid = (title, body, link) => '<div class="card wcard"><div class="wt"><div class="h-title">' + title + '</div>' + (link ? '<button class="link" data-go="' + link[0] + '"' + (link[2] ? ' data-tab="' + link[2] + '"' : '') + '>' + link[1] + '</button>' : '') + '</div>' + body + '</div>';
  if (S.ed) {
    const pct = sm ? sm.persen : 0;
    return heroBanner(hello + ' ' + u.nama, u.jabatan + ' · ' + dt, '<button class="iconbtn" data-go="ann" aria-label="Pengumuman">' + ic('bell') + (an.belumDibaca ? '<span class="dot"></span>' : '') + '</button>', 'eh') +
      memoWrap() + '<div class="grid4 estats">' +
      '<div class="card stat hero"><div class="lb"><span>Kehadiran Bulan Ini</span></div><div class="nm">' + (sm ? pct + '%' : '-') + '</div><div class="prog"><i style="width:' + pct + '%"></i></div><div class="sb">' + (sm ? sm.hadir + ' dari ' + sm.hariLalu + ' hari kerja berjalan' : '&nbsp;') + '</div></div>' +
      '<div class="card stat" data-go="cuti" style="cursor:pointer"><div class="lb"><span>Sisa Cuti Tahunan</span>' + ic('calendar', 'sm') + '</div><div class="nm">' + (c ? c.sisa : '-') + '<small> hari</small></div><div class="sb">' + (c ? 'Jatah ' + c.jatah + ' · terpakai ' + c.terpakai : 'Tidak ada jatah cuti') + '</div></div>' +
      '<div class="card stat" data-go="cuti" style="cursor:pointer"><div class="lb"><span>Pengajuan Menunggu</span>' + ic('clock', 'sm') + '</div><div class="nm">' + (sm ? sm.menunggu : '-') + '</div><div class="sb">Menunggu persetujuan atasan</div></div>' +
      '<div class="card stat"><div class="lb"><span>Terlambat Bulan Ini</span>' + ic('alert', 'sm') + '</div><div class="nm">' + (sm ? sm.telat : '-') + '<small> kali</small></div><div class="sb">' + (sm ? sm.alpa + ' alpa · ' + sm.cuti + ' cuti/izin' : '&nbsp;') + '</div></div></div>' +
      '<div class="ew">' + homeIns(sm) +
      '<div id="att-card">' + heroHtml() + '</div>' +
      wid('Riwayat Absensi', homeRiwayat(sm), ['absen', 'Absen']) +
      wid('Pengajuan Saya', homeReq(sm) + '<div class="grid2" style="margin-top:12px"><button class="btn peach" data-go="cuti">' + ic('calendar', 'sm') + 'Ajukan Cuti</button><button class="btn" data-go="cuti" data-tab="lembur">' + ic('clock', 'sm') + 'Lembur</button></div>', ['cuti', 'Lihat']) +
      wid('Pengumuman', homeAnn(), ['ann', 'Lihat']) +
      wid('Slip Gaji & Tagihan', homeSlip(sm), ['slip', 'Lihat']) +
      (modulOk('kpiSaya') ? wid('KPI Saya', homeKpi(sm), ['kpiSaya', 'Lihat']) : '') + (modulOk('trainSaya') ? wid('Training Saya', homeTrain(sm), ['trainSaya', 'Lihat']) : '') +
      wid('Ringkasan ' + (sm ? esc(BLN_FULL[parseInt(sm.periode.slice(5, 7), 10) - 1] + ' ' + sm.periode.slice(0, 4)) : ''), '<div class="row" style="gap:16px;align-items:center">' + ringSvg(pct, 96, sm ? pct + '%' : '-', 'hadir') + '<div class="grow col" style="gap:7px;font-size:12.5px">' + (sm ? '<div class="status-row"><span class="muted">Hadir</span><b>' + sm.hadir + '</b></div><div class="status-row"><span class="muted">Terlambat</span><b>' + sm.telat + '</b></div><div class="status-row"><span class="muted">Alpa</span><b>' + sm.alpa + '</b></div><div class="status-row"><span class="muted">Hari kerja bulan ini</span><b>' + sm.hariKerja + '</b></div>' : '') + '</div></div>') +
      '</div>';
  }
  const pct = sm ? sm.persen : 0;
  const sc = (cls, icn, chip, num, lb, go) => '<button class="card sc" data-go="' + go + '"><div class="sc-top"><span class="sci ' + cls + '">' + ic(icn) + '</span>' + chip + '</div><div class="sc-n">' + num + '</div><div class="sc-l">' + lb + '</div></button>';
  return '<div class="m-top" style="padding-bottom:0"><div class="brandmini"><i' + brandCls() + '>' + brandMark() + '</i>' + wm('inline') + '</div></div>' +
    heroBanner('Semangat untuk hari ini', '', '', 'm') +
    '<div class="hhead"><button class="phbtn avbtn" id="to-prof" aria-label="Profil">' + avatarHtml('', u.initials, u.foto) + '</button><div class="grow"><div class="muted" style="font-size:12px">' + esc(hello) + '</div><b class="hname">' + esc(u.nama) + '</b></div>' +
    (u.isAdmin ? '<button class="btn sm" id="to-desk">Tampilan HR</button>' : '') + '<button class="iconbtn rnd" data-go="ann" aria-label="Pengumuman">' + ic('bell') + (an.belumDibaca ? '<span class="dot"></span>' : '') + '</button></div>' +
    '<div class="m-body">' + memoWrap() + homeIns(sm) + '<div id="att-card">' + heroHtml() + '</div>' +
    '<div class="sp2">' + sc('t1', 'calendar', '<span class="chip mint">' + (c ? 'dari ' + c.jatah : '') + '</span>', c ? c.sisa : '-', 'Sisa cuti (hari)', 'cuti') + sc('t3', 'clock', sm && sm.menunggu ? '<span class="chip amber">menunggu</span>' : '<span class="chip">aman</span>', sm ? sm.menunggu : '-', 'Pengajuan menunggu', 'cuti') + '</div>' +
    '<div class="card rate"><div class="status-row"><b>Tingkat Kehadiran</b><b class="rt">' + (sm ? pct + '%' : '-') + '</b></div><div class="rbar"><i style="width:' + pct + '%"></i></div><div class="status-row rsub"><span>' + (sm ? sm.hadir + ' hadir · ' + sm.telat + ' terlambat · ' + sm.alpa + ' alpa' : '&nbsp;') + '</span><span>Target 95%</span></div></div>' +
    '<div class="sechead"><b>Aksi Cepat</b></div>' + homeQuick() +
    (modulOk('kpiSaya') ? wid('KPI Saya', homeKpi(sm), ['kpiSaya', 'Lihat']) : '') + (modulOk('trainSaya') ? wid('Training Saya', homeTrain(sm), ['trainSaya', 'Lihat']) : '') +
    wid('Pengajuan Saya', homeReq(sm), ['cuti', 'Lihat']) +
    wid('Pengumuman Terbaru', homeAnn(), ['ann', 'Lihat']) +
    wid('Slip Gaji & Tagihan', homeSlip(sm), ['slip', 'Lihat']) + pwBy() + '</div>';
}
VIEWS.home = {
  shell: 'm',
  async render(el) {
    const t = S.boot.today;
    el.classList.add('e-home');
    let sm = null, alive = true;
    const paint = () => { el.innerHTML = homeHtml(sm); bind(); };
    const bind = () => {
      const pf = $('#to-prof', el); if (pf) pf.onclick = () => go('profil');
      const td = $('#to-desk', el); if (td) td.onclick = () => { S.emp = false; go('dash'); };
      const dl = $('#dl-slip', el); if (dl) dl.onclick = () => busy(dl, () => downloadSlip(S.boot.slip.periode));
    };
    paint();
    on(el, 'click', '[data-go]', b => go(b.dataset.go, b.dataset.tab ? { tab: b.dataset.tab } : null));
    const absLoad = () => api('att.alerts').then(a => { window.__absA = a; S.absAlert = a; if (alive && S.view === 'home' && el.isConnected) paint(); }).catch(() => {});
    absBind(el, absLoad); absLoad();
    on(el, 'click', '[data-absen]', () => openAbsen());
    // ringkasan bulan ini & status absen dari server
    api('home.sum').then(r => { sm = r; if (r.instruksi && typeof setInsUnread === 'function') setInsUnread(r.instruksi.belum); if (alive && S.view === 'home' && el.isConnected) paint(); }).catch(() => {});
    api('att.today').then(tt => { S.boot.today = tt; const k = $('#att-card'); if (k && S.view === 'home') { k.innerHTML = heroHtml(); const l = $('#home-loc'); if (l) l.innerHTML = locPillHtml(); } }).catch(() => {});
    const iv = setInterval(() => { if (S.view !== 'home' || !heroTick()) { if (S.view !== 'home') clearInterval(iv); } }, 1000);
    setCleanup(() => { alive = false; clearInterval(iv); });
    try {
      if (navigator.permissions && (t.state === 'belum' || t.state === 'masuk')) {
        const p = await navigator.permissions.query({ name: 'geolocation' });
        if (p.state === 'granted') { Geo.start(() => { const l = $('#home-loc'); if (l) l.innerHTML = locPillHtml(); }); setCleanup(() => { alive = false; clearInterval(iv); Geo.stop(); }); }
      }
    } catch (e) { /* abaikan */ }
  }
};
async function downloadSlip(periode, kid) {
  const f = await api('slip.pdf', { periode, karyawan_id: kid });
  download(f.name, f.mime, f.data); toast('Slip gaji diunduh.', 'ok');
}

/* ---------- Absen ---------- */
/** Popup absen: kamera langsung menyala di jendela pop-up (izin kamera diminta browser saat dibuka). */
function openAbsen() {
  let cleanup = null;
  const m = modal({ title: 'Absen', body: '<div id="abs-host"></div>', sticky: true, noFocus: true, actions: [{ label: 'Tutup', onClick: () => true }] });
  const orig = m.close;
  m.close = () => { if (cleanup) { try { cleanup(); } catch (e) { /* abaikan */ } cleanup = null; } orig(); if (S.view === 'home') go('home'); };
  const opt = { host: true, close: () => m.close(), done: () => m.close(), onCleanup: f => { cleanup = f; }, setTitle: t => { const h = $('h3', m.el); if (h) h.textContent = t; } };
  VIEWS.absen.render($('#abs-host', m.el), opt).catch(e => { toast(e.message || 'Tidak dapat membuka absen.', 'err'); m.close(); });
}
VIEWS.absen = {
  shell: 'm',
  async render(el, opt) {
    opt = opt && opt.host ? opt : null; const finish = () => opt ? opt.done() : go('home');
    const t = await api('att.today'); S.boot.today = t;
    const o = Geo.office(), u = S.boot.user;
    const masuk = t.state === 'belum', pulang = t.state === 'masuk';
    const title = masuk ? 'Absen Masuk' : pulang ? 'Absen Pulang' : 'Absensi';
    if (opt) { opt.setTitle(title); el.innerHTML = '<div class="m-body abs-pop" id="abs-body" style="padding:0"></div>'; }
    else el.innerHTML = mHeader(title, fmtDateLong(t.tanggal) + ' · Shift Reguler', { right: '<span class="clockchip">' + ic('clock', 'sm') + '<span class="mono" id="clk">' + nowWIB() + '</span> WIB</span>' }) +
      '<div class="m-body" id="abs-body"></div>';
    const tick = opt ? null : setInterval(() => { const c = $('#clk'); if (c) c.textContent = nowWIB(); }, 1000);
    let stream = null;
    const cleanupAbs = () => { if (tick) clearInterval(tick); Geo.stop(); if (stream) stream.getTracks().forEach(x => x.stop()); };
    if (opt) opt.onCleanup(cleanupAbs); else setCleanup(cleanupAbs);
    const body = $('#abs-body') || document.createElement('div');

    if (t.state === 'selesai' || t.state === 'cuti') {
      const r = t.row;
      body.innerHTML = '<div class="card"><div class="row" style="margin-bottom:10px">' + ic(t.state === 'cuti' ? 'calendar' : 'checkc', 'lg') + '<div class="h-title">' + (t.state === 'cuti' ? 'Hari ini ' + esc(r.status) : 'Absensi hari ini selesai') + '</div></div>' +
        (t.state === 'selesai' ? '<div class="kv"><span>Jam masuk</span><span class="mono">' + esc(r.jam_masuk) + ' WIB</span></div><div class="kv"><span>Jam pulang</span><span class="mono">' + esc(r.jam_pulang) + ' WIB</span></div><div class="kv"><span>Status</span><span>' + statusChip(r.status) + '</span></div>' : '<div class="muted">Tidak perlu absen hari ini.</div>') + '</div>' +
        '<button class="btn block" data-back2>Kembali ke Beranda</button>';
      $('[data-back2]', body).onclick = () => finish(); return;
    }

    const fOn = Face.on();
    if (fOn && !Face.enrolled()) {
      body.innerHTML = '<div class="card" style="text-align:center;padding:24px 18px"><div class="logo-sq" style="width:56px;height:56px;border-radius:50%;margin:0 auto 10px">' + ic('camera', 'lg') + '</div><div class="h-title">Daftarkan wajah Anda dulu</div><button class="btn primary block" id="fe-go">' + ic('camera', 'sm') + 'Daftarkan Wajah</button></div><button class="btn block" data-back2>Kembali ke Beranda</button>';
      $('#fe-go').onclick = () => openFaceEnroll(() => opt ? VIEWS.absen.render(el, opt) : go('absen'));
      $('[data-back2]', body).onclick = () => finish(); return;
    }
    if (fOn) Face.load().catch(() => {});
    const cam = masuk || fOn;
    let camHtml = '';
    if (cam) camHtml = '<div class="cam" id="cam"><video id="vid" autoplay playsinline muted></video><div class="face"></div><div class="tag l">' + ic('camera', 'sm') + 'Kamera depan</div><div class="tag r">Posisikan wajah di tengah</div></div>';
    body.innerHTML = camHtml +
      '<div class="card flat" style="padding:14px"><div class="status-row"><div id="abs-loc">' + locPillHtml() + '</div><span class="muted" style="font-size:12px">' + (S.boot.user.wfa ? 'Bebas lokasi' : 'Maks. ' + o.radius + ' m') + '</span></div>' +
      '<div class="status-row" style="margin-top:10px"><b style="font-size:13px">' + esc(o.nama) + '</b><span class="mono muted" style="font-size:11.5px" id="abs-coord">-</span></div></div>' +
      '<div id="abs-help"></div>' +
      '<button class="btn primary block lg" id="abs-go">' + ic(masuk ? 'camera' : 'pin') + (masuk ? (fOn ? 'Verifikasi Wajah &amp; Absen Masuk' : 'Ambil Foto &amp; Absen Masuk') : (fOn ? 'Verifikasi Wajah &amp; Absen Pulang' : 'Absen Pulang')) + '</button>' +
      '<div style="text-align:center;font-size:12px"><span class="muted">Kendala lokasi atau kamera? </span><button class="link" id="abs-fix">Ajukan koreksi</button></div>' +
      '';
    $('#abs-fix').onclick = () => { if (opt) { opt.onCleanup(() => {}); cleanupAbs(); opt.close(); } go('cuti', { tab: 'koreksi' }); };

    const refreshLoc = () => {
      const l = $('#abs-loc'); if (!l) return; l.innerHTML = locPillHtml();
      const c = $('#abs-coord'); if (c && Geo.last) c.textContent = Geo.last.lat.toFixed(4) + ', ' + Geo.last.lng.toFixed(4);
      const h = $('#abs-help');
      if (h) h.innerHTML = Geo.err === 1 ? '<div class="banner red" style="align-items:flex-start">' + ic('warn') + '<div><b>Izin lokasi ditolak.</b><ol style="margin:6px 0 0 16px;padding:0;font-size:12.5px"><li>Ketuk ikon gembok/pengaturan di sebelah alamat browser.</li><li>Ubah izin <b>Lokasi</b> menjadi <b>Izinkan</b>.</li><li>Muat ulang halaman ini.</li></ol></div></div>' : '';
    };
    Geo.start(refreshLoc);

    let useFile = false;
    if (cam) {
      const camBox = $('#cam'), liveHtml = camBox.innerHTML;
      const showOff = () => {
        useFile = false;
        camBox.innerHTML = '<div class="ph">' + ic('camera', 'lg') + '<div style="margin-top:8px;font-weight:600">Kamera belum aktif</div><div style="font-size:12px;margin:4px 0 12px;opacity:.9">' + esc(camWhy || 'Aktifkan kamera untuk foto absen.') + '</div>' +
          '<button class="btn primary" id="cam-on" type="button">' + ic('camera', 'sm') + 'Aktifkan Kamera</button><div style="margin-top:10px"><button class="link" id="cam-file" type="button" style="color:#E2E8F0">Pakai kamera bawaan HP</button></div></div>';
        $('#cam-on').onclick = async e => { const b = e.currentTarget; b.disabled = true; camBox.innerHTML = liveHtml; stream = await startCam($('#vid')); if (!stream) showOff(); };
        $('#cam-file').onclick = () => { useFile = true; camBox.innerHTML = '<div class="ph">' + ic('camera', 'lg') + '<div style="margin-top:8px;font-weight:600">Kamera bawaan HP</div><button class="link" id="cam-back" type="button" style="color:#E2E8F0">Coba kamera langsung lagi</button></div>'; $('#cam-back').onclick = () => showOff(); };
      };
      stream = await startCam($('#vid'));
      if (!stream) showOff();
    }
    const go_ = $('#abs-go');
    go_.onclick = () => busy(go_, async () => {
      let photo = '', desc = null;
      if (cam) {
        if (useFile) { const f = await pickFile('image/*', 'user'); if (!f) return; photo = await fileToJpeg(f); if (fOn) { const im = new Image(); im.src = photo; await im.decode(); desc = await Face.describe(im); } }
        else if (!stream) { toast('Aktifkan kamera dulu (tombol Aktifkan Kamera) atau pakai kamera bawaan HP.', 'err'); return; }
        else { photo = snap($('#vid')); if (fOn) desc = await Face.describe($('#vid')); }
        if (fOn && !desc) { toast('Wajah tidak terdeteksi. Hadap kamera dan tambah cahaya, lalu coba lagi.', 'err'); return; }
        if (!masuk) photo = '';
      }
      const pos = await Geo.once();
      const payload = { lat: pos.lat, lng: pos.lng, photo };
      if (desc) payload.desc = desc;
      const r = await apiRetry(masuk ? 'att.in' : 'att.out', payload);
      S.boot.today = await api('att.today');
      Geo.stop(); if (stream) stream.getTracks().forEach(x => x.stop());
      body.innerHTML = '<div class="card" style="text-align:center;padding:26px 18px"><div class="logo-sq" style="background:var(--teal);width:60px;height:60px;border-radius:50%;box-shadow:none">' + ic('check', 'lg') + '</div>' +
        '<div class="h-title" style="font-size:19px">' + (masuk ? 'Absen masuk tercatat' : 'Absen pulang tercatat') + '</div><div class="bigstat mono" style="margin:10px 0 4px">' + esc(r.jam) + '</div><div class="muted" style="font-size:12px">WIB · waktu server</div>' +
        '<div style="margin:14px 0 4px" class="row wrap" style="justify-content:center">' + (masuk ? statusChip(r.status) : '') + '<span class="chip">' + ic('pin', 'sm') + r.jarak + ' m dari kantor</span></div>' +
        (r.menit_terlambat ? '<div class="muted" style="font-size:12.5px;margin-top:6px">Terlambat ' + r.menit_terlambat + ' menit</div>' : '') +
        (r.luar ? '<div class="banner amber" style="margin-top:12px;text-align:left">' + ic('warn') + '<span>Anda absen di luar radius kantor. Absensi menunggu persetujuan atasan.</span></div>' : '') +
        (r.fotoGagal ? '<div class="banner amber" style="margin-top:12px;text-align:left">' + ic('warn') + '<span>Absen tersimpan, tetapi foto gagal diunggah.</span></div>' : '') +
        (r.durasi_menit !== undefined ? '<div class="muted" style="font-size:12.5px;margin-top:6px">Durasi kerja ' + Math.floor(r.durasi_menit / 60) + ' jam ' + (r.durasi_menit % 60) + ' menit</div>' : '') +
        '</div><button class="btn primary block" id="abs-done">Selesai</button>';
      $('#abs-done').onclick = () => finish();
      toast(masuk ? 'Absen masuk berhasil.' : 'Absen pulang berhasil.', 'ok');
    });
  }
};

/* ---------- Cuti / Lembur / Koreksi ---------- */
VIEWS.cuti = {
  shell: 'm',
  async render(el, params) {
    const u = S.boot.user, today = S.boot.today.tanggal;
    let tab = (params && params.tab) || 'cuti', meta = await api('lv.meta'), lamp = null, est = null;
    el.innerHTML = mHeader('Ajukan Pengajuan', u.nama + ' · ' + u.jabatan, { back: true }) + '<div class="m-body"><div class="seg" id="tabs"></div><div id="form"></div><div class="card" id="hist"><div class="skel" style="height:80px"></div></div></div>';
    bindBack(el, 'home');
    const tabs = [['cuti', 'calendar', 'Cuti & Izin'], ['lembur', 'clock', 'Lembur'], ['koreksi', 'refresh', 'Permintaan']];
    function drawTabs() { ($('#tabs')||NUL).innerHTML = tabs.map(t => '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + ic(t[1], 'sm') + t[2] + '</button>').join(''); }
    on($('#tabs'), 'click', '[data-tab]', b => { tab = b.dataset.tab; lamp = null; drawTabs(); drawForm(); });
    const cutiTahunan = () => meta.jenis.find(j => j.potong && j.saldo);
    function drawForm() {
      const f = $('#form') || document.createElement('div');
      if (tab === 'cuti') {
        const ct = cutiTahunan(), first = meta.jenis[0];
        f.innerHTML = (ct ? '<div class="banner mint" style="margin-bottom:12px">' + ic('calendar') + '<div><b>Sisa Cuti Tahunan: ' + ct.saldo.sisa + ' Hari</b></div></div>' : '') +
          '<div class="card"><div class="field"><label class="f" for="c-jenis">Jenis Cuti / Izin</label><select class="in" id="c-jenis">' + meta.jenis.map(j => '<option value="' + j.id + '">' + esc(j.nama) + '</option>').join('') + '</select></div>' +
          '<div class="grid2"><div class="field"><label class="f" for="c-mulai">Tanggal Mulai</label><input class="in" type="date" id="c-mulai" value="' + today + '"></div><div class="field"><label class="f" for="c-selesai">Tanggal Selesai</label><input class="in" type="date" id="c-selesai" value="' + today + '"></div></div>' +
          '<div class="grid2" id="c-jam"><div class="field"><label class="f" for="c-jm">Jam Mulai Izin</label><input class="in" type="time" id="c-jm" value="14:00"></div><div class="field"><label class="f" for="c-js">Jam Kembali / Pulang</label><input class="in" type="time" id="c-js" value="17:00"></div></div>' +
          '<div class="row between" style="background:var(--sand);border-radius:12px;padding:10px 12px;margin-bottom:12px"><span class="muted" style="font-size:12.5px">Estimasi durasi</span><b class="mono" id="c-est">-</b></div>' +
          '<div class="field"><label class="f" for="c-alasan">Alasan Pengajuan</label><textarea class="in" id="c-alasan" placeholder="Tulis alasan singkat"></textarea></div>' +
          '<div class="field"><label class="f">Lampiran Bukti / Surat Dokter <span id="c-lamp-req" class="muted" style="font-weight:400">(Opsional)</span></label><button type="button" class="dash-btn" id="c-lamp">' + ic('clip') + '<span id="c-lamp-t">Pilih foto atau PDF (maks. 5 MB)</span></button></div>' +
          '<button class="btn primary block lg" id="c-send">' + ic('send') + 'Kirim Pengajuan</button><div class="muted" style="text-align:center;font-size:11.5px;margin-top:8px">Akan diteruskan ke atasan langsung: <b>' + esc(meta.approver) + '</b></div></div>';
        const sel = () => meta.jenis.find(j => j.id === (($('#c-jenis') || {}).value)) || {};
        const sync = () => {
          const j = sel(); if (!$('#c-jam')) return; $('#c-jam').classList.toggle('hide', !(j.kategori === 'izin' || j.pakaiJam));
          $('#c-lamp-req').textContent = j.lampiran ? '(Wajib)' : '(Opsional)';
          if (j.pakaiJam || $('#c-selesai').value < $('#c-mulai').value) { if (j.pakaiJam) $('#c-selesai').value = $('#c-mulai').value; }
          $('#c-selesai').disabled = !!j.pakaiJam; recalc();
        };
        const recalc = debounce(async () => {
          const j = sel(), e = $('#c-est'); if (!e) return; e.textContent = '…';
          try {
            const r = await api('lv.preview', { jenis_id: j.id, mulai: $('#c-mulai').value, selesai: $('#c-selesai').value }); est = r;
            if (r.error) { e.innerHTML = '<span style="color:var(--red);font-family:Outfit,system-ui,sans-serif;font-size:12px;font-weight:500">' + esc(r.error) + '</span>'; }
            else e.textContent = r.pakaiJam ? 'Izin per jam' : r.hari + ' Hari Kerja' + (r.sisaSetelah !== undefined ? ' · sisa ' + r.sisaSetelah : '');
          } catch (x) { e.textContent = '-'; }
        }, 250);
        $('#c-jenis').onchange = sync; $('#c-mulai').onchange = () => { if ($('#c-selesai').value < $('#c-mulai').value || sel().pakaiJam) $('#c-selesai').value = $('#c-mulai').value; recalc(); }; $('#c-selesai').onchange = recalc; sync();
        $('#c-lamp').onclick = async () => { const fl = await pickFile('image/*,application/pdf'); if (!fl) return; try { lamp = await readFile(fl, 5); $('#c-lamp-t').textContent = lamp.name + ' · ' + kb(lamp.size); } catch (x) { toast(x.message, 'err'); } };
        $('#c-send').onclick = e => { const j = sel(), p = { kind: 'cuti', jenis_id: j.id, mulai: $('#c-mulai').value, selesai: $('#c-selesai').value, jam_mulai: $('#c-jam').classList.contains('hide') ? '' : $('#c-jm').value, jam_selesai: $('#c-jam').classList.contains('hide') ? '' : $('#c-js').value, alasan: $('#c-alasan').value, lampiran: lamp }; kirim(() => api('lv.submit', p), { btn: e.currentTarget, ok: r => { toast('Pengajuan terkirim ke ' + r.approver + '.', 'ok'); lamp = null; refreshAll(); } }); };
      } else if (tab === 'lembur') {
        f.innerHTML = '<div class="card"><div class="field"><label class="f" for="l-tgl">Tanggal Lembur</label><input class="in" type="date" id="l-tgl" value="' + today + '"></div>' +
          '<div class="grid2"><div class="field"><label class="f" for="l-jm">Jam Mulai</label><input class="in" type="time" id="l-jm" value="17:00"></div><div class="field"><label class="f" for="l-js">Jam Selesai</label><input class="in" type="time" id="l-js" value="19:00"></div></div>' +
          '<div class="row between" style="background:var(--sand);border-radius:12px;padding:10px 12px;margin-bottom:12px"><span class="muted" style="font-size:12.5px">Estimasi durasi</span><b class="mono" id="l-est">2 jam</b></div>' +
          '<div class="field"><label class="f" for="l-alasan">Alasan Lembur</label><textarea class="in" id="l-alasan" placeholder="Pekerjaan yang diselesaikan"></textarea></div>' +
          '<button class="btn primary block lg" id="l-send">' + ic('send') + 'Kirim Pengajuan</button><div class="muted" style="text-align:center;font-size:11.5px;margin-top:8px">Diteruskan ke: <b>' + esc(meta.approver) + '</b></div></div>';
        const calc = () => { let a = $('#l-jm').value, b = $('#l-js').value; if (!a || !b) return; let m = (+b.slice(0, 2)) * 60 + (+b.slice(3)) - ((+a.slice(0, 2)) * 60 + (+a.slice(3))); if (m <= 0) m += 1440; $('#l-est').textContent = (Math.round(m / 6) / 10) + ' jam'; };
        $('#l-jm').onchange = calc; $('#l-js').onchange = calc; calc();
        $('#l-send').onclick = e => { const p = { kind: 'lembur', tanggal: $('#l-tgl').value, jam_mulai: $('#l-jm').value, jam_selesai: $('#l-js').value, alasan: $('#l-alasan').value }; kirim(() => api('lv.submit', p), { btn: e.currentTarget, ok: r => { toast('Pengajuan lembur terkirim ke ' + r.approver + '.', 'ok'); refreshAll(); } }); };
      } else {
        f.innerHTML = '<div class="card"><div class="banner amber" style="margin-bottom:12px">' + ic('warn') + '<span>Lupa absen atau salah catat? Isi jam yang benar. Atasan akan memverifikasi sebelum absensi diperbarui (ditandai <b>Koreksi</b>).</span></div>' +
          '<div class="field"><label class="f" for="k-tgl">Tanggal</label><input class="in" type="date" id="k-tgl" max="' + today + '" value="' + today + '"></div>' +
          '<div class="grid2"><div class="field"><label class="f" for="k-jm">Jam Masuk</label><input class="in" type="time" id="k-jm" value="08:00"></div><div class="field"><label class="f" for="k-js">Jam Pulang</label><input class="in" type="time" id="k-js" value="17:00"></div></div>' +
          '<div class="field"><label class="f" for="k-alasan">Alasan</label><textarea class="in" id="k-alasan" placeholder="Mis. lupa absen, GPS bermasalah"></textarea></div>' +
          '<button class="btn primary block lg" id="k-send">' + ic('send') + 'Kirim Permintaan</button><div class="muted" style="text-align:center;font-size:11.5px;margin-top:8px">Diteruskan ke: <b>' + esc(meta.approver) + '</b></div></div>';
        $('#k-send').onclick = e => { const p = { kind: 'koreksi', tanggal: $('#k-tgl').value, jam_masuk: $('#k-jm').value, jam_pulang: $('#k-js').value, alasan: $('#k-alasan').value }; kirim(() => api('lv.submit', p), { btn: e.currentTarget, ok: r => { toast('Permintaan koreksi terkirim ke ' + r.approver + '.', 'ok'); refreshAll(); } }); };
      }
    }
    async function loadHist() {
      const h = await api('lv.mine'), box = $('#hist'); if (!box) return;
      box.innerHTML = '<div class="status-row"><div class="h-title">Riwayat Pengajuan Saya</div><span class="muted" style="font-size:12px">Terbaru</span></div>' +
        (h.items.length ? h.items.map(i => '<div class="hist"><div class="grow"><b style="font-size:13.5px">' + esc(i.label) + '</b><div class="muted" style="font-size:12px">' + esc(fmtRange(i.mulai, i.selesai)) + (i.jam_mulai ? ' · ' + esc(i.jam_mulai) + (i.jam_selesai ? '–' + esc(i.jam_selesai) : '') + ' WIB' : '') + (i.lampiran ? ' · ' + ic('clip', 'sm') : '') + '</div>' +
          (i.proses ? '<div style="font-size:12px;color:var(--amber);margin-top:2px">' + esc(i.proses) + '</div>' : '') + (i.komentar ? '<div style="font-size:12px;color:var(--red);margin-top:2px">Catatan: ' + esc(i.komentar) + '</div>' : '') + (i.bisaBatal ? '<button class="linkbtn" data-cancel="' + i.id + '">Batalkan</button>' : '') + '</div>' + statusChip(i.status) + '</div>').join('') : '<div class="empty">Belum ada pengajuan.</div>');
    }
    on(el, 'click', '[data-cancel]', async b => {
      if (!(await confirmDlg('Batalkan pengajuan?', 'Pengajuan akan dibatalkan dan saldo (jika ada) dikembalikan.', 'Ya, batalkan', true))) return;
      await busy(b, async () => { await api('lv.cancel', { id: b.dataset.cancel }); toast('Pengajuan dibatalkan.', 'ok'); await refreshAll(); });
    });
    async function refreshAll() {
      meta = await api('lv.meta'); const bs = await api('bootstrap'); S.boot.cuti = bs.cuti; drawForm(); await loadHist();
    }
    drawTabs(); drawForm(); loadHist().catch(() => {});
  }
};

/* ---------- Slip ---------- */
VIEWS.slip = {
  shell: 'm',
  async render(el) {
    const list = (await api('slip.list')).items;
    el.innerHTML = '<div class="m-head" style="padding-top:20px"><div class="grow"><h1>Slip Gaji Saya</h1><div class="muted" style="font-size:12.5px" id="sl-sub"></div></div><button class="btn primary sm" id="sl-dl" style="min-height:40px">' + ic('download', 'sm') + 'Unduh PDF</button></div><div class="m-body"><div class="pills" id="sl-pills"></div><div id="sl-card"></div></div>';
    if (!list.length) { ($('#sl-card')||NUL).innerHTML = '<div class="card empty">' + ic('slip', 'lg') + '<div style="margin-top:8px">Belum ada slip gaji yang terbit.</div></div>'; $('#sl-dl').classList.add('hide'); $('#sl-sub').textContent = 'Slip muncul setelah payroll dikunci'; return; }
    let cur = list[0].periode;
    const short = p => BLN[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4);
    function pills() { ($('#sl-pills')||NUL).innerHTML = list.slice(0, 6).map(s => '<button class="pill ' + (s.periode === cur ? 'on' : '') + '" data-p="' + s.periode + '">' + short(s.periode) + '</button>').join(''); }
    async function show() {
      pills(); $('#sl-sub').textContent = 'Periode ' + BLN_FULL[+cur.slice(5, 7) - 1] + ' ' + cur.slice(0, 4);
      ($('#sl-card')||NUL).innerHTML = '<div class="card"><div class="skel" style="height:300px"></div></div>';
      const d = await api('slip.get', { periode: cur });
      const k = d.karyawan;
      ($('#sl-card')||NUL).innerHTML = '<div class="card slipcard"><div class="row between"><div class="row"><div class="co">' + ic('building') + '</div><div><b>' + esc(d.perusahaan) + '</b><div class="muted" style="font-size:11px;letter-spacing:.4px">SLIP GAJI RESMI · ' + esc(d.label.toUpperCase()) + '</div></div></div><span class="rhs-badge">RAHASIA</span></div>' +
        '<div class="card tint" style="margin-top:14px;padding:12px 14px"><div class="grid2" style="gap:8px"><div><div class="muted" style="font-size:11px">Karyawan</div><b style="font-size:13px">' + esc(k.nama) + ' (' + esc(k.nik) + ')</b></div><div><div class="muted" style="font-size:11px">Jabatan · PTKP</div><b style="font-size:13px">' + esc(k.jabatan) + ' · ' + esc(k.ptkp) + '</b></div></div><div style="margin-top:8px"><div class="muted" style="font-size:11px">Rekening Transfer</div><b class="mono" style="font-size:12.5px">' + esc(k.bank || '-') + ' · ' + esc(k.rekening) + '</b></div></div>' +
        '<div class="sect">Pendapatan</div>' + d.pendapatan.map(x => '<div class="sline"><span>' + esc(x.n) + '</span><span class="mono">' + rp(x.v) + '</span></div>').join('') + '<div class="sline tot"><span>Total Bruto</span><span class="mono">' + rp(d.totalBruto) + '</span></div>' +
        '<div class="sect neg">Potongan</div>' + d.potongan.map(x => '<div class="sline"><span>' + esc(x.n) + '</span><span class="mono">' + rp(x.v) + '</span></div>').join('') + '<div class="sline tot"><span>Total Potongan</span><span class="mono" style="color:var(--red)">' + rp(d.totalPotongan) + '</span></div>' +
        '<div class="thp"><div><div style="font-weight:600">Take Home Pay</div><div style="font-size:11.5px;opacity:.8">Ditransfer ' + esc(fmtDate(d.terbit)) + '</div></div><div class="big">' + rp(d.neto) + '</div></div><div class="muted" style="font-size:11px;margin-top:10px;text-align:center">RAHASIA · hanya untuk karyawan yang bersangkutan</div></div>';
    }
    on($('#sl-pills'), 'click', '[data-p]', b => { cur = b.dataset.p; show().catch(e => toast(e.message, 'err')); });
    $('#sl-dl').onclick = e => busy(e.currentTarget, () => downloadSlip(cur));
    await show();
  }
};

/* ---------- Profil ---------- */
VIEWS.profil = {
  shell: 'm',
  async render(el) {
    const p = await api('profile.get');
    el.innerHTML = '<div class="m-top"><button class="backbtn" data-back aria-label="Kembali">' + ic('back') + '</button><b style="font-size:17px;margin-left:4px">Profil &amp; Dokumen</b><div class="grow"></div><span class="chip mint">' + (p.aktif ? 'Aktif' : 'Nonaktif') + '</span></div>' +
      '<div class="m-body" style="margin-top:8px"><div class="card"><div class="row" style="gap:14px"><button class="phbtn" id="prof-photo" aria-label="Ubah foto profil">' + avatarHtml('lg', p.initials, p.foto) + '<span class="phcam">' + ic('camera', 'sm') + '</span></button><div><b style="font-size:19px">' + esc(p.nama) + '</b><div class="muted" style="font-size:12.5px">' + esc(p.jabatan) + ' · ' + esc(p.departemen) + '</div><div class="mono muted" style="font-size:11.5px;margin-top:2px">NIK ' + esc(p.nik) + ' · ' + esc(p.status_kerja) + '</div></div></div></div>' +
      '<div id="prof-edit-box"></div>' +
      '<div id="prof-data"><div class="card"><div class="skel" style="height:90px"></div></div></div>' +
      (S.boot.face && S.boot.face.tersedia && S.boot.face.aktif ? '<button class="listrow" id="prof-face"><span class="grow"><b style="display:block">Pengenalan Wajah</b><span class="muted" style="font-size:12px">' + (S.boot.face.terdaftar ? 'Wajah sudah terdaftar · ketuk untuk daftar ulang' : 'Belum terdaftar · wajib untuk absen') + '</span></span>' + ic('chevr') + '</button>' : '') +
      '<div id="prof-sp"></div><div id="prof-pt"></div>' +
      '<button class="listrow" id="prof-notif"><span class="grow"><b style="display:block">Notifikasi & Aplikasi</b><span class="muted" style="font-size:12px">Suara notifikasi dan cara memasang aplikasi</span></span>' + ic('chevr') + '</button>' +
      '<div class="card"><div class="status-row"><div class="h-title">Dokumen Saya</div><span class="muted">' + ic('cloud') + '</span></div><div class="col" id="docs" style="gap:8px">' +
      (p.docs.length ? p.docs.map(d => '<div class="docrow"><div class="ic">' + ic('file') + '</div><div class="grow"><div class="nm">' + esc(d.nama) + '</div><div class="sb">' + kb(d.ukuran) + ' · ' + esc(d.jenis) + '</div></div><button class="iconbtn" data-dl="' + d.id + '" aria-label="Unduh">' + ic('download', 'sm') + '</button></div>').join('') : '<div class="empty">Belum ada dokumen.</div>') +
      '</div></div>' +
      (p.kontrak && p.kontrak.ada ? '<div class="card"><div class="h-title" style="margin-bottom:6px">Kontrak Saya</div><div class="kv"><span>Jenis</span><span>' + esc(p.kontrak.jenis) + '</span></div><div class="kv"><span>Mulai</span><span>' + esc(fmtDate(p.kontrak.mulai)) + '</span></div><div class="kv"><span>Berakhir</span><span>' + (p.kontrak.berakhir ? esc(fmtDate(p.kontrak.berakhir)) : 'Tidak terbatas') + '</span></div></div>' : '') +
      '<div class="grid2"><button class="btn" id="pw">' + ic('lock', 'sm') + 'Ganti Password</button><button class="btn danger" id="lo">' + ic('logout', 'sm') + 'Keluar</button></div>' + pwBy() + '</div>';
    bindBack(el, 'home');
    on(el, 'click', '[data-dl]', b => busy(b, async () => { const f = await api('doc.download', { id: b.dataset.dl }); download(f.name, f.mime, f.data); }));
    $('#lo').onclick = doLogout;
    $('#prof-notif').onclick = openNotifSettings;
    if ($('#prof-face')) $('#prof-face').onclick = () => openFaceEnroll(() => go('profil'));
    $('#prof-photo').onclick = openPhotoDialog;
    profEditBanner();
    api('profile.piutang').then(r => {
      const box = $('#prof-pt'); if (!box || !r || !r.items || !r.items.length) return;
      box.innerHTML = '<div class="card"><div class="status-row"><div class="h-title">Piutang Saya</div><b class="mono">' + rp(r.saldo) + '</b></div>' + r.items.map(x => {
        const pct = x.pokok ? Math.min(100, Math.round(x.terbayar / x.pokok * 100)) : 0;
        return '<div style="padding:10px 0;border-top:1px solid var(--line2)"><div class="row between"><b style="font-size:13px">' + esc(x.jenis) + ' · ' + esc(x.nomor) + '</b><span class="mono" style="font-size:13px">' + rp(x.saldo) + '</span></div><div class="prog" style="margin:7px 0 5px"><i style="width:' + pct + '%"></i></div><div class="muted" style="font-size:12px">Pokok ' + rp(x.pokok) + ' · terbayar ' + rp(x.terbayar) + ' · cicilan ' + rp(x.cicilan) + '/bln' + (x.auto ? ' (potong gaji)' : '') + '</div></div>';
      }).join('') + '</div>';
    }).catch(() => {});
    api('profile.sp').then(list => {
      const box = $('#prof-sp'); if (!box || !list || !list.length) return;
      box.innerHTML = '<div class="card"><div class="h-title" style="margin-bottom:6px">Surat Peringatan &amp; Pembinaan</div>' + list.map(x => '<button class="listrow sp-m" data-sppdf="' + esc(x.id) + '" style="width:100%;text-align:left"><span class="grow"><b style="display:block">' + esc(x.tingkat === 'Pembinaan' ? 'Surat Pembinaan' : x.tingkat) + ' · ' + esc(x.nomor) + '</b><span class="muted" style="font-size:12px">' + fmtDate(x.tgl_terbit) + (x.berlaku_sampai ? ' s/d ' + fmtDate(x.berlaku_sampai) : '') + (x.status === 'Belum TTD' ? ' · Belum TTD' : '') + ' · ketuk untuk melihat dokumen</span></span>' + ic('chevr') + '</button>').join('') + '</div>';
      on(box, 'click', '[data-sppdf]', b => busy(b, async () => saveFile(await api('profile.sppdf', { id: b.dataset.sppdf }))));
    }).catch(() => {});
    $('#pw').onclick = () => modal({ title: 'Ganti Password', body: '<div class="field"><label class="f">Password lama</label><input class="in" type="password" id="pw0" autocomplete="current-password"></div><div class="field"><label class="f">Password baru (min. 8 karakter)</label><input class="in" type="password" id="pw1" autocomplete="new-password"></div>', actions: [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async m => { const pr = await api('changePassword', { lama: $('#pw0', m.el).value, baru: $('#pw1', m.el).value }); if (pr && pr.token) { S.token = pr.token; saveToken(pr.token); } toast('Password diperbarui.', 'ok'); } }] });
  }
};

/* ---------- Ubah data profil sendiri (berlaku setelah disetujui HR) ---------- */
/* Riwayat perubahan data: baris bisa diketuk untuk melihat rinciannya. */
const peChip = x => '<span class="chip ' + (x.status === 'Disetujui' ? 'mint' : 'red') + '">' + esc(x.status) + '</span>';
const peHist = (x, i, semua, nama) => '<button type="button" class="hist pe-hist" data-hist="' + esc(x.id) + '"><span class="grow"><b>' + esc(nama === true ? x.nama : fmtDate(x.dibuat_at.slice(0, 10))) + '</b><small>' + esc((nama === true ? fmtDate(x.dibuat_at.slice(0, 10)) + ' · ' : '') + x.items.map(i => i.label).join(', ')) + '</small></span>' + peChip(x) + ic('chevr', 'sm') + '</button>';
function peDiff(items) {
  return items.map(i => { const lama = peShow(i.k, i.lama), baru = peShow(i.k, i.baru);
    return '<div class="pe-diff"><div class="lb">' + esc(i.label) + '</div><div class="vl"><s>' + esc(lama || '(kosong)') + '</s><span>&rarr;</span><b>' + esc(baru || '(dikosongkan)') + '</b></div></div>'; }).join('');
}
function peHistBind(box, list) {
  $$('[data-hist]', box).forEach(b => { b.onclick = () => {
    const x = list.find(y => y.id === b.dataset.hist); if (!x) return;
    modal({ title: x.nama, sub: 'Diajukan ' + fmtStamp(x.dibuat_at), noFocus: true,
      body: '<div class="row between" style="margin-bottom:10px;gap:10px">' + peChip(x) + '<span class="muted" style="font-size:12px;text-align:right">' + (x.keputusan_at ? esc(x.oleh) + ' · ' + esc(fmtStamp(x.keputusan_at)) : '') + '</span></div>' + (x.komentar ? '<div class="muted" style="font-size:12.5px;margin-bottom:8px">Catatan: ' + esc(x.komentar) + '</div>' : '') + peDiff(x.items),
      actions: [{ label: 'Tutup', cls: 'primary', onClick: () => true }] });
  }; });
}
/* Nilai yang ditampilkan untuk satu kolom data diri. */
function peShow(k, v) {
  if (v === '' || v == null) return '';
  if (k === 'jk') return v === 'P' ? 'Perempuan' : v === 'L' ? 'Laki-laki' : v;
  if (k === 'status_nikah') return v === 'K' ? 'Kawin (K)' : 'Tidak Kawin (TK)';
  if (k === 'tgl_lahir') return fmtDate(v);
  return String(v);
}
function peGroups(fields) { const g = []; fields.forEach(f => { if (!g.length || g[g.length - 1].n !== f.g) g.push({ n: f.g, f: [] }); g[g.length - 1].f.push(f); }); return g; }
async function profEditBanner() {
  try {
    const r = await api('profile.edit.get'), box = $('#prof-edit-box'), dbox = $('#prof-data'); if (!box || !dbox) return;
    const pend = r.pending, last = r.riwayat && r.riwayat[0];
    box.innerHTML = pend ? '<div class="card" style="background:#FFF4DD"><b style="font-size:13.5px">Perubahan data menunggu persetujuan HR</b><div class="muted" style="font-size:12px;margin:4px 0 8px">' + pend.items.map(x => esc(x.label)).join(', ') + '</div><button class="btn sm" id="pe-cancel">Batalkan pengajuan</button></div>'
      : (last && last.status === 'Ditolak' ? '<div class="card" style="background:#FDECEC"><b style="font-size:13px">Perubahan data terakhir ditolak HR</b><div class="muted" style="font-size:12px">' + esc(last.komentar || '') + '</div></div>' : '');
    const b = $('#pe-cancel'); if (b) b.onclick = () => busy(b, async () => { await api('profile.edit.cancel'); toast('Pengajuan dibatalkan.', 'ok'); go('profil'); });
    const isi = r.fields.filter(f => peShow(f.k, r.data[f.k]) !== '').length, pct = Math.round(isi / r.fields.length * 100);
    const kv = (k, v) => '<div class="kv pe-kv"><span>' + esc(k) + '</span><b>' + (v !== '' && v != null ? esc(v) : '<i class="muted">-</i>') + '</b></div>';
    const tgl = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? fmtDate(v) : v;
    const kartu = (n, isiK, kunci) => '<div class="card" data-grp="' + esc(n) + '"><div class="status-row" style="margin-bottom:4px"><div class="h-title">' + esc(n) + '</div>' + (kunci ? '<span class="chip">' + ic('lock', 'sm') + 'Diisi HR</span>' : '') + '</div>' + isiK + '</div>';
    dbox.innerHTML = '<div class="card"><div class="status-row"><div class="h-title">Data Saya</div><span class="muted" style="font-size:12px">' + isi + ' dari ' + r.fields.length + ' terisi</span></div><div class="prog" style="margin:8px 0 10px"><i style="width:' + pct + '%"></i></div><button class="btn primary" id="prof-edit" style="width:100%">' + ic('edit', 'sm') + 'Isi / Ubah Data Saya</button></div>' +
      peGroups(r.fields).map(g => kartu(g.n, g.f.map(f => kv(f.label, peShow(f.k, r.data[f.k]))).join(''))).join('') +
      kartu('Data Pekerjaan', r.kerja.map(x => kv(x[0], tgl(x[1]))).join(''), true) +
      kartu('Pajak, BPJS & Rekening', r.kunci.map(x => kv(x[0], x[1])).join(''), true) +
      (r.riwayat.length ? '<div class="card"><div class="h-title" style="margin-bottom:4px">Riwayat Perubahan</div>' + r.riwayat.map(peHist).join('') + '</div>' : '');
    peHistBind(dbox, r.riwayat);
    $('#prof-edit').onclick = () => busy($('#prof-edit'), () => profEditDlg(() => go('profil')));
  } catch (e) { const d = $('#prof-data'); if (d) d.innerHTML = '<div class="card empty">Data diri belum bisa dimuat. ' + esc(e.message || '') + '</div>'; }
}
async function profEditDlg(done) {
  const r = await api('profile.edit.get'), d = Object.assign({}, r.data);
  /* isian yang masih menunggu HR ikut ditampilkan, agar tidak hilang saat mengirim ulang */
  if (r.pending) r.pending.items.forEach(i => { d[i.k] = i.baru; });
  const SARAN = [[/agama/i, ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu']], [/pendidikan/i, ['SD', 'SMP', 'SMA/SMK', 'D1', 'D3', 'D4', 'S1', 'S2', 'S3']]];
  const row = (f, n) => {
    const id = 'pe-' + n, v = d[f.k] == null ? '' : d[f.k];
    if (f.k === 'jk') return fldHtml(id, f.label, sel(id, [['', '- Belum diisi -'], ['L', 'Laki-laki'], ['P', 'Perempuan']], v));
    if (f.k === 'status_nikah') return fldHtml(id, f.label, sel(id, [['TK', 'Tidak Kawin (TK)'], ['K', 'Kawin (K)']], v || 'TK'));
    if (f.k === 'jml_tanggungan') return fldHtml(id, f.label, sel(id, [[0, '0'], [1, '1'], [2, '2'], [3, '3']], v || 0));
    if (f.k === 'tgl_lahir') return fldHtml(id, f.label, inp(id, v, 'date'));
    if (f.k === 'alamat') return fldHtml(id, f.label, '<textarea class="in" id="' + id + '" maxlength="300" rows="2">' + esc(v) + '</textarea>');
    const s = f.k.indexOf('x:') === 0 && SARAN.find(x => x[0].test(f.label));
    const attr = 'maxlength="' + f.max + '"' + (f.k === 'ktp' || f.k === 'hp' || /(^|\W)hp(\W|$)/i.test(f.label) ? ' inputmode="tel"' : '') + (s ? ' list="' + id + '-l"' : '');
    return fldHtml(id, f.label, inp(id, v, f.k === 'email' ? 'email' : 'text', attr) + (s ? '<datalist id="' + id + '-l">' + s[1].map(o => '<option value="' + o + '">').join('') + '</datalist>' : ''));
  };
  let n = 0;
  modal({ title: 'Data Saya', wide: true, sticky: true,
    body: '<div class="muted" style="font-size:12.5px;margin-bottom:6px">Isian berlaku setelah disetujui HR. Boleh diisi bertahap.</div>' + peGroups(r.fields).map(g => '<div class="sect">' + esc(g.n) + '</div><div class="grid2 pe-grid">' + g.f.map(f => row(f, n++)).join('') + '</div>').join(''),
    actions: [{ label: 'Batal', onClick: () => true }, { label: 'Kirim ke HR', cls: 'primary', latar: true, onClick: async m => {
      const data = {}; r.fields.forEach((f, i) => { const e = $('#pe-' + i, m.el); if (e) data[f.k] = e.value.trim(); });
      try { const x = await api('profile.edit.submit', { data }); toast(x.jumlah + ' perubahan dikirim ke HR untuk disetujui.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
}

/* ---------- Pengumuman ---------- */
VIEWS.ann = {
  shell: 'm',
  async render(el) {
    const r = await api('ann.list');
    el.innerHTML = mHeader('Pengumuman', r.belumDibaca ? r.belumDibaca + ' belum dibaca' : 'Semua sudah dibaca', { back: true }) + '<div class="m-body">' +
      (r.items.length ? r.items.map(a => '<div class="card" data-a="' + a.id + '" style="cursor:pointer"><div class="status-row"><b>' + esc(a.judul) + '</b>' + (a.dibaca ? '' : '<span class="chip peach" data-new>Baru</span>') + '</div><div class="muted" style="font-size:11.5px;margin:2px 0 8px">' + esc(fmtDate(a.tgl)) + '</div><div class="clamp" style="font-size:13px;white-space:pre-wrap">' + esc(a.isi) + '</div><div style="font-size:12px;color:var(--brand);margin-top:6px;font-weight:600">' + (a.lampiran ? ic('file', 'sm') + 'Ada lampiran memo · ' : '') + 'Baca selengkapnya</div></div>').join('') : '<div class="card empty">Belum ada pengumuman.</div>') + '</div>';
    bindBack(el, 'home');
    on(el, 'click', '[data-a]', async c => { const it = r.items.find(x => x.id === c.dataset.a); if (it) annDetail(it); const n = $('[data-new]', c); if (!n) return; n.remove(); try { await api('ann.read', { id: c.dataset.a }); S.boot.pengumuman.belumDibaca = Math.max(0, S.boot.pengumuman.belumDibaca - 1); } catch (e) { /* abaikan */ } });
  }
};

/* ---------- Persetujuan (mobile & desktop) ---------- */
function reqChip(i) {
  if (i.tipe === 'lembur') return '<span class="chip red">Lembur</span>';
  if (i.tipe === 'koreksi') return '<span class="chip peach">Koreksi Absen</span>';
  if (i.tipe === 'luar') return '<span class="chip amber">Luar Kantor</span>';
  return '<span class="chip ' + (i.tipe === 'cuti' ? 'mint' : 'blue') + '">' + esc(i.label) + '</span>';
}
function tahapInfo(i) {
  if (!i.tahap) return '';
  return '<div class="tahap ' + (i.tahap === 'hrd' ? 'hrd' : 'atasan') + '">' + (i.tahap === 'atasan' ? '<b>Tahap 1</b> · menunggu persetujuan atasan langsung' : '<b>Tahap 2</b> · disetujui atasan' + (i.atasan_nama ? ' (' + esc(i.atasan_nama) + ')' : '') + ' · menunggu HR mengetahui' + (i.atasan_ket ? '<span class="muted"> — “' + esc(i.atasan_ket) + '”</span>' : '')) + '</div>';
}
const decideToast = r => toast(r.tahap === 'hrd' ? 'Disetujui dan diteruskan ke HR untuk diketahui.' : 'Pengajuan ' + r.status.toLowerCase() + '.', 'ok');
function reqDetail(i) {
  if (i.tipe === 'lembur') return fmtDate(i.mulai) + ' · ' + i.jam_mulai + ' – ' + i.jam_selesai + ' (' + (Math.round(i.durasi * 10) / 10) + ' jam)';
  if (i.tipe === 'koreksi') return fmtDate(i.mulai) + ' · masuk ' + (i.extra.jam_masuk || '-') + ' · pulang ' + (i.extra.jam_pulang || '-');
  if (i.tipe === 'luar') return fmtDate(i.mulai) + ' · masuk ' + i.jam_mulai + ' · ' + (i.extra.jarak >= 1000 ? (i.extra.jarak / 1000).toFixed(1) + ' km' : i.extra.jarak + ' m') + ' dari kantor';
  if (i.jam_mulai) return fmtDate(i.mulai) + ' · ' + i.jam_mulai + (i.jam_selesai ? ' – ' + i.jam_selesai : '') + ' WIB' + (i.durasi ? ' (' + i.durasi + ' hari)' : '');
  return fmtRange(i.mulai, i.selesai) + ' (' + i.durasi + ' hari kerja)';
}
async function renderApprovals(el, desk) {
  let filter = 'semua', mode = store('shr_ap_view') === 'list' ? 'list' : 'card';
  const wrap = desk ? '' : 'm-body';
  el.innerHTML = (desk ? '<div class="pg-head"><div><h1>Pengajuan</h1></div></div>' : mHeader('Persetujuan Tim', '', { brand: 'Next One · ' + S.boot.user.peran, badge: '<span class="chip amber" id="ap-badge" style="margin-top:6px"></span>' })) +
    '<div class="' + wrap + '"><div class="ap-bar" style="margin-bottom:' + (desk ? '16px' : '12px') + '"><div class="pills" id="ap-pills"></div><div class="seg vt" id="ap-vt" role="group" aria-label="Tampilan"></div></div><div id="ap-list"></div></div>';
  const cardHtml = i => '<div class="reqcard" data-id="' + i.id + '"><div class="row between" style="align-items:flex-start"><div class="row"><div class="avatar sm">' + esc(i.initials) + '</div><div><b>' + esc(i.nama) + '</b><div class="muted" style="font-size:12px">' + esc(i.jabatan) + '</div></div></div>' + reqChip(i) + '</div>' +
    '<div class="reqbox"><div class="t">' + esc(reqDetail(i)) + '</div>' + tahapInfo(i) + '<div style="display:none"></div><div style="font-size:12.5px;margin-top:4px">' + esc(i.alasan) + '</div>' +
    (i.flag ? '<div style="font-size:11.5px;color:var(--amber);margin-top:4px">' + ic('warn', 'sm') + ' ' + esc(i.flag) + '</div>' : '') + (i.lampiran ? '<button class="linkbtn" data-att="' + i.id + '">' + ic('clip', 'sm') + ' Lihat lampiran</button>' : '') + (i.menunggu_hari >= 2 ? '<div style="font-size:11.5px;color:var(--amber);margin-top:2px">Menunggu ' + i.menunggu_hari + ' hari</div>' : '') + '</div>' +
    '<label class="f" style="font-size:11px">Catatan <span class="muted" style="font-weight:400">(wajib diisi jika menolak)</span></label><input class="in" data-note placeholder="Tulis catatan keputusan..." maxlength="300" style="margin-bottom:10px">' +
    '<div class="grid2"><button class="btn danger" data-act="tolak">' + ic('x', 'sm') + 'Tolak</button><button class="btn teal" data-act="setuju">' + ic('check', 'sm') + esc(i.aksiLabel || 'Setuju') + '</button></div></div>';
  const rowHtml = i => '<div class="lrow" data-id="' + i.id + '"><div class="avatar sm">' + esc(i.initials) + '</div>' +
    '<div class="lmain"><div class="row" style="gap:8px;flex-wrap:wrap"><b>' + esc(i.nama) + '</b>' + reqChip(i) + '</div>' +
    '<div class="ldet">' + esc(reqDetail(i)) + '</div>' + tahapInfo(i) + '<div class="lalasan">' + esc(i.alasan) + '</div>' +
    (i.flag ? '<div class="lwarn">' + ic('warn', 'sm') + ' ' + esc(i.flag) + '</div>' : '') +
    (i.lampiran ? '<button class="linkbtn" data-att="' + i.id + '">' + ic('clip', 'sm') + ' Lampiran</button>' : '') + '</div>' +
    '<div class="lact"><button class="btn sm danger" data-act="tolak" data-quick="1" aria-label="Tolak">' + ic('x', 'sm') + '<span>Tolak</span></button><button class="btn sm teal" data-act="setuju" data-quick="1" aria-label="Setuju">' + ic('check', 'sm') + '<span>' + esc(i.aksiLabel || 'Setuju') + '</span></button></div></div>';
  function paint(items) {
    const box = $('#ap-list') || document.createElement('div');
    ($('#ap-vt')||NUL).innerHTML = [['card', 'dash', 'Kartu'], ['list', 'menu', 'Daftar']].map(v => '<button type="button" class="' + (mode === v[0] ? 'on' : '') + '" data-vt="' + v[0] + '" aria-pressed="' + (mode === v[0]) + '">' + ic(v[1], 'sm') + '<span>' + v[2] + '</span></button>').join('');
    if (!items.length) { box.className = ''; box.innerHTML = '<div class="card empty">' + ic('checkc', 'lg') + '<div style="margin-top:8px">Tidak ada pengajuan yang menunggu.</div></div>'; return; }
    if (mode === 'list') { box.className = 'card lrows'; box.style.cssText = ''; box.innerHTML = items.map(rowHtml).join(''); }
    else { box.className = desk ? 'grid2' : 'col'; box.style.cssText = desk ? 'align-items:start' : ''; box.innerHTML = items.map(cardHtml).join(''); }
  }
  let cache = [];
  async function load() {
    const r = await api('lv.approvals', { filter });
    S.pending = r.counts.semua; const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); }
    const b = $('#ap-badge'); if (b) b.textContent = r.counts.semua + ' Menunggu';
    const P = [['semua', 'Semua', r.counts.semua], ['cuti', 'Cuti & Izin', r.counts.cuti], ['lembur', 'Lembur', r.counts.lembur]]; if (r.counts.koreksi) P.push(['koreksi', 'Koreksi', r.counts.koreksi]);
    ($('#ap-pills')||NUL).innerHTML = P.map(p => '<button class="pill ' + (filter === p[0] ? 'on' : '') + '" data-f="' + p[0] + '">' + p[1] + ' (' + p[2] + ')</button>').join('');
    cache = r.items; paint(cache);
  }
  on(el, 'click', '[data-f]', b => { filter = b.dataset.f; load().catch(e => toast(e.message, 'err')); });
  on(el, 'click', '[data-vt]', b => { mode = b.dataset.vt; store('shr_ap_view', mode, true); paint(cache); });
  on(el, 'click', '[data-act]', async b => {
    const card = b.closest('[data-id]'), tolak = b.dataset.act === 'tolak';
    let note = '';
    if (b.dataset.quick) {
      if (tolak) { note = await promptDlg('Tolak pengajuan', 'Catatan penolakan (wajib diisi)', 'Tolak', 'Tulis alasan penolakan...', true); if (note === null) return; }
    } else {
      const inp = $('[data-note]', card); note = inp.value.trim();
      if (tolak && !note) { inp.classList.add('err'); inp.focus(); toast('Catatan wajib diisi saat menolak.', 'err'); return; }
    }
    await optimistic('lv.decide', { id: card.dataset.id, aksi: b.dataset.act, catatan: note }, { node: card, ok: decideToast, after: () => { load().catch(() => {}); refreshPending(); } });
  });
  on(el, 'click', '[data-att]', b => busy(b, async () => { const f = await api('lv.attachment', { id: b.dataset.att }); download(f.name, f.mime, f.data); }));
  on(el, 'input', '[data-note]', n => n.classList.remove('err'));
  await load();
}
VIEWS.approvals = { shell: 'm', render: el => renderApprovals(el, false) };

/* ---------- Tim saya ---------- */
VIEWS.team = {
  shell: 'm',
  async render(el) {
    const r = await api('team.get');
    el.innerHTML = mHeader('Tim Saya', 'Kehadiran hari ini · ' + fmtDateLong(r.tanggal), { brand: 'Next One · ' + S.boot.user.peran }) + '<div class="m-body"><div class="card" style="padding:6px 16px">' +
      (r.items.length ? r.items.map(m => '<div class="hist"><div class="row"><div class="avatar sm">' + esc(m.initials) + '</div><div><b style="font-size:13.5px">' + esc(m.nama) + '</b><div class="muted" style="font-size:12px">' + esc(m.jabatan) + (m.jam_masuk ? ' · masuk <span class="mono">' + esc(m.jam_masuk) + '</span>' : '') + '</div></div></div>' + statusChip(m.status) + '</div>').join('') : '<div class="empty">Belum ada anggota tim.</div>') + '</div></div>';
  }
};
