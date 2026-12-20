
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
  await busy(b, async () => { const r = await api('lv.decide', { id, aksi, catatan: note }); toast('Pengajuan ' + r.status.toLowerCase() + '.', 'ok'); await done(); });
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
    '<div class="grid4">' +
    dStat('Hadir Hari Ini', r.hadir + ' / ' + r.aktif, h.kantor + ' Kantor · ' + h.luar + ' WFA/WFH', '<span class="chip mint">' + (d.persenHadir == null ? '-' : dfmt(d.persenHadir) + '%') + '</span>') +
    dStat('Terlambat / Belum Absen', r.terlambat + ' / ' + r.belum, r.hariKerja ? 'Batas masuk ' + esc(S.boot.cfg.jam_masuk) + ' WIB' : 'Hari libur', '<span class="chip amber">Perlu Cek</span>', 'a') +
    dStat('Menunggu Persetujuan', d.pengajuan.total, d.pengajuan.cuti + ' cuti · ' + d.pengajuan.lembur + ' lembur', '<span class="chip blue">' + ic('clock') + 'Siap ditinjau</span>') +
    (pay && pay.neto != null ? dStat('Payroll ' + esc(d.periodeLabel), 'Rp ' + dfmt(pay.neto / 1e6) + ' jt', 'Jadwal bayar ' + esc(fmtDate(h.bayar)), '<span class="chip">' + esc(pay.status) + '</span>') : dStat('Payroll', '-', 'Khusus pengelola gaji')) + '</div>' +
    knDashCard(d) +
    '<div class="twocol" style="margin-top:18px"><div class="card"><div class="row between"><div><h3 class="h-title">Persetujuan Tertunda</h3><div class="h-sub">Pengajuan cuti, izin, dan lembur terbaru</div></div><button class="linkbtn" data-go="req" style="color:var(--brand);font-weight:600;font-size:12.5px">Lihat Semua</button></div><div id="hd-p" style="margin-top:10px">' +
    (pend.length ? pend.map(i => '<div class="lrow" data-id="' + i.id + '" style="padding:12px 0"><div class="lmain"><div class="row" style="gap:8px;flex-wrap:wrap"><b>' + esc(i.nama) + '</b>' + reqChip(i) + '</div><div class="ldet">' + esc(reqDetail(i)) + '</div><div class="lalasan">' + esc(i.alasan) + '</div></div><div class="lact"><button class="btn sm teal" data-act="setuju">Setujui</button><button class="btn sm" data-act="tolak">Tolak</button></div></div>').join('') : '<div class="empty">Tidak ada pengajuan menunggu.</div>') + '</div></div>' +
    '<div class="col" style="gap:18px"><div class="card"><div class="row between"><h3 class="h-title">Kehadiran Per Divisi</h3><span class="muted" style="font-size:12px">Hari ini</span></div><div style="margin-top:12px">' + bars + '</div></div>' +
    '<div class="card"><div class="row" style="gap:10px"><div class="logo-sq" style="width:36px;height:36px">' + ic('sheet') + '</div><div style="flex:1"><b>Google Workspace Sync</b><div class="muted" style="font-size:12px">Data karyawan dari Google Sheet tertaut · terakhir sinkron ' + esc(em.lastSync ? fmtStamp(em.lastSync) : '-') + '</div></div><span class="chip mint">Normal</span></div>' +
    '<div class="row" style="gap:8px;margin-top:12px">' + (em.sheetUrl ? '<a class="btn sm" id="hd-open" target="_blank" rel="noopener" href="' + esc(em.sheetUrl) + '">' + ic('ext') + 'Tampilkan Google Sheet</a><button class="btn teal sm" id="hd-sync">' + ic('refresh') + 'Sinkronkan</button>' : '<button class="btn teal sm" id="hd-link">Tautkan Sheet</button>') + '</div></div></div></div>';
  on(el, 'click', '[data-go]', b => go(b.dataset.go));
  on(el, 'click', '[data-act]', b => decideQuick(b, b.closest('[data-id]').dataset.id, b.dataset.act, () => go('dash')));
  if ($('#hd-link')) $('#hd-link').onclick = () => go('src');
  if ($('#hd-sync')) $('#hd-sync').onclick = e => busy(e.currentTarget, async () => { const r = await api('emp.sync'); toast(r.pesan, 'ok'); go('dash'); });
};

/* ============================ PENGAJUAN CUTI/IZIN (HR) ============================ */
function approvalTable(r, st, lembur) {
  const rows = r.items.map(x => {
    const act = x.status === 'Menunggu' ? '<div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm teal" data-act="setuju">Setujui</button><button class="btn sm" data-act="tolak">Tolak</button></div>' : '<button class="linkbtn" data-detail="' + x.id + '" style="color:var(--brand);font-weight:600">Detail</button>';
    const when = lembur ? fmtDate(x.mulai) + '<div class="mono muted" style="font-size:11px">' + esc(x.jam_mulai) + ' – ' + esc(x.jam_selesai) + '</div>' : esc(fmtRange(x.mulai, x.selesai)) + '<div class="muted" style="font-size:11px">' + (x.jam_mulai ? esc(x.jam_mulai) + '–' + esc(x.jam_selesai) : (x.durasi || 0) + ' hari') + '</div>';
    const mid = lembur ? '<td>' + dfmt(x.durasi) + ' jam' + (x.tarif != null ? '<div class="mono muted" style="font-size:11px">' + rp(x.tarif) + '</div>' : '') + '</td>' : '<td><span class="chip ' + (x.tipe === 'cuti' ? 'mint' : 'blue') + '">' + esc(x.jenis) + '</span></td>';
    const quota = lembur ? '' : '<td class="muted">' + (x.sisa != null ? 'Sisa ' + x.sisa + ' hari' : '—') + '</td>';
    return '<tr data-id="' + x.id + '"><td>' + personCell(x) + '</td>' + (lembur ? '<td>' + when + '</td>' + mid : mid + '<td>' + when + '</td>' + quota) +
      '<td style="max-width:240px"><div style="font-size:12.5px;overflow-wrap:anywhere">' + esc(x.alasan) + '</div>' + (x.lampiran ? '<button class="linkbtn" data-att="' + x.id + '">' + ic('clip', 'sm') + ' Lampiran</button>' : '') + '</td><td>' + chipS(x.status) + '</td><td class="r">' + act + '</td></tr>';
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
        '<input class="in" type="month" data-st="periode" value="' + esc(r.periode) + '" style="width:auto"><button class="btn sm" id="x-exp">' + ic('download') + 'Ekspor Rekap</button><button class="btn primary sm" data-go="quota">' + ic('sliders') + 'Atur Kuota Cuti</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Menunggu Persetujuan', s.menunggu, 'Perlu ditinjau', '<span class="chip amber">Perlu Tinjau</span>', 'a') + dStat('Cuti Disetujui', s.cutiHari + ' hari', 'Bulan ini') + dStat('Izin & Sakit', s.izinSakit + ' berkas', s.berkas + ' lampiran tersimpan di Drive') + dStat('Sinkronisasi Sheet', '<span style="font-size:20px">Cuti_Izin</span>', 'Tab Spreadsheet', '<span class="chip mint">Aktif</span>') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama karyawan atau NIK...') + '<select class="in" data-st="jenis" style="width:auto"><option value="">Semua Jenis</option>' + r.jenisOptions.map(j => '<option value="' + j.id + '"' + (st.jenis === j.id ? ' selected' : '') + '>' + esc(j.nama) + '</option>').join('') + '</select>' +
        filterChips([['semua', 'Semua', c.semua], ['Menunggu', 'Menunggu', c.Menunggu], ['Disetujui', 'Disetujui', c.Disetujui], ['Ditolak', 'Ditolak', c.Ditolak]], st.status) + '</div>' + approvalTable(r, st, false);
    });
    await lp.load();
    bindApproval(el, lp.safe);
    on(el, 'click', '#x-exp', b => busy(b, async () => saveFile(await api('rpt.file', { kode: 'cuti_rekap', periode: st.periode, fmt: 'csv' }))));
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
      modal({ title: 'Catat lembur manual', sub: 'Langsung berstatus Disetujui dan masuk perhitungan payroll.', body: fldHtml('lm-e', 'Karyawan', sel('lm-e', emps.map(e => [e.id, e.nama + ' (' + e.nik + ')']), '')) + '<div class="fgrid">' + fldHtml('lm-d', 'Tanggal', inp('lm-d', today, 'date', 'max="' + today + '"')) + fldHtml('lm-a', 'Jam mulai', inp('lm-a', '17:00', 'time')) + fldHtml('lm-b', 'Jam selesai', inp('lm-b', '19:00', 'time')) + '</div>' + fldHtml('lm-r', 'Alasan', '<textarea class="in" id="lm-r" maxlength="300" placeholder="Pekerjaan yang diselesaikan"></textarea>'),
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
        '<div class="card" style="margin-bottom:16px"><div class="row between"><h3 class="h-title">Kebijakan Kuota Cuti Standar</h3><span class="chip mint">Berlaku untuk ' + r.aktif + ' karyawan aktif</span></div><div class="fgrid" style="margin-top:12px">' +
        fldHtml('p-j', 'Jatah Cuti Tahunan (hari)', inp('p-j', pol.jatah, 'number', 'min="0" max="60"')) + fldHtml('p-c', 'Maks. Carry-Over ke Tahun Berikut', inp('p-c', pol.carry, 'number', 'min="0" max="30"')) + fldHtml('p-m', 'Masa Kerja Minimum (bulan)', inp('p-m', pol.masaMin, 'number', 'min="0" max="36"')) + '</div></div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama atau NIK...') + '<select class="in" data-st="dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + d.id + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select><span class="chip mint">Tahun Buku: ' + r.tahun + '</span></div>' +
        tblWrap([['Karyawan'], ['Divisi & Status'], ['Jatah ' + r.tahun], ['Terpakai'], ['Sisa Kuota'], ['Penyesuaian', 'r']], rows || emptyRow(6), pagerHtml(r.page, r.pageSize, r.total, 'karyawan aktif'));
    });
    await lp.load();
    on(el, 'click', '[data-adj]', b => { const id = b.closest('tr').dataset.id; adj[id] = (adj[id] || 0) + (+b.dataset.adj); pol = readPol(); lp.safe(); });
    const readPol = () => ({ jatah: +($('#p-j', el) || {}).value, carry: +($('#p-c', el) || {}).value, masaMin: +($('#p-m', el) || {}).value });
    on(el, 'click', '#q-save', b => busy(b, async () => { const r = await api('quota.save', { tahun: st.tahun, policy: readPol(), adj: Object.keys(adj).map(id => ({ id, delta: adj[id] })) }); Object.keys(adj).forEach(k => delete adj[k]); toast('Kuota tersimpan (' + r.diubah + ' penyesuaian).', 'ok'); pol = null; lp.safe(); }));
    on(el, 'click', '#q-reset', async b => { if (!await confirmDlg('Reset kuota ' + (st.tahun + 1) + '?', 'Saldo tahun ' + (st.tahun + 1) + ' dibuat untuk semua karyawan aktif dengan carry-over sesuai kebijakan. Yang sudah ada tidak diubah.', 'Reset')) return; busy(b, async () => { const r = await api('quota.reset', { tahun: st.tahun + 1 }); toast(r.dibuat + ' saldo dibuat.', 'ok'); }); });
  }
};

/* ============================ MONITORING ABSENSI & FOTO ============================ */
VIEWS.att = {
  shell: 'd',
  async render(el, p) {
    const st = { tanggal: '', q: '', status: (p && p.status) || '', page: 1, pageSize: 12 }; let sel_ = null, cur = null;
    const lokasi = x => /WFA/i.test(x.sumber || '') ? ['WFA/WFH', 'blue'] : (x.sumber === 'GPS luar kantor' || /disetujui atasan/i.test(x.sumber || '')) ? ['Luar Kantor', 'amber'] : x.jam_masuk ? ['Di Kantor', 'mint'] : ['—', ''];
    const draw = async (keep) => {
      let r = await apiRetry('att.list', st);
      for (let i = 0; i < 6 && !st.tanggal0 && !r.hariKerja; i++) { st.tanggal = Util_addDays(r.tanggal, -1); r = await apiRetry('att.list', st); }
      st.tanggal0 = 1; st.tanggal = r.tanggal; cur = r; const s = r.summary;
      const chips = [['', 'Semua', r.total], ['Tepat Waktu', 'Tepat Waktu', s.tepat], ['Terlambat', 'Terlambat', s.terlambat], ['Belum Absen', 'Belum Absen', s.belum]];
      el.innerHTML = dHead('Monitoring Absensi', esc(fmtDateLong(r.tanggal)) + ' · ' + s.hadir + ' hadir · ' + s.cutiIzin + ' cuti · ' + s.belum + ' belum absen' + (r.libur ? ' · Libur: ' + esc(r.libur) : ''), '<input class="in" type="date" id="a-date" value="' + esc(r.tanggal) + '" style="width:auto">') +
        '<div class="toolbar">' + searchBox(st.q) + '<div class="pills">' + chips.map(c => '<button class="pill ' + (st.status === c[0] ? 'on' : '') + '" data-f="' + esc(c[0]) + '">' + c[1] + (c[2] !== undefined ? ' (' + c[2] + ')' : '') + '</button>').join('') + '</div></div>' +
        '<div class="twocol"><div>' + tblWrap([['Foto & Karyawan'], ['Masuk'], ['Pulang'], ['Lokasi'], ['Status']], r.items.map(x => { const l = lokasi(x); return '<tr data-e="' + x.id + '" style="cursor:pointer;' + (sel_ === x.id ? 'background:var(--peach)' : '') + '"><td><div class="row" style="gap:10px"><div class="avatar sm">' + esc(x.initials) + '</div><div><b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(x.nik) + ' · ' + esc(x.departemen) + '</div></div></div></td><td class="mono">' + esc(x.jam_masuk || '--:--') + '</td><td class="mono">' + esc(x.jam_pulang || '--:--') + '</td><td><span class="chip ' + l[1] + '">' + l[0] + '</span></td><td>' + statusChip(x.status) + '</td></tr>'; }).join('') || emptyRow(5, 'Tidak ada data.'), pagerHtml(r.page, r.pageSize, r.total, 'karyawan')) + '</div>' +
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
    on(el, 'click', 'tr[data-e]', tr => showSide(tr.dataset.e));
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
      $('#r-new').onclick = () => modal({ title: 'Buat lowongan baru', sub: 'Langsung tayang karena dibuat oleh HR.', body: fldHtml('n-p', 'Posisi', inp('n-p', '', 'text', 'maxlength="80"')) + '<div class="fgrid">' + fldHtml('n-d', 'Divisi', inp('n-d', '', 'text', 'maxlength="80"')) + fldHtml('n-n', 'Jumlah', inp('n-n', 1, 'number', 'min="1" max="50"')) + fldHtml('n-s', 'Jenis', sel('n-s', [['PKWT', 'PKWT'], ['PKWTT', 'PKWTT']], 'PKWT')) + fldHtml('n-t', 'Target SLA (hari)', inp('n-t', s.slaDefault, 'number', 'min="1"')) + '</div>' + fldHtml('n-a', 'Alasan kebutuhan', '<textarea class="in" id="n-a" maxlength="300"></textarea>'),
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

/* ============================ MONITORING KONTRAK ============================ */
VIEWS.ktr = {
  shell: 'd',
  async render(el, p) {
    const st = { filter: (p && p.filter) || 'semua', q: '', page: 1 }; let emps = [];
    const lp = listPage(el, 'ktr.list', st, r => {
      const s = r.stats, c = r.counts;
      const rows = r.items.map(x => {
        const act = x.status === 'Segera Habis' ? '<button class="btn primary sm" data-ext="' + x.id + '">Perpanjang</button> <button class="btn sm" data-perm="' + x.karyawan_id + '">Angkat Tetap</button>' : x.status === 'Evaluasi Probation' ? '<button class="btn teal sm" data-eval="' + x.id + '">Lulus Evaluasi</button> <button class="btn sm" data-fail="' + x.id + '">Tidak Lulus</button>' : '<button class="btn sm" data-info="' + esc(x.nama + ' · ' + x.jenis + ' · ' + (x.catatan || 'tanpa catatan')) + '">Detail Kontrak</button>' + (x.ke && x.id ? ' <button class="btn primary sm" data-ext="' + x.id + '">Perpanjang</button>' : '');
        const hist = x.ke ? ' <button class="btn sm" data-hist="' + x.karyawan_id + '">Riwayat</button>' : '';
        return '<tr><td>' + personCell(x) + '</td><td><span class="mono">' + esc(x.ke ? 'PKWT ke-' + x.ke : x.jenis) + '</span>' + (x.total ? '<div style="font-size:11px;color:var(--muted)">Total ' + esc(x.total) + '</div>' : '') + (x.batas ? '<div>' + chipS(x.batas) + '</div>' : '') + '</td><td>' + esc(fmtDate(x.mulai)) + '</td><td>' + (x.berakhir ? esc(fmtDate(x.berakhir)) + '<div style="font-size:11px;color:' + (x.sisa <= 30 ? 'var(--amber)' : 'var(--muted)') + '">' + (x.sisa < 0 ? 'lewat ' + (-x.sisa) + ' hari' : x.sisa + ' hari lagi') + '</div>' : 'Tidak terbatas') + '</td><td>' + chipS(x.status) + '</td><td class="r">' + act + (x.status === 'Evaluasi Probation' ? '' : hist) + '</td></tr>';
      }).join('');
      return dHead('Monitoring Kontrak Karyawan', 'Pantau masa berlaku PKWT, evaluasi probation, dan pengingat perpanjangan dari <span class="mono">Next One Database</span>',
        '<button class="btn sm" id="k-xls">' + ic('sheet') + 'Ekspor Excel</button><button class="btn primary sm" id="k-new">' + ic('plus') + 'Catat Kontrak Baru</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Karyawan Kontrak (PKWT)', s.pkwt, 'Dari ' + s.total + ' karyawan aktif') + dStat('Habis ≤ 30 Hari', s.habis, 'Berakhir dalam 30 hari', '<span class="chip amber">Segera Tinjau</span>', 'a') + dStat('Masa Percobaan', s.probation, 'Penilaian berjalan', '<span class="chip red">Evaluasi</span>') + dStat('Karyawan Tetap (PKWTT)', s.tetap, 'Tidak terbatas waktu') + '</div>' +
        '<div class="toolbar">' + filterChips([['semua', 'Semua', c.semua], ['habis', 'Habis ≤ 30 Hari', c.habis], ['probation', 'Probation', c.probation], ['aktif', 'Aktif', c.aktif], ['batas', 'Batas 5 Th', c.batas]], st.filter) + searchBox(st.q, 'Cari nama, NIK, atau divisi...') + '</div>' +
        tblWrap([['Karyawan'], ['Jenis / Total PKWT'], ['Mulai'], ['Berakhir'], ['Status'], ['Aksi', 'r']], rows || emptyRow(6), pagerHtml(r.page, r.pageSize, r.total, 'kontrak'));
    });
    await lp.load();
    const act = (b, name, payload, msg) => busy(b, async () => { await api(name, payload); toast(msg, 'ok'); lp.safe(); });
    on(el, 'click', '[data-ext]', b => { const m = modal({ title: 'Perpanjang kontrak', sub: 'Kontrak baru dimulai sehari setelah kontrak lama berakhir.', body: fldHtml('x-b', 'Lama perpanjangan (bulan), tetap bisa diperpanjang berulang', inp('x-b', 12, 'number', 'min="1" max="60"')), actions: [{ label: 'Batal', onClick: () => true }, { label: 'Perpanjang', cls: 'primary', onClick: async mm => { try { const pl = { id: b.dataset.ext, bulan: val('x-b', mm.el) }; let r = await api('ktr.extend', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Perpanjang', true)) return false; r = await api('ktr.extend', Object.assign({ konfirmasi: true }, pl)); } toast('Kontrak diperpanjang menjadi PKWT-' + r.ke + ' (total ' + r.total + ').', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] }); });
    on(el, 'click', '[data-perm]', async b => { if (await confirmDlg('Angkat menjadi karyawan tetap?', 'Status kerja berubah menjadi Tetap (PKWTT) dan tercatat di log audit.', 'Angkat Tetap')) act(b, 'ktr.permanent', { karyawan_id: b.dataset.perm }, 'Karyawan diangkat tetap.'); });
    on(el, 'click', '[data-eval]', async b => { if (await confirmDlg('Luluskan probation?', 'Karyawan otomatis diangkat menjadi karyawan tetap.', 'Luluskan')) act(b, 'ktr.evaluate', { id: b.dataset.eval, hasil: 'lulus' }, 'Probation lulus, karyawan diangkat tetap.'); });
    on(el, 'click', '[data-fail]', async b => { if (await confirmDlg('Tandai tidak lulus?', 'Kontrak probation ditandai Tidak Lulus. Penonaktifan karyawan dilakukan terpisah di Data Karyawan.', 'Tidak Lulus', true)) act(b, 'ktr.evaluate', { id: b.dataset.fail, hasil: 'gagal' }, 'Probation ditandai tidak lulus.'); });
    on(el, 'click', '[data-hist]', b => busy(b, async () => {
      const h = await api('ktr.history', { karyawan_id: b.dataset.hist });
      const warn = h.batas ? '<div class="chip ' + (h.lebih ? 'red' : 'amber') + '" style="margin-top:6px">' + esc(h.batas) + (h.lebih ? ' · lebih ' + esc(h.lebih) : '') + '</div>' : '';
      const rows = h.items.map(k => '<tr><td class="mono">' + esc(k.jenis) + '</td><td>' + esc(fmtDate(k.mulai)) + '</td><td>' + (k.berakhir ? esc(fmtDate(k.berakhir)) : '—') + '</td><td>' + esc(k.durasi) + '</td><td>' + chipS(k.status) + '</td></tr>').join('');
      modal({ title: 'Riwayat kontrak · ' + h.nama, sub: 'NIK ' + h.nik + ' · masuk ' + fmtDate(h.tgl_masuk), wide: true,
        body: '<div class="card" style="padding:14px;margin-bottom:12px"><div class="row between"><b>Total masa PKWT: ' + esc(h.total) + '</b><span class="muted" style="font-size:12px">Batas 5 tahun · sisa ' + Math.round(h.sisaHari / 30.4375) + ' bulan</span></div><div class="prog" style="margin-top:8px"><i style="width:' + h.persen + '%;' + (h.lebih ? 'background:var(--red)' : h.batas ? 'background:var(--amber)' : '') + '"></i></div>' + warn + '<div class="muted" style="font-size:12px;margin-top:8px">Perpanjangan PKWT tetap dapat dilakukan; sistem hanya memberi peringatan dan meminta konfirmasi bila total melewati 5 tahun.</div></div>' +
          '<div class="tbl-wrap"><table class="t"><thead><tr><th>Jenis</th><th>Mulai</th><th>Berakhir</th><th>Durasi</th><th>Status</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5" class="muted">Belum ada catatan kontrak.</td></tr>') + '</tbody></table></div>',
        actions: [{ label: 'Tutup', onClick: () => true }] });
    }));
    on(el, 'click', '[data-info]', b => modal({ title: 'Detail kontrak', body: '<div style="font-size:13.5px">' + esc(b.dataset.info) + '</div>', actions: [{ label: 'Tutup', onClick: () => true }] }));
    on(el, 'click', '#k-xls', async b => { const r = await api('ktr.list', { pageSize: 500 }); exportCsv('Monitoring_Kontrak', ['NIK', 'Nama', 'Jabatan', 'Jenis', 'Mulai', 'Berakhir', 'Sisa Hari', 'Status'], r.all.map(x => [x.nik, x.nama, x.jabatan, x.jenis, x.mulai, x.berakhir, x.sisa == null ? '' : x.sisa, x.status])); });
    on(el, 'click', '#k-new', async b => {
      if (!emps.length) emps = (await api('sp.meta', {})).employees;
      const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      modal({ title: 'Catat kontrak baru', sub: 'Kontrak aktif sebelumnya otomatis ditutup.', body: fldHtml('c-e', 'Karyawan', sel('c-e', emps.map(e => [e.id, e.nama + ' (' + e.nik + ')']), '')) + '<div class="fgrid">' + fldHtml('c-j', 'Jenis', sel('c-j', ['PKWT-1', 'PKWT-2', 'PKWT-3', 'PKWT-4', 'PKWT-5', 'PKWT-6', 'Probation', 'PKWTT', 'Magang'].map(x => [x, x]), 'PKWT-1')) + fldHtml('c-m', 'Mulai', inp('c-m', today, 'date')) + fldHtml('c-b', 'Berakhir', inp('c-b', '', 'date')) + '</div>' + fldHtml('c-n', 'Catatan', inp('c-n', '', 'text', 'maxlength="200"')),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async m => { try { const pl = { karyawan_id: val('c-e', m.el), jenis: val('c-j', m.el), mulai: val('c-m', m.el), berakhir: val('c-b', m.el), catatan: val('c-n', m.el) }; let r = await api('ktr.save', pl); if (r.perluKonfirmasi) { if (!await confirmDlg('Melewati batas 5 tahun', r.pesan, 'Tetap Simpan', true)) return false; await api('ktr.save', Object.assign({ konfirmasi: true }, pl)); } toast('Kontrak dicatat.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    });
  }
};
