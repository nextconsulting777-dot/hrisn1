/* =====================================================================
 * JS_Admin2 — layar HR lanjutan (bagian 1):
 * dashboard HR, pengajuan, lembur, kuota cuti, monitoring absensi, rekrutmen, kontrak
 * ===================================================================== */
const CHIP = { Menunggu: 'amber', 'Menunggu HR': 'amber', 'Menunggu Direksi': 'amber', Disetujui: 'mint', Terpenuhi: 'mint', Ditolak: 'red', Aktif: 'mint', 'Mendekati 5 Tahun': 'amber', 'Melewati 5 Tahun': 'red', 'Belum TTD': 'amber', Selesai: '', Tetap: 'mint', 'Segera Habis': 'amber', 'Evaluasi Probation': 'red', 'Sangat Baik': 'mint', Baik: 'blue', Cukup: 'amber', 'Perlu Bimbingan': 'red', 'Belum Dinilai': '', Berhasil: 'mint', Gagal: 'red', 'Sesuai SLA': 'mint', 'Melewati SLA': 'red', Draf: '' };
const chipS = s => '<span class="chip ' + (CHIP[s] === undefined ? '' : CHIP[s]) + '">' + esc(s) + '</span>';
const dStat = (lb, val, sub, chip, cls) => '<div class="card stat"' + tgFor(lb) + '><div class="lb"><span>' + lb + '</span>' + (chip || '') + '</div><div class="nm ' + (cls || '') + '">' + val + '</div><div class="sb">' + sub + '</div></div>';
const dfmt = n => n == null ? '-' : String(Math.round(n * 10) / 10).replace('.', ',');
const searchBox = (v, ph) => '<div class="searchbox">' + ic('search') + '<input class="in" id="q" placeholder="' + esc(ph || 'Cari nama atau NIK karyawan...') + '" value="' + esc(v || '') + '"></div>';
const filterChips = (list, cur) => '<div class="pills">' + list.map(p => '<button class="pill ' + (cur === p[0] ? 'on' : '') + '" data-f="' + esc(p[0]) + '">' + esc(p[1]) + (p[2] !== undefined ? ' (' + p[2] + ')' : '') + '</button>').join('') + '</div>';
const backLink = (to, label) => '<button class="linkbtn" data-go="' + to + '" style="margin-bottom:8px;color:var(--brand);font-size:12.5px;font-weight:600">' + ic('back', 'sm') + ' ' + esc(label) + '</button>';
const personCell = x => '<b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(x.nik) + (x.jabatan ? ' · ' + esc(x.jabatan) : x.departemen ? ' · ' + esc(x.departemen) : '') + '</div>';
const emptyRow = (n, t) => '<tr><td colspan="' + n + '" class="empty">' + (t || 'Tidak ada data.') + '</td></tr>';
const tblWrap = (head, body, foot) => '<div class="tbl-wrap"><table class="t"><thead><tr>' + head.map(h => '<th' + (h[1] ? ' class="' + h[1] + '"' : '') + '>' + esc(h[0]) + '</th>').join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>' + (foot || '');

function csvText(kolom, baris) { const q = v => { v = String(v == null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return '﻿' + [kolom].concat(baris).map(r => r.map(q).join(',')).join('\r\n'); }
function saveFile(f) { if (f.text != null) download(f.name, f.mime, f.text, true); else download(f.name, f.mime, f.data); }
const exportCsv = (name, kolom, baris) => download(name + '.csv', 'text/csv', csvText(kolom, baris), true);
const exportPdf = (judul, sub, kolom, baris) => api('pdf.table', { judul, sub, kolom, baris }).then(saveFile);
const decideQuick = async (b, id, aksi, done) => {
  let note = '';
  if (aksi === 'tolak') { note = await promptDlg('Tolak pengajuan', 'Catatan penolakan (wajib diisi)', 'Tolak', 'Tulis alasan penolakan...', true); if (note === null) return; }
  await optimistic('lv.decide', { id, aksi, catatan: note }, { node: b.closest('tr') || b.closest('[data-id]'), ok: r => { decideToast(r); refreshPending(); }, after: () => { if (done) done(); } });
};
/** Kerangka halaman daftar: memuat ulang saat cari / filter / halaman berubah. */
function listPage(el, apiName, st, build, after) {
  el.innerHTML = loadingHtml(6);
  const load = async keep => {
    const r = await apiRetry(apiName, st); el.innerHTML = build(r, st); if (after) after(r);
    if (keep) { const q = $('#q', el); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
    return r;
  };
  const safe = k => load(k).catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
  el.addEventListener('input', debounce(e => { if (e.target.id === 'q') { st.q = e.target.value; st.page = 1; safe(true); } }, 350));
  on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; safe(); });
  on(el, 'click', '[data-f]', b => { st.filter = b.dataset.f; st.status = b.dataset.f; st.page = 1; safe(); });
  on(el, 'click', '[data-go]', b => go(b.dataset.go));
  on(el, 'change', 'select[data-st]', s => { st[s.dataset.st] = s.value; st.page = 1; safe(); });
  return { load, safe };
}
const fldHtml = (id, label, inner, hint) => '<div class="field"><label class="f" for="' + id + '">' + label + '</label>' + inner + (hint ? '<div class="muted" style="font-size:11.5px;margin-top:4px">' + hint + '</div>' : '') + '</div>';
const inp = (id, v, type, extra) => '<input class="in" id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v == null ? '' : v) + '" ' + (extra || '') + '>';
const sel = (id, opts, cur) => '<select class="in" id="' + id + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
const val = (id, root) => { const e = $('#' + id, root || document); return e ? e.value.trim() : ''; };

/* ============================ DASHBOARD HR ============================ */
const _dashSuper = VIEWS.dash.render;
VIEWS.dash.render = async function (el) {
  if (S.boot.user.isSuper) return _dashSuper(el);
  el.innerHTML = dHead('Dashboard HR Admin', '', '') + '<div class="grid4">' + '<div class="card stat"><div class="skel" style="height:70px"></div></div>'.repeat(4) + '</div>';
  const [d, h, ap, em] = await Promise.all([apiRetry('dash.summary'), apiRetry('dash.hr'), apiRetry('lv.approvals', { filter: 'semua' }), apiRetry('emp.list', { pageSize: 1 })]);
  const r = d.rekap, pay = d.payroll, pend = ap.items.slice(0, 4);
  const bars = h.divisi.map(x => '<div style="margin-bottom:12px"><div class="row between" style="font-size:12.5px;margin-bottom:5px"><span>' + esc(x.nama) + '</span><span class="muted mono">' + x.hadir + ' / ' + x.total + '</span></div><div class="prog"><i style="width:' + (x.total ? Math.round(x.hadir / x.total * 100) : 0) + '%"></i></div></div>').join('');
  el.innerHTML = dHead('Dashboard HR Admin', esc(fmtDateLong(d.tanggal)) + ' · Ringkasan kehadiran, pengajuan, dan payroll ' + esc(S.boot.cfg.nama_perusahaan),
    '<button class="btn sm" data-go="att">' + ic('camera') + 'Monitoring Absen</button>' + (S.boot.user.canSalary ? '<button class="btn primary sm" data-go="pay">' + ic('wallet') + 'Proses Payroll ' + esc(d.periodeLabel) + '</button>' : '')) +
    '<div id="abs-alert"></div>' +
    '<div class="grid4">' +
    dStat('Hadir Hari Ini', r.hadir + ' / ' + r.aktif, h.kantor + ' Kantor · ' + h.luar + ' WFA/WFH', '<span class="chip mint">' + (d.persenHadir == null ? '-' : dfmt(d.persenHadir) + '%') + '</span>') +
    dStat('Terlambat / Belum Absen', r.terlambat + ' / ' + r.belum, r.hariKerja ? 'Batas masuk ' + esc(S.boot.cfg.jam_masuk) + ' WIB' : 'Hari libur', '<span class="chip amber">Perlu Cek</span>', 'a') +
    dStat('Menunggu Persetujuan', d.pengajuan.total, d.pengajuan.cuti + ' cuti · ' + d.pengajuan.lembur + ' lembur', '<span class="chip blue">' + ic('clock') + 'Siap ditinjau</span>') +
    (pay && pay.neto != null ? dStat('Payroll ' + esc(d.periodeLabel), 'Rp ' + dfmt(pay.neto / 1e6) + ' jt', 'Jadwal bayar ' + esc(fmtDate(h.bayar)), '<span class="chip">' + esc(pay.status) + '</span>') : dStat('Payroll', '-', 'Khusus pengelola gaji')) + '</div>' +
    knDashCard(d) +
    '<div class="twocol" style="margin-top:18px"><div class="card"><div class="row between"><div><h3 class="h-title">Persetujuan Tertunda</h3><div class="h-sub">Pengajuan cuti, izin, dan lembur terbaru</div></div><button class="linkbtn" data-go="req" style="color:var(--brand);font-weight:600;font-size:12.5px">Lihat Semua</button></div><div id="hd-p" style="margin-top:10px">' +
    (pend.length ? pend.map(i => '<div class="lrow" data-id="' + i.id + '" style="padding:12px 0"><div class="lmain"><div class="row" style="gap:8px;flex-wrap:wrap"><b>' + esc(i.nama) + '</b>' + reqChip(i) + '</div><div class="ldet">' + esc(reqDetail(i)) + '</div>' + tahapInfo(i) + '<div class="lalasan">' + esc(i.alasan) + '</div></div><div class="lact"><button class="btn sm teal" data-act="setuju">' + esc(i.aksiLabel || 'Setujui') + '</button><button class="btn sm" data-act="tolak">Tolak</button></div></div>').join('') : '<div class="empty">Tidak ada pengajuan menunggu.</div>') + '</div></div>' +
    '<div class="col" style="gap:18px"><div class="card"><div class="row between"><h3 class="h-title">Kehadiran Per Divisi</h3><span class="muted" style="font-size:12px">Hari ini</span></div><div style="margin-top:12px">' + bars + '</div></div>' +
    '<div class="card"><div class="row" style="gap:10px"><div class="logo-sq" style="width:36px;height:36px">' + ic('sheet') + '</div><div style="flex:1"><b>Google Workspace Sync</b><div class="muted" style="font-size:12px">Data karyawan dari Google Sheet tertaut · terakhir sinkron ' + esc(em.lastSync ? fmtStamp(em.lastSync) : '-') + '</div></div><span class="chip mint">Normal</span></div>' +
    '<div class="row" style="gap:8px;margin-top:12px">' + (em.sheetUrl ? '<a class="btn sm" id="hd-open" target="_blank" rel="noopener" href="' + esc(em.sheetUrl) + '">' + ic('ext') + 'Tampilkan Google Sheet</a><button class="btn teal sm" id="hd-sync">' + ic('refresh') + 'Sinkronkan</button>' : '<button class="btn teal sm" id="hd-link">Tautkan Sheet</button>') + '</div></div></div></div>';
  absAlertLoad(el);
  on(el, 'click', '[data-go]', b => go(b.dataset.go));
  on(el, 'click', '[data-act]', b => decideQuick(b, b.closest('[data-id]').dataset.id, b.dataset.act, () => go('dash')));
  if ($('#hd-link')) $('#hd-link').onclick = () => go('src');
  if ($('#hd-sync')) $('#hd-sync').onclick = e => busy(e.currentTarget, async () => { const r = await api('emp.sync'); toast(r.pesan, 'ok'); go('dash'); });
};

/* ============================ PENGAJUAN CUTI/IZIN (HR) ============================ */
function approvalTable(r, st, lembur) {
  const rows = r.items.map(x => {
    const act = x.status === 'Menunggu' ? '<div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm teal" data-act="setuju" title="' + (x.tahap === 'hrd' ? 'Atasan sudah menyetujui' : 'Menyetujui mewakili atasan') + '">Setujui</button><button class="btn sm" data-act="tolak">Tolak</button></div>' : '<button class="linkbtn" data-detail="' + x.id + '" style="color:var(--brand);font-weight:600">Detail</button>';
    const when = lembur ? fmtDate(x.mulai) + '<div class="mono muted" style="font-size:11px">' + esc(x.jam_mulai) + ' – ' + esc(x.jam_selesai) + '</div>' : esc(fmtRange(x.mulai, x.selesai)) + '<div class="muted" style="font-size:11px">' + (x.jam_mulai ? esc(x.jam_mulai) + '–' + esc(x.jam_selesai) : (x.durasi || 0) + ' hari') + '</div>';
    const mid = lembur ? '<td>' + dfmt(x.durasi) + ' jam' + (x.tarif != null ? '<div class="mono muted" style="font-size:11px">' + rp(x.tarif) + '</div>' : '') + '</td>' : '<td><span class="chip ' + (x.tipe === 'cuti' ? 'mint' : 'blue') + '">' + esc(x.jenis) + '</span></td>';
    const quota = lembur ? '' : '<td class="muted">' + (x.sisa != null ? 'Sisa ' + x.sisa + ' hari' : '—') + '</td>';
    return '<tr data-id="' + x.id + '"><td>' + personCell(x) + '</td>' + (lembur ? '<td>' + when + '</td>' + mid : mid + '<td>' + when + '</td>' + quota) +
      '<td style="max-width:240px"><div style="font-size:12.5px;overflow-wrap:anywhere">' + esc(x.alasan) + '</div>' + (x.lampiran ? '<button class="linkbtn" data-att="' + x.id + '">' + ic('clip', 'sm') + ' Lampiran</button>' : '') + '</td><td>' + chipS(x.status) + (x.tahap ? '<div class="muted" style="font-size:11px;margin-top:3px">' + (x.tahap === 'atasan' ? 'Menunggu atasan' : 'Disetujui atasan' + (x.atasan_nama ? ' (' + esc(x.atasan_nama) + ')' : '') + ', menunggu HR') + '</div>' : '') + '</td><td class="r">' + act + '</td></tr>';
  }).join('');
  const head = lembur ? [['Karyawan'], ['Tanggal & Jam'], ['Durasi & Tarif'], ['Alasan Lembur'], ['Status'], ['Aksi', 'r']] : [['Karyawan'], ['Jenis'], ['Tanggal & Durasi'], ['Kuota'], ['Alasan & Lampiran'], ['Status'], ['Aksi', 'r']];
  return tblWrap(head, rows || emptyRow(head.length, 'Tidak ada pengajuan pada filter ini.'), pagerHtml(r.page, r.pageSize, r.total, 'pengajuan'));
}
function bindApproval(el, reload) {
  on(el, 'click', '[data-act]', b => decideQuick(b, b.closest('[data-id]').dataset.id, b.dataset.act, reload));
  on(el, 'click', '[data-att]', b => busy(b, async () => { const f = await api('lv.attachment', { id: b.dataset.att }); download(f.name, f.mime, f.data); }));
  on(el, 'click', '[data-detail]', b => { const tr = b.closest('tr'); modal({ title: 'Detail pengajuan', body: '<div style="font-size:13.5px;line-height:1.6">' + tr.children[0].innerHTML + '<hr style="border:0;border-top:1px solid var(--line2);margin:10px 0">' + tr.children[tr.children.length - 3].innerHTML + '<div style="margin-top:8px">Status: ' + tr.children[tr.children.length - 2].innerHTML + '</div></div>', actions: [{ label: 'Tutup', onClick: () => true }] }); });
}
VIEWS.req = {
  shell: 'd',
  async render(el, p) {
    const st = { tipe: 'cuti', status: (p && p.status) || 'semua', filter: (p && p.status) || 'semua', q: '', jenis: '', periode: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7), page: 1 };
    const lp = listPage(el, 'lv.all', st, (r) => {
      const s = r.stats, c = r.counts;
      return dHead('Daftar & Persetujuan Pengajuan', 'Cuti, izin &amp; sakit periode ' + esc(r.periode) + ' · Tersinkron ke tab <span class="mono">Cuti_Izin</span> &amp; rekap absensi',
        (S.boot.user.isAdmin ? '<button class="btn sm teal" data-go="ajuan">' + ic('history') + 'Alur persetujuan</button>' : '') + '<input class="in" type="month" data-st="periode" value="' + esc(r.periode) + '" style="width:auto"><button class="btn sm" id="x-exp">' + ic('download') + 'Ekspor Rekap</button><button class="btn primary sm" data-go="quota">' + ic('sliders') + 'Atur Kuota Cuti</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Menunggu Persetujuan', s.menunggu, 'Perlu ditinjau', '<span class="chip amber">Perlu Tinjau</span>', 'a') + dStat('Cuti Disetujui', s.cutiHari + ' hari', 'Bulan ini') + dStat('Izin & Sakit', s.izinSakit + ' berkas', s.berkas + ' lampiran tersimpan di Drive') + dStat('Sinkronisasi Sheet', '<span style="font-size:20px">Cuti_Izin</span>', 'Tab Spreadsheet', '<span class="chip mint">Aktif</span>') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama karyawan atau NIK...') + '<select class="in" data-st="jenis" style="width:auto"><option value="">Semua Jenis</option>' + r.jenisOptions.map(j => '<option value="' + j.id + '"' + (st.jenis === j.id ? ' selected' : '') + '>' + esc(j.nama) + '</option>').join('') + '</select>' +
        filterChips([['semua', 'Semua', c.semua], ['Menunggu', 'Menunggu', c.Menunggu], ['Disetujui', 'Disetujui', c.Disetujui], ['Ditolak', 'Ditolak', c.Ditolak]], st.status) + '</div>' + approvalTable(r, st, false);
    });
    await lp.load();
    bindApproval(el, lp.safe);
    on(el, 'click', '#x-exp', b => busy(b, async () => saveFile(await api('rpt.file', { kode: 'cuti_rekap', periode: st.periode, fmt: 'csv' }))));
  }
};

/* ============================ ALUR PERSETUJUAN (HR & Super Admin) ============================ */
const TL_ICON = { ok: 'check', no: 'x', wait: 'clock', skip: '', next: '' };
const TL_TEXT = { ok: 'Disetujui', no: 'Ditolak', wait: 'Menunggu', skip: 'Dilewati', next: 'Belum' };
function tlHtml(steps) {
  return '<ol class="tl3">' + steps.map((s, i) => {
    const who = ['Diajukan', 'Atasan', 'HR'][i], state = i === 0 ? 'Terkirim' : TL_TEXT[s.s];
    return '<li class="tl-' + s.s + '"><span class="tl-dot">' + (TL_ICON[s.s] ? ic(TL_ICON[s.s], 'sm') : '') + '</span><b>' + who + ' · ' + state + '</b><span>' + esc(s.who) + '</span>' +
      (s.at ? '<span class="muted">' + esc(fmtStamp(s.at)) + '</span>' : '') + (s.note ? '<em>' + esc(s.note) + '</em>' : '') + '</li>';
  }).join('') + '</ol>';
}
VIEWS.ajuan = {
  shell: 'd',
  async render(el, p) {
    const st = { status: (p && p.status) || 'semua', filter: (p && p.status) || 'semua', q: '', grup: '', periode: todayStr().slice(0, 7), page: 1 };
    if (!S.boot.user.isAdmin) { el.innerHTML = '<div class="empty">Halaman ini khusus HR dan Super Admin.</div>'; return; }
    const lp = listPage(el, 'lv.track', st, r => {
      const c = r.counts;
      const cards = r.items.map(x => '<article class="card ajuan"><div class="ajuan-top">' + avatarHtml('sm', x.initials) + '<div class="ajuan-who"><b>' + esc(x.nama) + '</b><span class="muted">' + esc(x.nik) + (x.jabatan ? ' · ' + esc(x.jabatan) : '') + '</span></div><div class="ajuan-what"><span class="chip blue">' + esc(x.jenis) + '</span><span class="muted">' + esc(x.rincian) + '</span></div></div>' +
        (x.alasan ? '<div class="ajuan-why">' + esc(x.alasan) + '</div>' : '') + tlHtml(x.steps) + '</article>').join('');
      return backLink('req', 'Kembali ke Daftar Pengajuan') + dHead('Alur Persetujuan', 'Seluruh pengajuan karyawan beserta posisi persetujuannya',
        '<input class="in" type="month" id="tr-per" value="' + esc(st.periode) + '" style="width:auto">') +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama, NIK, atau jenis...') + '<select class="in" data-st="grup" style="width:auto">' + [['', 'Semua jenis'], ['cuti', 'Cuti, izin, sakit'], ['lembur', 'Lembur'], ['koreksi', 'Koreksi absen']].concat(r.adaBa ? [['ba', 'Berita acara']] : []).concat([['profil', 'Perubahan profil']]).map(o => '<option value="' + o[0] + '"' + (st.grup === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
        filterChips([['semua', 'Semua', c.semua], ['atasan', 'Menunggu atasan', c.atasan], ['hrd', 'Menunggu HR', c.hrd], ['Disetujui', 'Disetujui', c.Disetujui], ['Ditolak', 'Ditolak', c.Ditolak]], st.status) + '</div>' +
        (cards || '<div class="card empty">Tidak ada pengajuan pada pilihan ini.</div>') + pagerHtml(r.page, r.pageSize, r.total, 'pengajuan');
    });
    on(el, 'change', '#tr-per', i => { st.periode = i.value; st.page = 1; lp.safe(); });
    await lp.load();
  }
};

/* ============================ LEMBUR (HR) ============================ */
VIEWS.lembur = {
  shell: 'd',
  async render(el, p) {
    const st = { tipe: 'lembur', status: (p && p.status) || 'semua', filter: (p && p.status) || 'semua', q: '', periode: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7), page: 1 };
    let emps = [];
    const lp = listPage(el, 'lv.all', st, r => {
      const s = r.stats, c = r.counts; emps = r.employees || emps;
      return dHead('Pencatatan & Persetujuan Lembur', 'Periode ' + esc(r.periode) + ' · Perhitungan otomatis tarif lembur ke tab <span class="mono">Lembur</span> &amp; Payroll',
        '<input class="in" type="month" data-st="periode" value="' + esc(r.periode) + '" style="width:auto"><button class="btn sm" id="x-exp">' + ic('download') + 'Ekspor Rekap</button><button class="btn primary sm" id="x-new">' + ic('plus') + 'Catat Lembur Manual</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Menunggu Persetujuan', s.menunggu, 'Pengajuan lembur', '<span class="chip amber">Perlu Tinjau</span>', 'a') + dStat('Total Jam Disetujui', dfmt(s.jam) + ' jam', 'Periode ' + esc(r.periode)) + dStat('Estimasi Upah Lembur', s.upah == null ? '—' : rp(s.upah), s.upah == null ? 'Khusus pengelola gaji' : 'Masuk payroll periode ini') + dStat('Sinkronisasi Payroll', 'Otomatis', 'Lembur disetujui masuk hitung gaji', '<span class="chip mint">Aktif</span>') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama karyawan atau NIK...') + filterChips([['semua', 'Semua', c.semua], ['Menunggu', 'Menunggu', c.Menunggu], ['Disetujui', 'Disetujui', c.Disetujui], ['Ditolak', 'Ditolak', c.Ditolak]], st.status) + '</div>' + approvalTable(r, st, true);
    });
    await lp.load();
    bindApproval(el, lp.safe);
    on(el, 'click', '#x-exp', b => busy(b, async () => saveFile(await api('rpt.file', { kode: 'lem_rinci', periode: st.periode, fmt: 'csv' }))));
    on(el, 'click', '#x-new', () => {
      const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      modal({ title: 'Catat lembur manual', body: fldHtml('lm-e', 'Karyawan', sel('lm-e', emps.map(e => [e.id, e.nama + ' (' + e.nik + ')']), '')) + '<div class="fgrid">' + fldHtml('lm-d', 'Tanggal', inp('lm-d', today, 'date', 'max="' + today + '"')) + fldHtml('lm-a', 'Jam mulai', inp('lm-a', '17:00', 'time')) + fldHtml('lm-b', 'Jam selesai', inp('lm-b', '19:00', 'time')) + '</div>' + fldHtml('lm-r', 'Alasan', '<textarea class="in" id="lm-r" maxlength="300" placeholder="Pekerjaan yang diselesaikan"></textarea>'),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async (m) => { try { await api('lv.manual', { karyawan_id: val('lm-e', m.el), tanggal: val('lm-d', m.el), jam_mulai: val('lm-a', m.el), jam_selesai: val('lm-b', m.el), alasan: val('lm-r', m.el) }); toast('Lembur dicatat.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    });
  }
};

/* ============================ KUOTA CUTI ============================ */
VIEWS.quota = {
  shell: 'd',
  async render(el) {
    const st = { q: '', dept: '', page: 1, tahun: new Date().getFullYear() }, adj = {}; let pol = null;
    const lp = listPage(el, 'quota.get', st, r => {
      if (!pol) pol = Object.assign({}, r.policy);
      const rows = r.items.map(x => { const a = adj[x.id] || 0, jat = x.jatah + a, sisa = x.sisa + a;
        return '<tr data-id="' + x.id + '"><td>' + personCell(x) + '</td><td>' + esc(x.departemen) + ' · ' + esc(x.status_kerja) + '</td><td>' + jat + ' hari' + (a ? ' <span class="chip blue">' + (a > 0 ? '+' : '') + a + '</span>' : '') + '</td><td>' + x.terpakai + ' hari</td><td><span class="chip ' + (sisa <= 2 ? 'amber' : 'mint') + '">' + sisa + ' hari</span></td><td class="r"><span class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm" data-adj="-1" aria-label="Kurangi">−</button><button class="btn sm" data-adj="1" aria-label="Tambah">+</button></span></td></tr>'; }).join('');
      return backLink('req', 'Kembali ke Daftar Pengajuan') + dHead('Atur Kuota Cuti Tahunan', 'Kebijakan cuti tahunan ' + r.tahun + ' &amp; penyesuaian saldo per karyawan · Tersinkron ke tab <span class="mono">Kuota_Cuti</span>',
        '<button class="btn sm" id="q-reset">' + ic('refresh') + 'Reset Kuota ' + (r.tahun + 1) + '</button><button class="btn primary sm" id="q-save">' + ic('check') + 'Simpan ke Google Sheet</button>') +
        '<div class="card" style="margin-bottom:16px"><div class="row between"><h3 class="h-title">Kebijakan Kuota Cuti Standar</h3><span class="chip mint">Berlaku untuk ' + r.aktif + ' karyawan aktif</span></div><div class="grid3" style="margin-top:12px">' +
        fldHtml('p-j', 'Jatah Cuti Tahunan (hari)', inp('p-j', pol.jatah, 'number', 'min="0" max="60"')) + fldHtml('p-c', 'Maks. Carry-Over ke Tahun Berikut', inp('p-c', pol.carry, 'number', 'min="0" max="30"')) + fldHtml('p-m', 'Masa Kerja Minimum (bulan)', inp('p-m', pol.masaMin, 'number', 'min="0" max="36"')) + '</div></div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama atau NIK...') + '<select class="in" data-st="dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + d.id + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select><span class="chip mint">Tahun Buku: ' + r.tahun + '</span></div>' +
        tblWrap([['Karyawan'], ['Divisi & Status'], ['Jatah ' + r.tahun], ['Terpakai'], ['Sisa Kuota'], ['Penyesuaian', 'r']], rows || emptyRow(6), pagerHtml(r.page, r.pageSize, r.total, 'karyawan aktif'));
    });
    await lp.load();
    on(el, 'click', '[data-adj]', b => { const id = b.closest('tr').dataset.id; adj[id] = (adj[id] || 0) + (+b.dataset.adj); pol = readPol(); lp.safe(); });
    const readPol = () => ({ jatah: +($('#p-j', el) || {}).value, carry: +($('#p-c', el) || {}).value, masaMin: +($('#p-m', el) || {}).value });
    on(el, 'click', '#q-save', b => { const sent = Object.assign({}, adj), p = { tahun: st.tahun, policy: readPol(), adj: Object.keys(sent).map(id => ({ id, delta: sent[id] })) }; kirim(() => api('quota.save', p), { btn: b, msg: 'Kuota disimpan.', ok: () => { Object.keys(sent).forEach(k => { adj[k] -= sent[k]; if (!adj[k]) delete adj[k]; }); pol = null; lp.safe(); } }); });
    on(el, 'click', '#q-reset', async b => { if (!await confirmDlg('Reset kuota ' + (st.tahun + 1) + '?', 'Saldo tahun ' + (st.tahun + 1) + ' dibuat untuk semua karyawan aktif dengan carry-over sesuai kebijakan. Yang sudah ada tidak diubah.', 'Reset')) return; busy(b, async () => { const r = await api('quota.reset', { tahun: st.tahun + 1 }); toast(r.dibuat + ' saldo dibuat.', 'ok'); }); });
  }
};

/* ============================ MONITORING ABSENSI & FOTO ============================ */
VIEWS.att = {
  shell: 'd',
  async render(el, p) {
    const st = { tanggal: (p && p.tanggal) || '', tanggal0: (p && p.tanggal) ? 1 : 0, q: '', status: (p && p.status) || '', page: 1, pageSize: 12 }; let sel_ = null, cur = null;
    const lokasi = x => /WFA/i.test(x.sumber || '') ? ['WFA/WFH', 'blue'] : (x.sumber === 'GPS luar kantor' || /disetujui atasan/i.test(x.sumber || '')) ? ['Luar Kantor', 'amber'] : x.jam_masuk ? ['Di Kantor', 'mint'] : ['—', ''];
    const rowAct = (x, r) => {
      let h = '';
      if (x.ba) { const w = x.ba.status === 'Menunggu Atasan'; h += icoBtn(w ? 'eye' : 'file', 'data-bareview="' + x.ba.id + '"', w ? 'Berita acara menunggu TTD atasan' : 'Tinjau berita acara (' + x.ba.status + ')', w ? '' : 'primary'); }
      if (x.pending) h += icoBtn('warn', 'data-alpa="' + x.id + '"' + (r.canDecide ? '' : ' disabled'), r.canDecide ? 'Tindakan HR: alpa / hadir / sakit / izin' : 'Bisa diputuskan setelah jam pulang (' + r.jamPulang + ')');
      else if (/^HRD \(/.test(x.alpaSumber || '') || (x.status === 'Alpa' && x.alpaSumber === 'Sistem')) h += icoBtn('refresh', 'data-unalpa="' + x.id + '"', 'Batalkan keputusan HR');
      return h;
    };
    const draw = async (keep) => {
      let r = await apiRetry('att.list', st);
      for (let i = 0; i < 6 && !st.tanggal0 && !r.hariKerja; i++) { st.tanggal = Util_addDays(r.tanggal, -1); r = await apiRetry('att.list', st); }
      st.tanggal0 = 1; st.tanggal = r.tanggal; cur = r; const s = r.summary;
      const past = r.tanggal < r.hariIni, pk = past ? 'Belum Konfirmasi' : 'Belum Absen';
      const chips = [['', 'Semua', r.total], ['Tepat Waktu', 'Tepat Waktu', s.tepat], ['Terlambat', 'Terlambat', s.terlambat], [pk, pk, s.belum], ['Alpa', 'Alpa', s.alpa]];
      el.innerHTML = dHead('Monitoring Absensi', esc(fmtDateLong(r.tanggal)) + ' · ' + s.hadir + ' hadir · ' + s.cutiIzin + ' cuti · ' + s.belum + (past ? ' belum dikonfirmasi' : ' belum absen') + (s.alpa ? ' · ' + s.alpa + ' alpa' : '') + (r.libur ? ' · Libur: ' + esc(r.libur) : ''), (r.canDecide && s.belum ? '<button class="btn sm" id="a-alpa-all">' + ic('warn', 'sm') + 'Tindakan HR (' + s.belum + ')</button>' : '') + '<input class="in" type="date" id="a-date" value="' + esc(r.tanggal) + '" style="width:auto">') +
        '<div class="toolbar">' + searchBox(st.q) + '<div class="pills">' + chips.map(c => '<button class="pill ' + (st.status === c[0] ? 'on' : '') + '" data-f="' + esc(c[0]) + '">' + c[1] + (c[2] !== undefined ? ' (' + c[2] + ')' : '') + '</button>').join('') + '</div></div>' +
        '<div class="twocol"><div>' + tblWrap([['Foto & Karyawan'], ['Masuk'], ['Pulang'], ['Lokasi'], ['Status'], ['Aksi', 'r']], r.items.map(x => { const l = lokasi(x); return '<tr data-e="' + x.id + '" style="cursor:pointer;' + (sel_ === x.id ? 'background:var(--peach)' : '') + '"><td><div class="row" style="gap:10px"><div class="avatar sm">' + esc(x.initials) + '</div><div><b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(x.nik) + ' · ' + esc(x.departemen) + '</div></div></div></td><td class="mono">' + esc(x.jam_masuk || '--:--') + '</td><td class="mono">' + esc(x.jam_pulang || '--:--') + '</td><td><span class="chip ' + l[1] + '">' + l[0] + '</span></td><td>' + statusChip(x.status) + '</td><td class="r" style="white-space:nowrap">' + rowAct(x, r) + '</td></tr>'; }).join('') || emptyRow(6, 'Tidak ada data.'), pagerHtml(r.page, r.pageSize, r.total, 'karyawan')) + '</div>' +
        '<div class="card" id="a-side"><div class="empty">Pilih karyawan untuk melihat foto selfie dan koordinat.</div></div></div>';
      if (keep) { const q = $('#q', el); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      if (sel_) showSide(sel_);
    };
    const showSide = async id => {
      sel_ = id; const x = cur.items.find(i => i.id === id), box = $('#a-side', el); if (!x) return;
      $$('tr[data-e]', el).forEach(tr => tr.style.background = tr.dataset.e === id ? 'var(--peach)' : '');
      box.innerHTML = '<div class="row between"><b>' + esc(x.nama) + ' (' + esc(x.nik) + ')</b>' + statusChip(x.status) + '</div><div class="muted" style="font-size:12px;margin-bottom:10px">' + esc(x.jabatan) + '</div><div id="a-photo" class="skel" style="height:260px;border-radius:14px"></div>' +
        '<div class="fgrid" style="margin-top:12px"><div><div class="muted" style="font-size:11px">Jam Masuk</div><b class="mono">' + esc(x.jam_masuk || '--:--') + ' WIB</b></div><div><div class="muted" style="font-size:11px">Jam Pulang</div><b class="mono">' + esc(x.jam_pulang || '--:--') + ' WIB</b></div></div><div class="muted" style="font-size:12px;margin-top:8px">Jarak dari kantor: ' + (x.jarak || 0) + ' m · Sumber: ' + esc(x.sumber || '-') + '</div>';
      const ph = $('#a-photo', el);
      if (!x.foto) { ph.className = 'empty'; ph.style.cssText = 'height:160px;background:var(--sand);border-radius:14px;display:grid;place-items:center'; ph.textContent = x.jam_masuk ? 'Foto selfie tidak tersimpan.' : 'Belum ada absen.'; return; }
      try { const f = await api('att.photo', { karyawan_id: id, tanggal: cur.tanggal }); if (sel_ !== id) return; ph.className = ''; ph.style.cssText = ''; ph.innerHTML = '<img alt="Selfie ' + esc(x.nama) + '" style="width:100%;border-radius:14px;display:block" src="data:' + f.mime + ';base64,' + f.data + '"><div class="mono muted" style="font-size:11.5px;margin-top:8px">' + esc(f.lat) + ', ' + esc(f.lng) + '</div>'; }
      catch (e) { ph.className = 'empty'; ph.textContent = e.message; }
    };
    const safe = k => draw(k).catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    el.innerHTML = loadingHtml(6); await draw();
    el.addEventListener('change', e => { if (e.target.id === 'a-date' && e.target.value) { st.tanggal = e.target.value; st.tanggal0 = 1; st.page = 1; sel_ = null; safe(); } });
    el.addEventListener('input', debounce(e => { if (e.target.id === 'q') { st.q = e.target.value; st.page = 1; safe(true); } }, 350));
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; safe(); });
    on(el, 'click', '[data-f]', b => { st.status = b.dataset.f; st.page = 1; safe(); });
    on(el, 'click', 'tr[data-e]', (tr, ev) => { if (ev.target.closest('button')) return; showSide(tr.dataset.e); });
    const alpaDlg = async ids => {
      let items, opsi = cur.opsi || [];
      if (ids) items = ids.map(id => cur.items.find(i => i.id === id)).filter(Boolean).map(i => ({ id: i.id, nama: i.nama, nik: i.nik, departemen: i.departemen, ba: i.ba }));
      else { const pr = await api('att.pending', { tanggal: cur.tanggal }); items = pr.items; opsi = pr.opsi || opsi; }
      if (!items.length) return toast('Tidak ada karyawan yang perlu diputuskan.', 'ok');
      const list = items.map(i => '<label class="row" style="gap:10px;padding:7px 0;border-bottom:1px solid var(--line2);cursor:pointer"><input type="checkbox" data-ai="' + esc(i.id) + '"' + (i.ba && i.ba.status !== 'Menunggu Atasan' ? ' disabled' : ' checked') + '><span><b>' + esc(i.nama) + '</b> <span class="muted mono" style="font-size:11.5px">' + esc(i.nik) + (i.departemen ? ' · ' + esc(i.departemen) : '') + '</span>' + (i.ba ? '<span class="muted" style="display:block;font-size:12px">' + (i.ba.status === 'Menunggu Atasan' ? 'Ada berita acara, menunggu TTD atasan' : 'Berita acara menunggu keputusan HRD (putuskan lewat tombol berita acara)') + '</span>' : '') + '</span></label>').join('');
      const opts = opsi.map((o, n) => '<label class="row" style="gap:8px;padding:5px 0;cursor:pointer"><input type="radio" name="al-o" value="' + esc(o.k) + '"' + (n === 0 ? ' checked' : '') + '><span>' + esc(o.label) + (o.alpa ? ' <span class="muted" style="font-size:11.5px">— dihitung potongan di payroll</span>' : '') + '</span></label>').join('');
      modal({ title: 'Tindakan HR: tidak absen', sub: fmtDateLong(cur.tanggal), wide: items.length > 6,
        body: '<div style="max-height:220px;overflow:auto;margin-bottom:12px">' + list + '</div><div class="sect" style="margin:0 0 4px">Tindakan</div>' + opts + '<div style="margin-top:10px">' + fldHtml('al-n', 'Catatan (opsional)', inp('al-n', '', 'text', 'maxlength="200" placeholder="Mis. tidak ada kabar"')) + '</div>',
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan Keputusan', cls: 'primary', onClick: async m => {
          const sel = Array.from($$('input[data-ai]:checked', m.el)).map(c => c.dataset.ai), op = ($('input[name=al-o]:checked', m.el) || {}).value;
          if (!sel.length) { toast('Pilih minimal satu karyawan.', 'err'); return false; }
          const tgl = cur.tanggal, note = val('al-n', m.el);
          sel.forEach(id => { const tr = el.querySelector('tr[data-e="' + id + '"]'); if (tr) tr.style.opacity = '.45'; });
          api('att.tindak', { tanggal: tgl, ids: sel, opsi: op, catatan: note }).then(r2 => { toast(r2.ditandai + ' karyawan: ' + r2.label + '.', 'ok'); safe(); }, e => { toast(e.message, 'err'); safe(); });
          return true; } }] });
    };
    on(el, 'click', '[data-bareview]', b => busy(b, () => baReviewDlg(b.dataset.bareview, safe)));
    on(el, 'click', '[data-alpa]', b => alpaDlg([b.dataset.alpa]).catch(e => toast(e.message, 'err')));
    on(el, 'click', '#a-alpa-all', b => busy(b, () => alpaDlg(null)));
    on(el, 'click', '[data-unalpa]', async b => { if (await confirmDlg('Batalkan keputusan HR?', 'Hari ini kembali menjadi "Belum Konfirmasi" sampai HR memutuskan lagi.', 'Batalkan')) busy(b, async () => { try { await api('att.tindak.undo', { karyawan_id: b.dataset.unalpa, tanggal: cur.tanggal }); toast('Keputusan dibatalkan.', 'ok'); safe(); } catch (e) { toast(e.message, 'err'); } }); });
  }
};
function Util_addDays(s, n) { const d = dp(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/* ============================ REKRUTMEN ============================ */
VIEWS.rec = {
  shell: 'd',
  async render(el) {
    el.innerHTML = dHead('Dashboard Rekrutmen', '') + loadingHtml(5);
    const draw = async () => {
      const r = await apiRetry('rec.dash'), s = r.stats, canDirection = S.boot.user.isSuper;
      const maxP = Math.max(1, ...r.pipeline.map(p => p.jumlah));
      el.innerHTML = dHead('Dashboard Rekrutmen', 'Khusus Super Admin &amp; HR · Lowongan aktif, pipeline pelamar, dan persetujuan permintaan karyawan',
        '<button class="btn sm" id="r-pdf">' + ic('download') + 'Ekspor PDF</button><button class="btn sm" id="r-xls">' + ic('sheet') + 'Ekspor Excel</button><button class="btn primary sm" id="r-new">' + ic('plus') + 'Buat Lowongan Baru</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Lowongan Aktif', s.aktif, s.pkwt + ' PKWT · ' + s.pkwtt + ' PKWTT', '<span class="chip mint">Tayang</span>') + dStat('Total Pelamar Masuk', s.pelamar, 'Bulan ini +' + s.pelamarBaru, '<span class="chip blue">+' + s.pelamarBaru + ' Baru</span>') +
        dStat('Lead Time Pemenuhan', s.leadTime ? s.leadTime + ' Hari' : '—', 'Rata-rata pengajuan s/d masuk', '<span class="chip">SLA ' + s.slaDefault + ' Hr</span>') + dStat('Permintaan Karyawan', s.menunggu, 'Total kebutuhan ' + s.kebutuhan + ' posisi', '<span class="chip amber">' + s.menunggu + ' Menunggu</span>', 'a') + '</div>' +
        '<div class="twocol"><div class="card" data-sec="permintaan"><h3 class="h-title">Pengajuan Permintaan Karyawan</h3><div class="h-sub">Permintaan tenaga kerja baru &amp; panduan lead time pemenuhan</div><div style="margin-top:8px">' +
        (r.permintaan.map(p => '<div class="lrow" data-id="' + p.id + '"><div class="lmain"><div class="row" style="gap:8px;flex-wrap:wrap"><b>' + esc(p.posisi) + '</b>' + chipS(p.status === 'Disetujui' ? 'Disetujui' : p.status) + (p.status === 'Disetujui' ? '<span class="chip mint">Tayang</span>' : '') + '</div><div class="ldet">Divisi ' + esc(p.divisi) + ' · ' + p.jumlah + ' posisi (' + esc(p.status_kerja) + ') · Pemohon: ' + esc(p.pemohon) + '</div><div class="lalasan">Alasan: ' + esc(p.alasan || '-') + ' · Target SLA ' + p.target_sla + ' hari</div>' +
          (p.status === 'Disetujui' ? '<div class="lwarn" style="color:' + (p.lewatSla ? 'var(--red)' : 'var(--teal)') + '">Lead time berjalan ' + p.hari + ' hari · ' + p.pelamar + ' pelamar · ' + p.diterima + ' diterima</div>' : '') + '</div><div class="lact">' +
          (p.status === 'Disetujui' ? '<button class="btn sm" data-pel="' + p.id + '">Lihat Pelamar</button>' : (p.status === 'Menunggu Direksi' && !canDirection ? '<span class="muted" style="font-size:12px">Menunggu Super Admin</span>' : '<button class="btn sm teal" data-act="setuju">Setujui</button><button class="btn sm" data-act="tolak">Tolak</button>')) + '</div></div>').join('') || '<div class="empty">Belum ada permintaan.</div>') + '</div></div>' +
        '<div class="col" style="gap:18px"><div class="card"><div class="row between"><h3 class="h-title">Pipeline Tahap Seleksi</h3><span class="muted" style="font-size:12px">' + s.pelamar + ' pelamar</span></div><div style="margin-top:12px">' + r.pipeline.map(p => '<div style="margin-bottom:12px"><div class="row between" style="font-size:12.5px;margin-bottom:5px"><span>' + esc(p.tahap) + '</span><b>' + p.jumlah + ' pelamar</b></div><div class="prog"><i style="width:' + Math.round(p.jumlah / maxP * 100) + '%"></i></div></div>').join('') + '</div></div>' +
        '<div class="card"><div class="row between"><h3 class="h-title">Wawancara Terdekat</h3><span class="muted" style="font-size:12px">Minggu ini</span></div><div style="margin-top:8px">' + (r.wawancara.map(w => '<div class="row between" style="padding:9px 12px;background:var(--sand);border-radius:12px;margin-bottom:8px"><div><b style="font-size:13px">' + esc(w.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(w.posisi) + ' · ' + esc(fmtDM(w.waktu)) + ', ' + esc(w.waktu.slice(11, 16)) + ' WIB</div></div><span class="chip blue">' + esc(w.media || '-') + '</span></div>').join('') || '<div class="empty">Tidak ada jadwal.</div>') + '</div></div></div></div>' +
        '<div class="card" data-sec="lead" style="margin-top:18px"><div class="row between"><h3 class="h-title">Lead Time Pemenuhan per Posisi</h3><span class="chip">Rata-rata ' + (s.leadTime || '-') + ' Hari</span></div>' +
        tblWrap([['Posisi & Divisi'], ['Pemenuhan'], ['Target SLA'], ['Lead Time'], ['Status']], r.leadtime.map(p => '<tr><td><b>' + esc(p.posisi) + '</b><div class="muted" style="font-size:11px">' + esc(p.divisi) + ' · ' + esc(p.status_kerja) + '</div></td><td>' + p.diterima + ' / ' + p.jumlah + '</td><td>' + p.target_sla + ' Hari</td><td><div class="prog" style="width:140px;display:inline-block;vertical-align:middle"><i style="width:' + Math.min(100, Math.round(p.hari / p.target_sla * 100)) + '%;background:' + (p.lewatSla ? 'var(--red)' : 'var(--teal)') + '"></i></div> <span class="mono" style="font-size:12px">' + p.hari + ' Hari</span></td><td>' + chipS(p.lewatSla ? 'Melewati SLA' : 'Sesuai SLA') + '</td></tr>').join('') || emptyRow(5)) + '</div>';
      const kolom = ['Posisi', 'Divisi', 'Jenis', 'Kebutuhan', 'Diterima', 'Target SLA', 'Lead Time', 'Status'], baris = r.leadtime.map(p => [p.posisi, p.divisi, p.status_kerja, p.jumlah, p.diterima, p.target_sla, p.hari, p.lewatSla ? 'Melewati SLA' : 'Sesuai SLA']);
      $('#r-pdf').onclick = e => busy(e.currentTarget, () => exportPdf('Lead Time Rekrutmen', 'Pemenuhan per posisi', kolom, baris));
      $('#r-xls').onclick = () => exportCsv('Rekrutmen_LeadTime', kolom, baris);
      $('#r-new').onclick = () => modal({ title: 'Buat lowongan baru', body: fldHtml('n-p', 'Posisi', inp('n-p', '', 'text', 'maxlength="80"')) + '<div class="fgrid">' + fldHtml('n-d', 'Divisi', inp('n-d', '', 'text', 'maxlength="80"')) + fldHtml('n-n', 'Jumlah', inp('n-n', 1, 'number', 'min="1" max="50"')) + fldHtml('n-s', 'Jenis', sel('n-s', [['PKWT', 'PKWT'], ['PKWTT', 'PKWTT']], 'PKWT')) + fldHtml('n-t', 'Target SLA (hari)', inp('n-t', s.slaDefault, 'number', 'min="1"')) + '</div>' + fldHtml('n-a', 'Alasan kebutuhan', '<textarea class="in" id="n-a" maxlength="300"></textarea>'),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Buat', cls: 'primary', onClick: async m => { try { await api('rec.request', { posisi: val('n-p', m.el), divisi: val('n-d', m.el), jumlah: val('n-n', m.el), status_kerja: val('n-s', m.el), target_sla: val('n-t', m.el), alasan: val('n-a', m.el) }); toast('Lowongan dibuat.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    };
    await draw();
    on(el, 'click', '[data-act]', async b => {
      const id = b.closest('[data-id]').dataset.id;
      await busy(b, async () => { const r = await api('rec.decide', { id, aksi: b.dataset.act }); toast('Permintaan: ' + r.status + '.', 'ok'); draw(); });
    });
    on(el, 'click', '[data-pel]', async b => {
      const id = b.dataset.pel, show = async () => {
        const r = await api('rec.applicants', { id });
        const m = modal({ title: 'Pelamar · ' + r.lowongan.posisi, sub: r.items.length + ' pelamar', wide: true, body: '<div id="pl-b">' + (r.items.map(p => '<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line2);gap:10px"><div><b>' + esc(p.nama) + '</b><div class="muted" style="font-size:11.5px">Masuk ' + esc(fmtDate(p.tgl)) + (p.wawancara_at ? ' · Wawancara ' + esc(p.wawancara_at.slice(0, 16)) : '') + '</div></div><select class="in" data-p="' + p.id + '" style="width:auto">' + r.tahap.map(t => '<option' + (t === p.tahap ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div>').join('') || '<div class="empty">Belum ada pelamar.</div>') + '</div><div class="row" style="gap:8px;margin-top:12px"><input class="in" id="pl-n" placeholder="Nama pelamar baru" maxlength="80"><button class="btn primary sm" id="pl-add">Tambah</button></div>', actions: [{ label: 'Tutup', onClick: () => { draw(); return true; } }] });
        $('#pl-add', m.el).onclick = async () => { const n = val('pl-n', m.el); if (!n) return; try { await api('rec.applicantSave', { lowongan_id: id, nama: n }); m.close(); show(); } catch (e) { toast(e.message, 'err'); } };
        m.el.addEventListener('change', async e => { const p = e.target.dataset.p; if (!p) return; try { await api('rec.applicantSave', { lowongan_id: id, id: p, tahap: e.target.value }); toast('Tahap diperbarui.', 'ok'); } catch (x) { toast(x.message, 'err'); } });
      };
      show().catch(e => toast(e.message, 'err'));
    });
  }
};

/* ---------- bantuan kontrak: lencana, durasi otomatis, perpanjang ---------- */
const ktrRowStatus = k => k.status === 'Aktif' ? ktrBadge(k.jenis, 'Aktif') : '<span class="st-badge st-arsip">' + esc(k.status) + '</span>';
function ktrBadge(jenis, status) {
  const pk = /^PKWT(-\d+)?$/.test(jenis || '');
  let c = 'kontrak', t = 'Kontrak';
  if (jenis === 'PKWTT') { c = 'tetap'; t = 'Tetap'; }
  else if (status === 'Segera Habis') { c = 'habis'; t = 'Segera habis'; }
  else if (jenis === 'Probation') { c = 'prob'; t = status === 'Evaluasi Probation' ? 'Evaluasi probation' : 'Probation'; }
  else if (jenis === 'Magang') { c = 'magang'; t = 'Magang'; }
  if (status && ['Aktif', 'Tetap', 'Segera Habis', 'Evaluasi Probation'].indexOf(status) < 0) { c = 'arsip'; t = status; }
  else if (!pk && jenis !== 'PKWTT' && jenis !== 'Probation' && jenis !== 'Magang') t = jenis;
  return '<span class="st-badge st-' + c + '">' + esc(t) + '</span>';
}
const KTR_DUR = [['', 'Pilih tanggal manual'], ['3', '3 bulan'], ['6', '6 bulan'], ['12', '1 tahun'], ['24', '2 tahun'], ['36', '3 tahun'], ['x', 'Tentukan sendiri']];
const ktrOwnFld = pre => '<div class="dur-own" id="' + pre + '-own" hidden>' + fldHtml(pre + '-n', 'Jumlah', inp(pre + '-n', '', 'number', 'min="1" inputmode="numeric"')) + fldHtml(pre + '-u', 'Satuan', sel(pre + '-u', [['hari', 'Hari'], ['bulan', 'Bulan'], ['tahun', 'Tahun']], 'bulan')) + '</div>';
const ktrDurFld = pre => fldHtml(pre + '-d', 'Lama kontrak (opsional)', sel(pre + '-d', KTR_DUR, '')) + ktrOwnFld(pre);
function ktrEndOwn(mulai, n, unit) {
  n = Math.floor(+n);
  if (!mulai || !(n > 0)) return '';
  if (unit !== 'hari') return ktrEndDate(mulai, unit === 'tahun' ? n * 12 : n);
  const d = new Date(mulai + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n - 1); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}
function ktrEndDate(mulai, bulan) {
  if (!mulai || !bulan) return '';
  const a = mulai.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1 + +bulan, 1));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(a[2], last));
  if (a[2] <= last) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
/* Pilih lama kontrak: tanggal berakhir terisi otomatis. Mengubah tanggal berakhir sendiri kembali ke manual. */
function ktrDurApply(e) {
  const m = /^(c|e|x)-(d|m|b|n|u)$/.exec(e.target.id || ''); if (!m) return;
  const box = e.target.closest('.scrim') || document, p = m[1], dur = $('#' + p + '-d', box), end = $('#' + p + '-b', box), start = $('#' + p + '-m', box), own = $('#' + p + '-own', box);
  if (!dur || !end) return;
  if (m[2] === 'b') dur.value = '';
  if (own) own.hidden = dur.value !== 'x';
  if (m[2] === 'b' || !dur.value) return;
  const from = start ? start.value : dur.dataset.from;
  const v = dur.value === 'x' ? ktrEndOwn(from, ($('#' + p + '-n', box) || {}).value, ($('#' + p + '-u', box) || {}).value) : ktrEndDate(from, dur.value);
  if (v) end.value = v;
}
document.addEventListener('change', ktrDurApply);
document.addEventListener('input', e => { if (/^(c|e|x)-n$/.test(e.target.id || '')) ktrDurApply(e); });
function ktrExtendDlg(id, endOld, done) {
  let from = todayStr();
  if (endOld) { const d = new Date(endOld + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); from = d.toISOString().slice(0, 10); }
  modal({ title: 'Perpanjang kontrak', sub: 'Kontrak baru mulai ' + fmtDate(from) + '.',
    body: '<div class="fgrid">' + fldHtml('x-d', 'Lama perpanjangan', '<select class="in" id="x-d" data-from="' + from + '">' + KTR_DUR.map(o => '<option value="' + o[0] + '"' + (o[0] === '12' ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>') + ktrOwnFld('x') + fldHtml('x-b', 'Berakhir', inp('x-b', ktrEndDate(from, 12), 'date', 'min="' + from + '"')) + '</div>',
    actions: [{ label: 'Batal', onClick: () => true }, { label: 'Perpanjang', cls: 'primary', onClick: async mm => { try {
      const pl = { id, berakhir: val('x-b', mm.el) };
      if (!pl.berakhir) { toast('Isi tanggal berakhir.', 'err'); return false; }
      let r = await api('ktr.extend', pl);
      if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Perpanjang', true)) return false; r = await api('ktr.extend', Object.assign({ konfirmasi: true }, pl)); }
      toast('Kontrak diperpanjang menjadi PKWT ke-' + r.ke + ' (total ' + r.total + ').', 'ok'); done(); return true;
    } catch (e) { toast(e.message, 'err'); return false; } } }] });
}

/* ============================ MONITORING KONTRAK ============================ */
VIEWS.ktr = {
  shell: 'd',
  async render(el, p) {
    const st = { filter: (p && p.filter) || 'semua', q: '', page: 1 }; let emps = []; const KT = {};
    const lp = listPage(el, 'ktr.list', st, r => {
      const s = r.stats, c = r.counts; emps = r.employees || emps;
      const rows = r.items.map(x => {
        if (x.id) KT[x.id] = x;
        let act = '';
        if (x.status === 'Segera Habis') act = icoBtn('refresh', 'data-ext="' + x.id + '"', 'Perpanjang kontrak', 'primary') + icoBtn('badge', 'data-perm="' + x.karyawan_id + '"', 'Angkat jadi karyawan tetap');
        else if (x.status === 'Evaluasi Probation') act = icoBtn('check', 'data-eval="' + x.id + '"', 'Lulus evaluasi', 'teal') + icoBtn('x', 'data-fail="' + x.id + '"', 'Tidak lulus');
        else if (x.ke && x.id) act = icoBtn('refresh', 'data-ext="' + x.id + '"', 'Perpanjang kontrak', 'primary');
        act += (x.id ? icoBtn('edit', 'data-kedit="' + x.id + '"', 'Edit kontrak') : '') + icoBtn('history', 'data-hist="' + x.karyawan_id + '"', 'Buka kontrak karyawan');
        return '<tr data-rowhist="' + x.karyawan_id + '" style="cursor:pointer" title="Klik untuk membuka kontrak karyawan ini"><td><b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(x.nik) + '</div></td><td>' + (x.jabatan ? '<b style="font-weight:600">' + esc(x.jabatan) + '</b>' : '-') + '<div class="muted" style="font-size:11px">' + esc(x.departemen || '') + '</div></td><td><span class="mono">' + esc(x.ke ? 'PKWT ke-' + x.ke : x.jenis) + '</span>' + (x.total ? '<div style="font-size:11px;color:var(--muted)">Total ' + esc(x.total) + '</div>' : '') + (x.batas ? '<div>' + chipS(x.batas) + '</div>' : '') + '</td><td>' + esc(fmtDate(x.mulai)) + '</td><td>' + (x.berakhir ? esc(fmtDate(x.berakhir)) + '<div style="font-size:11px;color:' + (x.sisa <= 30 ? 'var(--amber)' : 'var(--muted)') + '">' + (x.sisa < 0 ? 'lewat ' + (-x.sisa) + ' hari' : x.sisa + ' hari lagi') + '</div>' : 'Tidak terbatas') + '</td><td>' + ktrBadge(x.jenis, x.status) + '</td><td class="r" style="white-space:nowrap">' + act + '</td></tr>';
      }).join('');
      return dHead('Monitoring Kontrak Karyawan', 'Pantau masa berlaku PKWT, evaluasi probation, dan pengingat perpanjangan dari <span class="mono">Next One Database</span>',
        icoBtn('sheet', 'id="k-xls"', 'Ekspor Excel') + icoBtn('plus', 'id="k-new"', 'Catat Kontrak Baru', 'primary')) +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Karyawan Kontrak (PKWT)', s.pkwt, 'Dari ' + s.total + ' karyawan aktif') + dStat('Habis ≤ 30 Hari', s.habis, 'Berakhir dalam 30 hari', '<span class="chip amber">Segera Tinjau</span>', 'a') + dStat('Masa Percobaan', s.probation, 'Penilaian berjalan', '<span class="chip red">Evaluasi</span>') + dStat('Karyawan Tetap (PKWTT)', s.tetap, 'Tidak terbatas waktu') + '</div>' +
        '<div class="toolbar">' + filterChips([['semua', 'Semua', c.semua], ['habis', 'Habis ≤ 30 Hari', c.habis], ['probation', 'Probation', c.probation], ['aktif', 'Aktif', c.aktif], ['batas', 'Batas 5 Th', c.batas]], st.filter) + searchBox(st.q, 'Cari nama, NIK, atau divisi...') + '</div>' +
        tblWrap([['Karyawan'], ['Jabatan'], ['Jenis / Total PKWT'], ['Mulai'], ['Berakhir'], ['Status'], ['Aksi', 'r']], rows || emptyRow(7), pagerHtml(r.page, r.pageSize, r.total, 'kontrak'));
    });
    await lp.load();
    const act = (b, name, payload, msg) => busy(b, async () => { await api(name, payload); toast(msg, 'ok'); lp.safe(); });
    on(el, 'click', '[data-ext]', b => ktrExtendDlg(b.dataset.ext, KT[b.dataset.ext] && KT[b.dataset.ext].berakhir, () => lp.safe()));
    on(el, 'click', '[data-perm]', async b => { if (await confirmDlg('Angkat menjadi karyawan tetap?', 'Status kerja berubah menjadi Tetap (PKWTT) dan tercatat di log audit.', 'Angkat Tetap')) act(b, 'ktr.permanent', { karyawan_id: b.dataset.perm }, 'Karyawan diangkat tetap.'); });
    on(el, 'click', '[data-eval]', async b => { if (await confirmDlg('Luluskan probation?', 'Karyawan otomatis diangkat menjadi karyawan tetap.', 'Luluskan')) act(b, 'ktr.evaluate', { id: b.dataset.eval, hasil: 'lulus' }, 'Probation lulus, karyawan diangkat tetap.'); });
    on(el, 'click', '[data-fail]', async b => { if (await confirmDlg('Tandai tidak lulus?', 'Kontrak probation ditandai Tidak Lulus. Penonaktifan karyawan dilakukan terpisah di Data Karyawan.', 'Tidak Lulus', true)) act(b, 'ktr.evaluate', { id: b.dataset.fail, hasil: 'gagal' }, 'Probation ditandai tidak lulus.'); });
    const openEdit = k => {
      const pk = k.jenis === 'PKWTT', opts = ['PKWT', 'Probation', 'Magang'];
      
      modal({ title: 'Edit kontrak', 
        body: '<div class="fgrid">' + fldHtml('e-j', 'Jenis', pk ? inp('e-j', 'PKWTT', 'text', 'disabled') : sel('e-j', opts.map(x => [x, x]), /^PKWT(-\d+)?$/.test(k.jenis) ? 'PKWT' : k.jenis)) + fldHtml('e-m', 'Mulai', inp('e-m', k.mulai || '', 'date')) + (pk ? '' : ktrDurFld('e') + fldHtml('e-b', 'Berakhir', inp('e-b', k.berakhir || '', 'date'))) + '</div>' + fldHtml('e-n', 'Catatan', inp('e-n', k.catatan || '', 'text', 'maxlength="200"')),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async m => { try { const pl = { id: k.id, jenis: pk ? 'PKWTT' : val('e-j', m.el), mulai: val('e-m', m.el), berakhir: pk ? '' : val('e-b', m.el), catatan: val('e-n', m.el) }; const r = await api('ktr.edit', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Simpan', true)) return false; await api('ktr.edit', Object.assign({ konfirmasi: true }, pl)); } toast('Kontrak diperbarui.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    };
    const openHist = async empId => {
      const h = await api('ktr.history', { karyawan_id: empId });
      const warn = h.batas ? '<div class="chip ' + (h.lebih ? 'red' : 'amber') + '" style="margin-top:6px">' + esc(h.batas) + (h.lebih ? ' · lebih ' + esc(h.lebih) : '') + '</div>' : '';
      const rows = h.items.map(k => '<tr><td class="mono">' + esc(k.jenis) + '</td><td>' + esc(fmtDate(k.mulai)) + '</td><td>' + (k.berakhir ? esc(fmtDate(k.berakhir)) : '—') + '</td><td>' + esc(k.durasi) + '</td><td>' + ktrRowStatus(k) + '</td><td class="r">' + icoBtn('edit', 'data-kedit2="' + k.id + '"', 'Edit kontrak') + '</td></tr>').join('');
      const hm = modal({ title: 'Riwayat kontrak · ' + h.nama, sub: 'NIK ' + h.nik + ' · masuk ' + fmtDate(h.tgl_masuk), wide: true,
        body: '<div class="card" style="padding:14px;margin-bottom:12px"><div class="row between"><b>Total masa PKWT: ' + esc(h.total) + '</b><span class="muted" style="font-size:12px">Batas 5 tahun · sisa ' + Math.round(h.sisaHari / 30.4375) + ' bulan</span></div><div class="prog" style="margin-top:8px"><i style="width:' + h.persen + '%;' + (h.lebih ? 'background:var(--red)' : h.batas ? 'background:var(--amber)' : '') + '"></i></div>' + warn + '</div>' +
          '<div class="tbl-wrap"><table class="t"><thead><tr><th>Jenis</th><th>Mulai</th><th>Berakhir</th><th>Durasi</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" class="muted">Belum ada catatan kontrak.</td></tr>') + '</tbody></table></div>',
        actions: [{ label: 'Tutup', onClick: () => true }] });
      on(hm.el, 'click', '[data-kedit2]', b => { const k = h.items.find(i => i.id === b.dataset.kedit2); if (k) { hm.close(); openEdit(k); } });
    };
    on(el, 'click', '[data-hist]', b => go('ktrDet', { id: b.dataset.hist }));
    on(el, 'click', '[data-rowhist]', (tr, ev) => { if (ev.target.closest('button')) return; go('ktrDet', { id: tr.dataset.rowhist }); });
    on(el, 'click', '[data-kedit]', b => { const x = KT[b.dataset.kedit]; if (x) openEdit({ id: x.id, jenis: x.jenis, mulai: x.mulai, berakhir: x.berakhir, catatan: x.catatan }); });
    on(el, 'click', '[data-info]', b => modal({ title: 'Detail kontrak', body: '<div style="font-size:13.5px">' + esc(b.dataset.info) + '</div>', actions: [{ label: 'Tutup', onClick: () => true }] }));
    on(el, 'click', '#k-xls', async b => { const r = await api('ktr.list', { pageSize: 500 }); exportCsv('Monitoring_Kontrak', ['NIK', 'Nama', 'Jabatan', 'Jenis', 'Mulai', 'Berakhir', 'Sisa Hari', 'Status'], r.all.map(x => [x.nik, x.nama, x.jabatan, x.jenis, x.mulai, x.berakhir, x.sisa == null ? '' : x.sisa, x.status])); });
    on(el, 'click', '#k-new', () => {
      if (!emps.length) { toast('Belum ada karyawan aktif. Tambahkan dulu di Data Karyawan.', 'err'); return; }
      const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      modal({ title: 'Catat kontrak baru', body: fldHtml('c-e', 'Karyawan', sel('c-e', [['', '— Pilih karyawan —']].concat(emps.map(e => [e.id, e.nama + ' (' + e.nik + ')'])), '')) + '<div class="fgrid">' + fldHtml('c-j', 'Jenis', sel('c-j', ['PKWT', 'Probation', 'PKWTT', 'Magang'].map(x => [x, x]), 'PKWT')) + fldHtml('c-m', 'Mulai', inp('c-m', today, 'date')) + ktrDurFld('c') + fldHtml('c-b', 'Berakhir', inp('c-b', '', 'date')) + '</div>' + fldHtml('c-n', 'Catatan', inp('c-n', '', 'text', 'maxlength="200"')),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async m => { try { const pl = { karyawan_id: val('c-e', m.el), jenis: val('c-j', m.el), mulai: val('c-m', m.el), berakhir: val('c-b', m.el), catatan: val('c-n', m.el) }; let r = await api('ktr.save', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Simpan', true)) return false; await api('ktr.save', Object.assign({ konfirmasi: true }, pl)); } toast('Kontrak dicatat.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    });
  }
};
/* Formulir penilaian kinerja menjelang kontrak habis (dipakai atasan & HR). */
async function nilaiDlg(id, done) {
  let d; try { d = await api('nilai.get', { id }); } catch (e) { toast(e.message, 'err'); return; }
  const isi = d.status !== 'Terisi';
  const info = '<div class="nl-info"><b>' + esc(d.nama) + '</b><span>' + esc(d.jabatan || '-') + ' · ' + esc(d.nik) + '</span><span>' + esc(d.jenis) + ' berakhir <b>' + esc(d.berakhir ? fmtDate(d.berakhir) : '-') + '</b></span></div>';
  const skala = (i, v) => '<div class="nl-row"><span>' + esc(d.aspek[i]) + '</span><div class="nl-sk" role="radiogroup" aria-label="' + esc(d.aspek[i]) + '">' + [1, 2, 3, 4, 5].map(n => '<label><input type="radio" name="nl' + i + '" value="' + n + '"' + (v === n ? ' checked' : '') + (isi ? '' : ' disabled') + '><i>' + n + '</i></label>').join('') + '</div></div>';
  modal({ title: isi ? 'Penilaian kinerja' : 'Hasil penilaian', wide: true, sticky: isi,
    body: info + (isi ? '<div class="nl-ket">1 = sangat kurang · 5 = sangat baik</div>' : '<div class="nl-ket">Dinilai ' + esc(d.penilai) + ' · ' + esc(fmtDate(d.diisi)) + ' · <b>Skor ' + d.skor + '</b></div>') + d.aspek.map((a, i) => skala(i, d.nilai[i])).join('') +
      fldHtml('nl-r', 'Rekomendasi', isi ? sel('nl-r', [['', '— Pilih —']].concat(d.pilihan.map(x => [x, x])), '') : inp('nl-r', d.rekomendasi, 'text', 'disabled')) +
      fldHtml('nl-c', 'Catatan untuk HR', '<textarea class="in" id="nl-c" maxlength="600" rows="3"' + (isi ? '' : ' disabled') + '>' + esc(d.catatan) + '</textarea>'),
    actions: isi ? [{ label: 'Nanti', onClick: () => true }, { label: 'Kirim penilaian', cls: 'primary', latar: true, onClick: async m => {
      const nilai = d.aspek.map((a, i) => Number(($('input[name=nl' + i + ']:checked', m.el) || {}).value || 0)), rek = val('nl-r', m.el), cat = val('nl-c', m.el);
      if (nilai.some(x => !x)) { toast('Beri nilai untuk semua aspek.', 'err'); return false; }
      if (!rek) { toast('Pilih rekomendasi.', 'err'); return false; }
      if (!cat) { toast('Tulis catatan singkat untuk HR.', 'err'); return false; }
      await api('nilai.submit', { id, nilai, rekomendasi: rek, catatan: cat });
      if (S.boot.nilai) { S.boot.nilai = S.boot.nilai.filter(x => x.id !== id); bootSave(); }
      $$('[data-nl-row="' + id + '"]').forEach(x => x.remove()); $$('.nl-card').forEach(c => { if (!$('[data-nl-row]', c)) c.remove(); });
      toast('Penilaian terkirim. Terima kasih.', 'ok'); if (done) done(); return true;
    } }] : [{ label: 'Tutup', onClick: () => true }] });
}
/* Kartu "penilaian menunggu" di beranda penilai. */
function nilaiCard(el) {
  const list = (S.boot && S.boot.nilai) || []; if (!list.length || !el || $('.nl-card', el)) return;
  const c = document.createElement('div'); c.className = 'card nl-card';
  c.innerHTML = '<h3 class="h-title">Penilaian kinerja menunggu Anda</h3>' + list.map(x => '<button type="button" class="nl-item" data-nl-row="' + x.id + '" data-nl="' + x.id + '"><span><b>' + esc(x.nama) + '</b><small>Kontrak berakhir ' + esc(fmtDate(x.berakhir)) + '</small></span><span class="chip amber">Isi</span></button>').join('');
  const at = $('.m-body', el) || el, hero = $('.hero-ban', at);
  if (hero && hero.parentNode === at) hero.after(c); else at.prepend(c);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nl]'); if (b) nilaiDlg(b.dataset.nl); });

/* ============================ KONTRAK: HALAMAN PER KARYAWAN ============================ */
VIEWS.ktrDet = {
  shell: 'd',
  async render(el, p) {
    const empId = p && p.id; if (!empId) { go('ktr'); return; }
    const back = backLink('ktr', 'Kembali ke Monitoring Kontrak');
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    const jenisOpts = ['PKWT', 'Probation', 'PKWTT', 'Magang'];
    let h = null;
    const draw = async () => {
      try { h = await apiRetry('ktr.history', { karyawan_id: empId }); }
      catch (e) { el.innerHTML = back + errorCard(e); return; }
      const items = h.items.slice().sort((a, b) => a.mulai < b.mulai ? 1 : -1);
      const cur = items.find(k => k.status === 'Aktif') || items[0] || null, isPkwt = k => k && /^PKWT(-\d+)?$/.test(k.jenis);
      const sisa = cur && cur.berakhir ? Math.round((new Date(cur.berakhir + 'T00:00:00Z') - new Date(todayStr() + 'T00:00:00Z')) / 86400000) : null;
      const kv = (l, v) => '<div class="kv"><span>' + l + '</span><span>' + v + '</span></div>';
      const curCard = cur
        ? '<div class="card"><div class="row between"><h3 class="h-title">Kontrak saat ini</h3>' + ktrBadge(cur.jenis, cur.status) + '</div>' +
          kv('Jenis', '<b class="mono">' + esc(cur.jenis) + (cur.ke ? ' ke-' + cur.ke : '') + '</b>') + kv('Jabatan', esc(h.jabatan || '-')) + kv('Mulai', esc(fmtDate(cur.mulai))) +
          kv('Berakhir', cur.berakhir ? esc(fmtDate(cur.berakhir)) : 'Tidak terbatas') +
          (sisa !== null && cur.status === 'Aktif' ? kv('Sisa waktu', sisa < 0 ? '<span class="chip red">Lewat ' + (-sisa) + ' hari</span>' : '<b>' + sisa + ' hari</b>') : '') +
          kv('Durasi', esc(cur.durasi || '-')) + (cur.catatan ? kv('Catatan', esc(cur.catatan)) : '') +
          '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm" data-kedit="' + cur.id + '">' + ic('edit', 'sm') + 'Atur tanggal / jenis</button>' +
          (isPkwt(cur) && cur.status === 'Aktif' ? '<button class="btn primary sm" data-kext="' + cur.id + '">' + ic('refresh', 'sm') + 'Perpanjang</button>' : '') +
          (cur.jenis === 'Probation' && cur.status === 'Aktif' ? '<button class="btn teal sm" data-kev="lulus" data-id="' + cur.id + '">' + ic('check', 'sm') + 'Lulus probation</button><button class="btn danger sm" data-kev="gagal" data-id="' + cur.id + '">' + ic('x', 'sm') + 'Tidak lulus</button>' : '') + '</div></div>'
        : '<div class="card empty">Belum ada catatan kontrak untuk karyawan ini.<div style="margin-top:10px"><button class="btn primary sm" data-knew>' + ic('plus', 'sm') + 'Catat kontrak</button></div></div>';
      const progCard = '<div class="card"><h3 class="h-title">Batas masa PKWT (5 tahun)</h3><div class="row between" style="margin-top:6px"><b>Total: ' + esc(h.total) + '</b><span class="muted" style="font-size:12px">sisa ' + Math.round(h.sisaHari / 30.4375) + ' bulan</span></div>' +
        '<div class="prog" style="margin-top:8px"><i style="width:' + h.persen + '%;' + (h.lebih ? 'background:var(--red)' : h.batas ? 'background:var(--amber)' : '') + '"></i></div>' +
        (h.batas ? '<div class="chip ' + (h.lebih ? 'red' : 'amber') + '" style="margin-top:8px">' + esc(h.batas) + (h.lebih ? ' · lebih ' + esc(h.lebih) : '') + '</div>' : '') +
        '<div class="muted" style="font-size:12px;margin-top:8px">Status kerja: <b>' + esc(h.status_kerja || '-') + '</b> · masuk ' + esc(fmtDate(h.tgl_masuk)) + '</div></div>';
      const rows = items.map(k => '<tr><td class="mono">' + esc(k.jenis) + (k.ke ? ' ke-' + k.ke : '') + '</td><td>' + esc(fmtDate(k.mulai)) + '</td><td>' + (k.berakhir ? esc(fmtDate(k.berakhir)) : '—') + '</td><td>' + esc(k.durasi) + '</td><td>' + ktrRowStatus(k) + '</td><td>' + esc(k.catatan || '') + '</td><td class="r">' + icoBtn('edit', 'data-kedit="' + k.id + '"', 'Atur kontrak ini') + '</td></tr>').join('');
      el.innerHTML = back + '<div class="card ktr-head">' + avatarHtml('xl', h.initials, h.foto) +
        '<div class="ktr-id"><h1>' + esc(h.nama) + '</h1><div class="ktr-job">' + esc(h.jabatan || 'Jabatan belum diisi') + (h.departemen ? ' · ' + esc(h.departemen) : '') + '</div><div class="ktr-meta"><span class="mono muted">' + esc(h.nik) + '</span>' + ktrBadge(cur ? cur.jenis : (h.status_kerja === 'Tetap' ? 'PKWTT' : 'PKWT'), cur ? cur.status : '') + '</div></div><div class="ktr-act">' +
        (h.status_kerja !== 'Tetap' ? '<button class="btn sm" id="kd-perm">' + ic('badge', 'sm') + 'Angkat tetap (PKWTT)</button>' : '') + '<button class="btn primary sm" id="kd-new">' + ic('plus', 'sm') + 'Catat kontrak baru</button></div></div>' +
        '<div class="grid2" style="align-items:start;margin-bottom:16px">' + curCard + progCard + '</div>' +
        (h.penilaian ? '<div class="sect">Penilaian kinerja</div><div class="card" style="margin-bottom:16px">' + (h.penilaian.length ? h.penilaian.map(n => '<button type="button" class="nl-item" data-nl="' + n.id + '"><span><b>' + esc(n.status === 'Terisi' ? n.rekomendasi : 'Menunggu penilaian') + '</b><small>' + esc(n.penilai) + ' · ' + esc(n.jenis) + ' berakhir ' + esc(n.berakhir ? fmtDate(n.berakhir) : '-') + '</small></span><span class="chip ' + (n.status === 'Terisi' ? 'mint">Skor ' + n.skor : 'amber">Belum diisi') + '</span></button>').join('') : '<div class="muted" style="font-size:12.5px">Belum ada penilaian.</div>') +
        (cur && cur.berakhir && cur.status === 'Aktif' && !(h.penilaian || []).some(n => n.status === 'Terisi' && n.berakhir === cur.berakhir) ? '<div style="margin-top:10px"><button type="button" class="btn sm primary" id="kd-nilai">' + ic('send', 'sm') + 'Kirim permintaan penilaian</button></div>' : '') + '</div>' : '') +
        '<div class="sect">Riwayat kontrak</div>' + tblWrap([['Jenis'], ['Mulai'], ['Berakhir'], ['Durasi'], ['Status'], ['Catatan'], ['', 'r']], rows || emptyRow(7, 'Belum ada catatan kontrak.'));
    };
    const byId = id => h.items.find(i => i.id === id);
    const editDlg = k => {
      const pk = k.jenis === 'PKWTT', opts = ['PKWT', 'Probation', 'Magang'];
      
      modal({ title: 'Atur kontrak', 
        body: '<div class="fgrid">' + fldHtml('e-j', 'Jenis', pk ? inp('e-j', 'PKWTT', 'text', 'disabled') : sel('e-j', opts.map(x => [x, x]), /^PKWT(-\d+)?$/.test(k.jenis) ? 'PKWT' : k.jenis)) + fldHtml('e-m', 'Mulai', inp('e-m', k.mulai || '', 'date')) + (pk ? '' : ktrDurFld('e') + fldHtml('e-b', 'Berakhir', inp('e-b', k.berakhir || '', 'date'))) + '</div>' + fldHtml('e-n', 'Catatan', inp('e-n', k.catatan || '', 'text', 'maxlength="200"')),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async m => { try {
          const pl = { id: k.id, jenis: pk ? 'PKWTT' : val('e-j', m.el), mulai: val('e-m', m.el), berakhir: pk ? '' : val('e-b', m.el), catatan: val('e-n', m.el) };
          const r = await api('ktr.edit', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Simpan', true)) return false; await api('ktr.edit', Object.assign({ konfirmasi: true }, pl)); }
          toast('Kontrak diperbarui.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    };
    const extDlg = id => ktrExtendDlg(id, (byId(id) || {}).berakhir, draw);
    const newDlg = () => {
      const today = todayStr();
      modal({ title: 'Catat kontrak baru', sub: h ? h.nama : '', body: '<div class="fgrid">' + fldHtml('c-j', 'Jenis', sel('c-j', jenisOpts.map(x => [x, x]), 'PKWT')) + fldHtml('c-m', 'Mulai', inp('c-m', today, 'date')) + ktrDurFld('c') + fldHtml('c-b', 'Berakhir', inp('c-b', '', 'date')) + '</div>' + fldHtml('c-n', 'Catatan', inp('c-n', '', 'text', 'maxlength="200"')),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async m => { try {
          const pl = { karyawan_id: empId, jenis: val('c-j', m.el), mulai: val('c-m', m.el), berakhir: val('c-b', m.el), catatan: val('c-n', m.el) };
          const r = await api('ktr.save', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Simpan', true)) return false; await api('ktr.save', Object.assign({ konfirmasi: true }, pl)); }
          toast('Kontrak dicatat.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    };
    on(el, 'click', '[data-kedit]', b => { const k = byId(b.dataset.kedit); if (k) editDlg(k); });
    on(el, 'click', '[data-kext]', b => extDlg(b.dataset.kext));
    on(el, 'click', '#kd-new, [data-knew]', () => newDlg());
    on(el, 'click', '[data-kev]', async b => {
      const lulus = b.dataset.kev === 'lulus';
      if (await confirmDlg(lulus ? 'Luluskan probation?' : 'Tandai tidak lulus?', lulus ? 'Karyawan otomatis diangkat menjadi karyawan tetap.' : 'Kontrak probation ditandai Tidak Lulus. Penonaktifan karyawan dilakukan terpisah di Data Karyawan.', lulus ? 'Luluskan' : 'Tidak Lulus', !lulus))
        busy(b, async () => { await api('ktr.evaluate', { id: b.dataset.id, hasil: b.dataset.kev }); toast(lulus ? 'Probation lulus, karyawan diangkat tetap.' : 'Probation ditandai tidak lulus.', 'ok'); await draw(); });
    });
    on(el, 'click', '#kd-perm', async b => { if (await confirmDlg('Angkat menjadi karyawan tetap?', 'Status kerja berubah menjadi Tetap (PKWTT) dan tercatat di log audit.', 'Angkat Tetap')) busy(b, async () => { await api('ktr.permanent', { karyawan_id: empId }); toast('Karyawan diangkat tetap.', 'ok'); await draw(); }); });
    on(el, 'click', '#kd-nilai', b => kirim(() => api('nilai.send', { karyawan_id: empId }), { btn: b, ok: r => { toast(r.emailMati ? 'Tugas penilaian dibuat untuk ' + r.penilai + ' (email dimatikan).' : 'Permintaan penilaian dikirim ke ' + r.penilai + '.', 'ok'); draw(); } }));
    el.innerHTML = back + loadingHtml(4);
    await draw();
    if (p.baru) { p.baru = false; if (h) newDlg(); }
  }
};
/* ============================ PERUBAHAN PROFIL (HR) ============================ */
VIEWS.profilEdit = {
  shell: 'd',
  async render(el) {
    const draw = async () => {
      const r = await apiRetry('profile.edit.list');
      S.profPending = r.menunggu.length; const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); }
      const diff = x => x.items.map(i => '<div class="kv" style="gap:10px"><span>' + esc(i.label) + '</span><span><s class="muted">' + esc(i.lama === '' ? '(kosong)' : i.lama) + '</s> &rarr; <b>' + esc(i.baru === '' ? '(dikosongkan)' : i.baru) + '</b></span></div>').join('');
      const card = x => '<div class="card" data-id="' + x.id + '"><div class="row between" style="align-items:flex-start"><div class="row"><div class="avatar sm">' + esc(x.initials) + '</div><div><b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11.5px">' + esc(x.nik) + ' · ' + esc(x.jabatan) + '</div></div></div><span class="muted" style="font-size:12px">' + esc(fmtDate(x.dibuat_at.slice(0, 10))) + '</span></div><div style="margin:10px 0">' + diff(x) + '</div>' +
        '<input class="in" data-note placeholder="Catatan (wajib bila menolak)" maxlength="300" style="margin-bottom:10px"><div class="row" style="gap:8px;justify-content:flex-end"><button class="btn danger sm" data-act="tolak">' + ic('x', 'sm') + 'Tolak</button><button class="btn teal sm" data-act="setuju">' + ic('check', 'sm') + 'Setujui &amp; Terapkan</button></div></div>';
      el.innerHTML = dHead('Perubahan Data Profil', 'Karyawan mengubah data sendiri; perubahan baru berlaku setelah disetujui HR') +
        (r.menunggu.length ? '<div class="grid2" style="align-items:start">' + r.menunggu.map(card).join('') + '</div>' : '<div class="card empty">' + ic('checkc', 'lg') + '<div style="margin-top:8px">Tidak ada perubahan yang menunggu.</div></div>') +
        (r.riwayat.length ? '<div class="sect">Riwayat terakhir</div><div class="card">' + r.riwayat.map(x => '<div class="hist"><div class="grow"><b style="font-size:13px">' + esc(x.nama) + '</b><div class="muted" style="font-size:12px">' + x.items.map(i => esc(i.label)).join(', ') + (x.komentar ? ' · ' + esc(x.komentar) : '') + '</div></div><span class="chip ' + (x.status === 'Disetujui' ? 'mint' : 'red') + '">' + esc(x.status) + '</span></div>').join('') + '</div>' : '');
    };
    el.innerHTML = loadingHtml(4); await draw().catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    on(el, 'click', '[data-act]', b => {
      const c = b.closest('[data-id]'), tolak = b.dataset.act === 'tolak', n = $('[data-note]', c), note = n.value.trim();
      if (tolak && note.length < 3) { n.classList.add('err'); n.focus(); toast('Catatan wajib diisi saat menolak.', 'err'); return; }
      optimistic('profile.edit.decide', { id: c.dataset.id, aksi: b.dataset.act, catatan: note }, { node: c, ok: r => { toast('Perubahan ' + r.status.toLowerCase() + '.', 'ok'); }, after: () => draw().catch(() => {}) });
    });
  }
};
