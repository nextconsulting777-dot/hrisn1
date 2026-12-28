/* =====================================================================
 * JS_Admin — layar desktop HR / Super Admin
 * dash, emp, empDetail, att, req, pay, set, audit
 * ===================================================================== */
const D_TAG = { Tetap: 'mint', Kontrak: 'blue', Magang: 'amber', Nonaktif: 'red' };
/* ---------- password sementara ---------- */
function copyText(t) {
  const lama = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } a.remove(); return ok; };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(() => true, lama);
  return Promise.resolve(lama());
}
function resetPwDlg(e) {
  const opt = (v, label, sub, on_, off) => '<label class="opt' + (off ? ' off' : '') + '"><input type="radio" name="pw-ke" value="' + v + '"' + (on_ ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + label + '</b>' + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</span></label>';
  const punya = !!e.email, saya = (S.boot.user && S.boot.user.email) || '';
  modal({ title: 'Reset password', body: '<div class="pw-who">' + esc(e.nama) + '</div><div class="opts">' + opt('karyawan', 'Kirim ke email karyawan', e.email || 'Belum ada email', punya, !punya) + opt('saya', 'Kirim ke email saya', saya, false, false) + opt('', 'Salin manual', '', !punya, false) + '</div>',
    actions: [{ label: 'Batal' }, { label: 'Reset password', cls: 'primary', close: false, onClick: async (mm) => {
      const ke = $('[name=pw-ke]:checked', mm.el).value;
      try { const r = await api('emp.resetPassword', { id: e.id, kirim: ke }); mm.close(); passwordDlg(e, r.tempPassword, r.kirim, 'Password sementara'); }
      catch (er) { if (er.code !== 'LOGIN') toast(limitErr(er), 'err'); }
      return false;
    } }] });
}
function passwordDlg(e, pw, hasil, title) {
  const status = h => !h ? '' : h.terkirim ? '<div class="pw-st ok">' + ic('check', 'sm') + '<span>Terkirim ke ' + esc(h.email) + '</span></div>' : '<div class="pw-st err">' + ic('alert', 'sm') + '<span>' + esc(h.pesan) + '</span></div>';
  const m = modal({ title, body: '<div class="pw-who">' + esc(e.nama || '') + (e.nik ? ' <span class="mono">' + esc(e.nik) + '</span>' : '') + '</div>' +
    '<div class="pw-box"><span class="mono" id="pw-val">' + esc(pw) + '</span><button type="button" class="pw-copy" id="pw-copy" aria-label="Salin password" title="Salin password">' + ic('copy') + '</button></div>' +
    '<div id="pw-status">' + status(hasil) + '</div>' +
    '<div class="pw-send"><button type="button" class="btn" data-send="karyawan"' + (e.email ? '' : ' disabled') + '>' + ic('send', 'sm') + 'Kirim ke karyawan</button><button type="button" class="btn" data-send="saya">' + ic('send', 'sm') + 'Kirim ke saya</button></div>',
    actions: [{ label: 'Tutup', cls: 'primary' }] });
  on(m.el, 'click', '#pw-copy', async b => { const ok = await copyText(pw); if (ok) { b.innerHTML = ic('check'); b.classList.add('done'); toast('Password disalin.', 'ok'); setTimeout(() => { b.innerHTML = ic('copy'); b.classList.remove('done'); }, 1800); } else toast('Tidak bisa menyalin otomatis. Blok teksnya lalu salin.', 'err'); });
  on(m.el, 'click', '[data-send]', b => busy(b, async () => { try { $('#pw-status', m.el).innerHTML = status(await api('emp.sendPassword', { id: e.id, password: pw, kirim: b.dataset.send })); } catch (er) { if (er.code !== 'LOGIN') toast(er.message, 'err'); } }));
}

/* Tombol pendukung di judul halaman tampil sebagai ikon (nama muncul saat disorot). */
function iconize(html) {
  if (!html) return html;
  const t = document.createElement('template'); t.innerHTML = html;
  t.content.querySelectorAll('button.btn:not(.primary):not(.teal),a.btn:not(.primary):not(.teal)').forEach(b => { const n = b.textContent.trim(); if (!n || !b.querySelector('svg')) return; b.classList.add('ico'); b.title = n; b.setAttribute('aria-label', n); });
  return t.innerHTML;
}
function dHead(title, sub, right, badge) {
  right = iconize(right);
  return '<div class="pg-head"><div><h1>' + esc(title) + (badge || '') + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div><div class="row" style="gap:10px;flex-wrap:wrap">' + (right || '') + '</div></div>';
}
function pagerHtml(page, size, total, label) {
  const from = total ? (page - 1) * size + 1 : 0, to = Math.min(total, page * size);
  return '<div class="pager"><span>Menampilkan ' + from + '–' + to + ' dari ' + total + ' ' + (label || 'data') + '</span><span class="row" style="gap:8px">' +
    '<button class="btn sm" data-pg="-1"' + (page <= 1 ? ' disabled' : '') + '>Sebelumnya</button><button class="btn sm" data-pg="1"' + (to >= total ? ' disabled' : '') + '>Berikutnya</button></span></div>';
}
function loadingHtml(n) { let h = ''; for (let i = 0; i < (n || 4); i++) h += '<div class="skel" style="height:44px;margin:10px 0"></div>'; return h; }
function docChip(d) { return '<span class="chip ' + (d.kode === 'ok' ? 'mint' : d.kode === 'arsip' ? '' : 'amber') + '">' + ic(d.kode === 'ok' ? 'cloud' : 'warn') + esc(d.label) + '</span>'; }
function limitErr(e) { return e && e.message ? e.message : 'Terjadi kesalahan.'; }

/* ============================ DASHBOARD ============================ */
VIEWS.dash = {
  shell: 'd',
  async render(el) {
    el.innerHTML = dHead('Dashboard Eksekutif', '') + '<div class="grid4">' + '<div class="card stat"><div class="skel" style="height:70px"></div></div>'.repeat(4) + '</div>';
    const d = await apiRetry('dash.summary');
    const r = d.rekap, L = d.lisensi || {};
    const lic = '<span class="chip mint" title="' + esc(L.paket || '') + '">' + ic('shield') + esc(L.label || 'Lisensi') + '</span>';
    const stat = (lb, ic_, nm, sb, cls) => '<div class="card stat"' + tgFor(lb) + '><div class="lb"><span>' + lb + '</span>' + ic(ic_) + '</div><div class="nm ' + (cls || '') + '" style="' + (cls === 'g' ? 'color:var(--teal)' : cls === 'a' ? 'color:var(--amber)' : '') + '">' + nm + '</div><div class="sb">' + sb + '</div></div>';
    const pay = d.payroll;
    const ev = (d.events || []).map(x => '<div class="listrow"' + (x.id ? ' data-emp="' + esc(x.id) + '" title="Buka profil ' + esc(x.nama) + '"' : '') + ' style="cursor:pointer;display:flex;justify-content:space-between;gap:10px;padding:10px 12px;background:var(--sand);border-radius:12px;margin-bottom:8px;font-size:13px"><span><b>' + esc(x.nama) + '</b> · ' + esc(x.jabatan) + '</span><span class="chip ' + (x.jenis === 'Ulang tahun' ? 'peach' : 'amber') + '">' + esc(x.jenis) + ' (' + esc(fmtDM(x.tgl)) + ')</span></div>').join('') || '<div class="empty">Tidak ada agenda dalam 30 hari ke depan.</div>';
    const au = d.audit ? (d.audit.length ? d.audit.map(a => '<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line2);font-size:13px"><div><b>' + esc(a.aksi) + '</b><div class="muted" style="font-size:11.5px">' + esc(a.pengguna) + '</div></div><span class="muted mono" style="font-size:11.5px;white-space:nowrap">' + esc(a.waktu) + '</span></div>').join('') : '<div class="empty">Belum ada aktivitas.</div>') : '';
    el.innerHTML = heroBanner('Halo, ' + S.boot.user.nama, fmtDateLong(d.tanggal)) + dHead('Dashboard Eksekutif', esc(fmtDateLong(d.tanggal)) + ' · Ringkasan SDM &amp; keamanan sistem', lic) +
      '<div id="abs-alert"></div>' +
      '<div class="grid4">' +
      stat('Karyawan Aktif', 'users', d.aktifTotal != null ? d.aktifTotal : r.aktif, 'Per hari ini') +
      stat('Kehadiran Hari Ini', 'user', d.persenHadir == null ? '-' : String(d.persenHadir).replace('.', ',') + '%', r.hadir + ' hadir · ' + r.terlambat + ' terlambat · ' + r.belum + ' belum', 'g') +
      stat('Persetujuan Menunggu', 'file', d.pengajuan.total, d.pengajuan.cuti + ' cuti · ' + d.pengajuan.lembur + ' lembur · ' + d.pengajuan.koreksi + ' koreksi', 'a') +
      (pay ? stat('Payroll ' + esc(d.periodeLabel), 'wallet', pay.neto != null ? 'Rp ' + (pay.neto / 1e6).toFixed(1).replace('.', ',') + ' Jt' : '-', 'Status ' + esc(pay.status).toUpperCase() + (pay.warn ? ' · ' + pay.warn + ' peringatan' : '')) :
        stat('Payroll', 'wallet', '-', 'Khusus pengelola gaji')) + '</div>' +
      knDashCard(d) +
      '<div class="twocol" style="margin-top:18px"><div class="card"><div class="between" style="display:flex;justify-content:space-between;align-items:flex-start"><div><h3 class="h-title">Rekap Kehadiran Hari Ini</h3><div class="h-sub">Pembaruan ' + esc(d.jam || '') + ' WIB' + (r.hariKerja ? '' : ' · hari libur') + '</div></div><button class="linkbtn" data-go="att" style="color:var(--brand);font-weight:600;font-size:12.5px">Lihat Rekap</button></div>' +
      '<div class="grid4" style="margin-top:14px"><div class="tile"' + tg('att', { status: 'Tepat Waktu' }) + '><div class="lb">Tepat Waktu</div><div class="nm" style="color:var(--teal)">' + r.tepat + '</div></div><div class="tile"' + tg('att', { status: 'Terlambat' }) + '><div class="lb">Terlambat</div><div class="nm" style="color:var(--amber)">' + r.terlambat + '</div></div><div class="tile"' + tg('att', { status: 'Cuti' }) + '><div class="lb">Cuti / Izin</div><div class="nm" style="color:var(--blue)">' + r.cutiIzin + '</div></div><div class="tile"' + tg('att', { status: 'Belum Absen' }) + '><div class="lb">Belum Absen</div><div class="nm" style="color:var(--red)">' + r.belum + '</div></div></div>' +
      '<div class="sect" style="margin-top:18px">Ulang Tahun &amp; Masa Kerja Bulan Ini</div>' + ev + '</div>' +
      (d.audit ? '<div class="card"><div style="display:flex;justify-content:space-between"><div><h3 class="h-title">Log Audit Terbaru</h3></div><button class="linkbtn" data-go="audit" style="color:var(--brand);font-weight:600;font-size:12.5px">Semua Log</button></div><div style="margin-top:8px">' + au + '</div></div>' :
        '<div class="card"><h3 class="h-title">Lisensi</h3><div class="h-sub">' + esc(L.paket || '') + ' · ' + (L.sampai ? 'aktif s/d ' + esc(fmtDate(L.sampai)) : (L.mode === 'aktif' ? 'aktif selamanya' : '-')) + '</div></div>') + '</div>';
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '[data-emp]', b => go('empDetail', { id: b.dataset.emp }));
    absAlertLoad(el);
  }
};

/* ============================ KARYAWAN (LIST) ============================ */
VIEWS.emp = {
  shell: 'd',
  async render(el, p) {
    const st = { q: '', dept: '', status: (p && p.status) || 'aktif', page: 1, pageSize: 10, mode: store('shr_emp_mode') === 'card' ? 'card' : 'list', foto: false };
    const syncMode = () => { st.foto = st.mode === 'card'; st.pageSize = st.mode === 'card' ? 12 : 10; }; syncMode();
    const cardsHtml = items => items.length ? '<div class="ecards" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">' + items.map(e =>
      '<div class="ecard" data-row="' + esc(e.id) + '" title="Klik untuk melihat profil"' + (e.aktif ? '' : ' style="opacity:.7"') + '><div class="row" style="gap:14px;align-items:flex-start"><div class="eph">' + (e.foto ? '<img alt="" src="' + esc(e.foto) + '" style="width:100%;height:100%;object-fit:cover">' : esc(e.initials)) + '</div><div class="grow" style="min-width:0"><b style="display:block;font-size:14.5px;overflow:hidden;text-overflow:ellipsis">' + esc(e.nama) + '</b><div class="muted mono" style="font-size:11px;margin-top:1px">' + esc(e.nik) + '</div><div style="margin-top:8px;font-size:13px;font-weight:500">' + esc(e.jabatan || '-') + '</div><div class="muted" style="font-size:12px">' + esc(e.departemen || '-') + '</div></div></div>' +
        '<div class="muted" style="font-size:12px;margin-top:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.email || '') + '</div>' +
        '<div class="row between" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line2)"><span class="row" style="gap:6px"><span class="chip ' + (e.aktif ? D_TAG[e.status_kerja] || '' : 'red') + '">' + esc(e.aktif ? e.status_kerja : 'Nonaktif') + '</span>' + docChip(e.docs) + '</span><span class="row" style="gap:2px"><button class="iconbtn" data-edit="' + esc(e.id) + '" type="button" aria-label="Edit karyawan" title="Edit">' + ic('edit') + '</button><button class="iconbtn" data-d="' + esc(e.id) + '" type="button" aria-label="Detail karyawan" title="Detail">' + ic('eye') + '</button>' + (!e.aktif && st.status === 'nonaktif' && S.boot.user.isSuper ? ibtn('data-del="' + esc(e.id) + '" data-nm="' + esc(e.nama) + '"', 'trash', 'Hapus dari sistem', 'danger') : '') + '</span></div></div>').join('') + '</div>' : '<div class="empty">Tidak ada karyawan yang cocok.</div>';
    el.innerHTML = '<div id="emp-top"></div><div id="emp-body">' + loadingHtml(6) + '</div>';
    const load = async (keepFocus) => {
      const r = await apiRetry('emp.list', st);
      const syncBtn = S.boot.user.isSuper || S.boot.user.canSalary || S.boot.user.isAdmin;
      ($('#emp-top')||NUL).innerHTML = dHead('Data Induk Karyawan', 'Pusat bank data ' + r.counts.aktif + ' karyawan aktif &amp; ' + r.counts.nonaktif + ' nonaktif · Kapasitas lisensi ' + (r.limit ? 'maks. ' + r.limit : 'tanpa batas'),
        ibtn('id="e-exp"', 'download', 'Ekspor CSV') + ibtn('id="e-imp"', 'upload', 'Impor CSV') + ibtn('id="e-src"', 'file', 'Tautkan Google Sheet') + (S.boot.user.isSuper ? ibtn('id="e-reset"', 'dbx', 'Reset semua data karyawan', 'danger') : '') + ibtn('id="e-new"', 'plus', 'Tambah karyawan', 'primary')) +
        '<div class="card" style="margin-bottom:16px"><div class="row" style="gap:14px;flex-wrap:wrap"><div class="docrow" style="background:var(--teal-bg);width:44px;height:44px;padding:0;justify-content:center;color:var(--teal)">' + ic('sheet') + '</div><div class="grow" style="min-width:220px"><b>Sinkronisasi Google Sheets</b> <span class="chip ' + (r.sheetUrl ? 'mint' : 'amber') + '">' + (r.sheetUrl ? (r.lastSync ? 'Tersinkronisasi' : 'Siap disinkronkan') : 'Belum ditautkan') + '</span><div class="muted" style="font-size:12px;margin-top:3px">' + (r.sheetUrl ? 'Data karyawan terisi otomatis dari Google Sheet yang ditautkan · Terakhir sinkron ' + (r.lastSync ? esc(fmtStamp(r.lastSync)) : '-') : 'Tautkan Google Sheet sumber agar data karyawan terisi otomatis.') + '</div></div>' +
        (r.sheetUrl ? '<a class="btn sm ibtn" data-tip="Tampilkan Google Sheet" title="Tampilkan Google Sheet" aria-label="Tampilkan Google Sheet" href="' + esc(r.sheetUrl) + '" target="_blank" rel="noopener">' + ic('sheet') + '</a>' + ibtn('id="e-sync"', 'refresh', 'Sinkronkan Sheet sekarang', 'teal') : '<button class="btn teal sm" id="e-src2">Tautkan Sheet</button>') + '</div></div>' +
        '<div class="toolbar"><div class="searchbox">' + ic('search') + '<input class="in" id="e-q" placeholder="Cari nama, NIK, atau email..." value="' + esc(st.q) + '"></div>' +
        '<select class="in" id="e-dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + esc(d.id) + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select>' +
        '<div class="segc" role="group" aria-label="Status karyawan">' + [['aktif', 'Aktif (' + r.counts.aktif + ')'], ['nonaktif', 'Nonaktif (' + r.counts.nonaktif + ')'], ['', 'Semua (' + r.counts.semua + ')']].map(x => '<button class="st-' + (x[0] || 'semua') + (st.status === x[0] ? ' on' : '') + '" data-st="' + x[0] + '" type="button">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="segc" role="group" aria-label="Tampilan daftar" style="margin-left:auto">' + [['list', 'menu', 'List'], ['card', 'dash', 'Card']].map(x => '<button class="' + (st.mode === x[0] ? 'on' : '') + '" data-mode="' + x[0] + '" type="button" aria-pressed="' + (st.mode === x[0]) + '">' + ic(x[1], 'sm') + x[2] + '</button>').join('') + '</div></div>';
      ($('#emp-body')||NUL).innerHTML = (st.mode === 'card' ? cardsHtml(r.items) : '<div class="tbl-wrap"><table class="t"><thead><tr><th>Karyawan</th><th>Email Workspace</th><th>Jabatan &amp; Divisi</th><th>Status</th><th>Atasan</th><th>Data &amp; Drive</th><th class="r">Aksi</th></tr></thead><tbody>' +
        (r.items.length ? r.items.map(e => '<tr data-row="' + esc(e.id) + '" style="cursor:pointer' + (e.aktif ? '' : ';opacity:.75') + '" title="Klik untuk melihat profil"><td><b>' + esc(e.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(e.nik) + '</div></td><td>' + esc(e.email) + '</td><td>' + esc(e.jabatan) + '<div class="muted" style="font-size:11.5px">' + esc(e.departemen) + '</div></td><td><span class="chip ' + (e.aktif ? D_TAG[e.status_kerja] || '' : 'red') + '">' + esc(e.aktif ? e.status_kerja : 'Nonaktif') + '</span></td><td>' + esc(e.atasan || '-') + '</td><td>' + docChip(e.docs) + '</td><td class="r" style="white-space:nowrap"><span class="row" style="gap:4px;justify-content:flex-end;flex-wrap:nowrap"><button class="iconbtn" data-edit="' + esc(e.id) + '" type="button" aria-label="Edit karyawan" title="Edit">' + ic('edit') + '</button><button class="iconbtn" data-d="' + esc(e.id) + '" type="button" aria-label="Lihat profil" title="Lihat profil">' + ic('eye') + '</button>' + (!e.aktif && st.status === 'nonaktif' && S.boot.user.isSuper ? ibtn('data-del="' + esc(e.id) + '" data-nm="' + esc(e.nama) + '"', 'trash', 'Hapus dari sistem', 'danger') : '') + '</span></td></tr>').join('') : '<tr><td colspan="7" class="empty">Tidak ada karyawan yang cocok.</td></tr>') +
        '</tbody></table></div>') + pagerHtml(r.page, r.pageSize, r.total, 'karyawan');
      if (keepFocus) { const q = $('#e-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    };
    const safe = (keep) => load(keep).catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    await load();
    const root = el;
    root.addEventListener('input', debounce(e => { if (e.target.id === 'e-q') { st.q = e.target.value; st.page = 1; safe(true); } }, 350));
    root.addEventListener('change', e => { if (e.target.id === 'e-dept') { st.dept = e.target.value; st.page = 1; safe(); } });
    on(root, 'click', '[data-mode]', b => { st.mode = b.dataset.mode; store('shr_emp_mode', st.mode, true); syncMode(); st.page = 1; safe(); });
    on(root, 'click', '[data-st]', b => { st.status = b.dataset.st; st.page = 1; safe(); });
    on(root, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; safe(); });
    on(root, 'click', '[data-d]', (b, ev) => { ev.stopPropagation(); go('empDetail', { id: b.dataset.d }); });
    on(root, 'click', '[data-edit]', (b, ev) => { ev.stopPropagation(); empForm(b.dataset.edit, () => safe()); });
    on(root, 'click', '[data-row]', (r, ev) => { if (ev.target.closest('a,button,input,select')) return; go('empDetail', { id: r.dataset.row }); });
    on(root, 'click', '#e-new', () => empForm(null, () => safe()));
    on(root, 'click', '#e-imp', () => go('empImport'));
    on(root, 'click', '#e-src, #e-src2', () => go('src'));
    on(root, 'click', '[data-del]', async (b, ev) => { ev.stopPropagation(); if (!await confirmDlg('Hapus ' + b.dataset.nm + ' dari sistem?', 'Karyawan nonaktif ini beserta absensi, cuti, gaji, dokumen, dan data lainnya dihapus permanen dan tidak bisa dikembalikan.', 'Hapus Permanen', true)) return; try { const r = await api('emp.remove', { id: b.dataset.del }); toast(r.karyawan + ' karyawan dan ' + r.turunan + ' data turunan dihapus.', 'ok'); safe(); } catch (er) { if (er.code !== 'LOGIN') toast(er.message, 'err'); } });
    on(root, 'click', '#e-delall', async () => { if (!await confirmDlg('Hapus semua karyawan nonaktif?', 'Semua karyawan berstatus nonaktif beserta seluruh data turunannya dihapus permanen dan tidak bisa dikembalikan.', 'Hapus Semua', true)) return; try { const r = await api('emp.remove', { semua: true }); toast(r.karyawan + ' karyawan dan ' + r.turunan + ' data turunan dihapus.', 'ok'); safe(); } catch (er) { if (er.code !== 'LOGIN') toast(er.message, 'err'); } });
    on(root, 'click', '#e-reset', () => modal({ title: 'Reset semua data karyawan', sub: 'Menghapus total karyawan beserta data turunannya (absensi, cuti, lembur, gaji, dokumen, KPI, dst.). Tidak bisa dibatalkan. Setelah itu data baru bisa ditarik ulang dari Google Sheet.',
      body: '<label class="check"><input type="checkbox" id="rs-adm" checked> Pertahankan akun Super Admin dan HR Admin</label><div class="muted" style="font-size:12px;margin:6px 0 12px">Akun Anda sendiri selalu dipertahankan. File di Google Drive tidak ikut terhapus.</div><div class="field"><label class="f">Ketik <b>HAPUS SEMUA</b> untuk konfirmasi</label><input class="in" id="rs-k" autocomplete="off"></div>',
      actions: [{ label: 'Batal' }, { label: 'Hapus Total', cls: 'danger', close: false, onClick: async (mm) => {
        const k = $('#rs-k', mm.el).value.trim(); if (k.toUpperCase() !== 'HAPUS SEMUA') { toast('Ketik HAPUS SEMUA dulu.', 'err'); return false; }
        try { const r = await api('emp.resetAll', { konfirmasi: k, simpan_admin: $('#rs-adm', mm.el).checked }); mm.close(); toast(r.karyawan + ' karyawan dan ' + r.turunan + ' data turunan dihapus.', 'ok'); safe();
          if (await confirmDlg('Tarik data baru dari Sheet?', 'Data sudah bersih. Sinkronkan sekarang dari Google Sheet yang ditautkan?', 'Sinkronkan')) { try { const t = await api('src.sync', { commit: true }); toast('Selesai: ' + t.baru + ' karyawan baru.', 'ok'); safe(); } catch (e2) { toast(e2.message, 'err'); } }
        } catch (er) { if (er.code !== 'LOGIN') toast(er.message, 'err'); }
        return false; } }] }));
    on(root, 'click', '#e-sync', b => busy(b, async () => { const r = await api('emp.sync'); toast(r.pesan, 'ok'); safe(); }));
    on(root, 'click', '#e-exp', b => busy(b, async () => {
      const rows = [['NIK', 'Nama', 'Email', 'Jabatan', 'Departemen', 'Status', 'Atasan', 'Aktif']]; let p = 1, tot = 1;
      while ((p - 1) * 50 < tot) { const r = await api('emp.list', { page: p, pageSize: 50, status: st.status, dept: st.dept, q: st.q }); tot = r.total; r.items.forEach(e => rows.push([e.nik, e.nama, e.email, e.jabatan, e.departemen, e.status_kerja, e.atasan, e.aktif ? 'Ya' : 'Tidak'])); p++; if (p > 100) break; }
      const csv = '﻿' + rows.map(r => r.map(c => { c = String(c == null ? '' : c); if (/^[=+\-@]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(',')).join('\r\n');
      download('karyawan.csv', 'text/csv;charset=utf-8', csv, true); toast('CSV diunduh.', 'ok');
    }));
  }
};

/* ============================ FORM KARYAWAN ============================ */
async function empForm(id, done) {
  const [opt, cur] = await Promise.all([apiRetry('emp.options'), id ? apiRetry('emp.get', { id }) : Promise.resolve(null)]).catch(e => { toast(limitErr(e), 'err'); return []; });
  if (!opt) return;
  const e = cur || { jk: 'L', status_nikah: 'TK', jml_tanggungan: 0, status_kerja: 'Tetap', peran: 'Karyawan', izin_gaji: false, komponen: [{ jenis: 'pendapatan', nama: 'Gaji Pokok', nominal: '', tetap: true, sekali: false }] };
  const canSal = S.boot.user.canSalary && (!cur || cur.bisaLihatGaji);
  const v = k => esc(e[k] == null ? '' : e[k]);
  const fld = (k, lb, type, ex) => '<div class="field"><label class="f">' + lb + '</label><input class="in" data-k="' + k + '" type="' + (type || 'text') + '" value="' + v(k) + '" ' + (ex || '') + '></div>';
  const sel = (k, lb, arr, val) => '<div class="field"><label class="f">' + lb + '</label><select class="in" data-k="' + k + '">' + arr.map(a => { const o = typeof a === 'object' ? a : { v: a, t: a }; return '<option value="' + esc(o.v) + '"' + (String(val) === String(o.v) ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></div>';
  const komp = k => '<div class="komp row" style="gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><select class="in" data-c="jenis" style="width:118px"><option value="pendapatan"' + (k.jenis === 'pendapatan' ? ' selected' : '') + '>Pendapatan</option><option value="potongan"' + (k.jenis === 'potongan' ? ' selected' : '') + '>Potongan</option></select>' +
    '<input class="in" data-c="nama" placeholder="Nama komponen" value="' + esc(k.nama) + '" style="flex:1;min-width:130px"><input class="in mono" data-c="nominal" inputmode="numeric" placeholder="Nominal" value="' + esc(k.nominal) + '" style="width:130px">' +
    '<label class="check" style="font-size:12px"><input type="checkbox" data-c="tetap"' + (k.tetap ? ' checked' : '') + '>Tetap</label><label class="check" style="font-size:12px"><input type="checkbox" data-c="sekali"' + (k.sekali ? ' checked' : '') + '>Sekali</label>' +
    '<input class="in" type="month" data-c="periode" value="' + esc(k.periode || '') + '" style="width:150px;' + (k.sekali ? '' : 'display:none') + '"><button class="iconbtn" data-rm type="button" aria-label="Hapus komponen">' + ic('x') + '</button></div>';
  const xrow = (k, val) => '<div class="xrow row" style="gap:6px;margin-bottom:8px"><input class="in" data-x="k" placeholder="Nama kolom" value="' + esc(k) + '" style="flex:1;min-width:120px" maxlength="40"><input class="in" data-x="v" placeholder="Isi" value="' + esc(val) + '" style="flex:2;min-width:140px" maxlength="300"><button class="iconbtn" data-rmx type="button" aria-label="Hapus kolom">' + ic('x') + '</button></div>';
  const body = '<div style="max-height:62vh;overflow:auto;padding:2px 4px 2px 0"><div class="sect" style="margin-top:0">Identitas</div><div class="grid2">' + fld('nik', 'No. Induk Karyawan (NIK) *') + fld('nama', 'Nama Lengkap *') + fld('email', 'Email Kerja (opsional)', 'email') + fld('hp', 'No. HP / WhatsApp', 'tel') +
    fld('tgl_lahir', 'Tanggal Lahir', 'date') + sel('jk', 'Jenis Kelamin', [{ v: '', t: '- Belum diisi -' }, { v: 'L', t: 'Laki-laki' }, { v: 'P', t: 'Perempuan' }], e.jk) + fld('ktp', 'NIK KTP (16 digit)' + (id ? '' : ' *'), 'text', 'inputmode="numeric" maxlength="16"') + fld('npwp', 'NPWP', 'text', 'inputmode="numeric"') +
    fld('no_bpjs_kes', 'No. BPJS Kesehatan') + fld('no_bpjs_tk', 'No. BPJS Ketenagakerjaan') + sel('status_nikah', 'Status Pernikahan (PTKP)', [{ v: 'TK', t: 'TK - Tidak Kawin' }, { v: 'K', t: 'K - Kawin' }], e.status_nikah) + sel('jml_tanggungan', 'Jumlah Tanggungan', [0, 1, 2, 3], e.jml_tanggungan) + '</div>' +
    '<div class="field"><label class="f">Alamat Domisili</label><textarea class="in" data-k="alamat" style="min-height:60px">' + v('alamat') + '</textarea></div>' +
    '<div class="sect">Kepegawaian</div><div class="grid2">' + fld('jabatan', 'Jabatan') +
    '<div class="field"><label class="f">Departemen</label><select class="in" id="f-dept" data-k="departemen_id"><option value="">- Pilih -</option>' + opt.depts.map(d => '<option value="' + esc(d.id) + '"' + (e.departemen_id === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '<option value="__baru">+ Departemen baru…</option></select></div>' +
    '<div class="field" id="f-dept-new" style="display:none"><label class="f">Nama Departemen Baru</label><input class="in" id="f-dept-name"></div>' +
    sel('lokasi_id', 'Penempatan (PoH)', [{ v: '', t: 'Kantor Utama' }].concat((opt.lokasi || []).map(l => ({ v: l.id, t: l.nama }))), e.lokasi_id || '') +
    '<label class="check" style="margin:26px 0 0"><input type="checkbox" data-k="absen_luar"' + (e.absen_luar ? ' checked' : '') + '>Akses absensi WFH / WFA</label>' +
    sel('atasan_id', 'Atasan Langsung', [{ v: '', t: '- Tanpa atasan -' }].concat(opt.atasan.filter(a => a.id !== id).map(a => ({ v: a.id, t: a.nama + ' (' + a.jabatan + ')' }))), e.atasan_id || '') +
    fld('tgl_masuk', 'Tanggal Masuk *', 'date') + sel('status_kerja', 'Status Kerja', opt.statusKerja, e.status_kerja) + sel('jenis_pekerja', 'Jenis Karyawan', opt.jenisPekerja, e.jenis_pekerja) + sel('peran', 'Peran Sistem', opt.peran, e.peran) +
    (S.boot.user.isSuper ? '<label class="check" style="margin:26px 0 0"><input type="checkbox" data-k="izin_gaji"' + (e.izin_gaji ? ' checked' : '') + '>Izinkan akses data gaji (HR Admin)</label>' : '') + fld('bank', 'Bank') + fld('no_rekening', 'No. Rekening') + '</div>' +
    '<div class="sect">Data Tambahan <span class="muted" style="font-size:11.5px;font-weight:400">· kolom dari Sheet/CSV sumber, atau tambah sendiri</span></div><div id="xtra">' + Object.keys(e.extra || {}).map(k => xrow(k, e.extra[k])).join('') + '</div><button class="btn sm" id="add-x" type="button">' + ic('plus') + 'Tambah kolom</button>' +
    (canSal ? '<div class="sect">Komponen Gaji</div><div id="komps">' + (e.komponen || []).map(komp).join('') + '</div><button class="btn sm" id="add-komp" type="button">' + ic('plus') + 'Tambah komponen</button>' : '') + '</div>';
  const m = modal({ title: id ? 'Edit Data Karyawan' : 'Tambah Karyawan', wide: true, sticky: true, body, actions: [
    { label: 'Batal' },
    { label: 'Simpan', cls: 'primary', latar: true, onClick: async (mm) => {
      const data = {}; $$('[data-k]', mm.el).forEach(i => { data[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
      const payload = { data };
      data.extra = {}; $$('.xrow', mm.el).forEach(r => { const k = $('[data-x="k"]', r).value.trim(), v = $('[data-x="v"]', r).value.trim(); if (k) data.extra[k] = v; });
      if (id) payload.id = id;
      if (data.departemen_id === '__baru') { payload.departemen_baru = $('#f-dept-name', mm.el).value.trim(); data.departemen_id = ''; if (!payload.departemen_baru) { toast('Isi nama departemen baru.', 'err'); return false; } }
      if (canSal) payload.komponen = $$('.komp', mm.el).map(r => { const g = c => $('[data-c="' + c + '"]', r); return { jenis: g('jenis').value, nama: g('nama').value.trim(), nominal: Number(String(g('nominal').value).replace(/[^\d.]/g, '')) || 0, tetap: g('tetap').checked, sekali: g('sekali').checked, periode: g('periode').value }; }).filter(k => k.nama);
      const r = await api('emp.save', payload);
      mm.close(); done && done();
      if (r && r.sheet) toast(r.sheet.ok ? 'Tersimpan & ditulis ke Google Sheet tertaut.' : r.sheet.pesan, r.sheet.ok ? 'ok' : 'err');
      if (r && r.tempPassword) passwordDlg({ id: r.id, nama: payload.nama, nik: payload.nik, email: payload.email }, r.tempPassword, null, 'Karyawan tersimpan');
      else toast('Data karyawan tersimpan.', 'ok');
      return true;
    } }] });
  m.el.addEventListener('change', ev => {
    if (ev.target.id === 'f-dept') $('#f-dept-new', m.el).style.display = ev.target.value === '__baru' ? '' : 'none';
    if (ev.target.dataset.c === 'sekali') $('[data-c="periode"]', ev.target.closest('.komp')).style.display = ev.target.checked ? '' : 'none';
  });
  on(m.el, 'click', '#add-x', () => { $('#xtra', m.el).insertAdjacentHTML('beforeend', xrow('', '')); });
  on(m.el, 'click', '[data-rmx]', b => b.closest('.xrow').remove());
  on(m.el, 'click', '#add-komp', () => { $('#komps', m.el).insertAdjacentHTML('beforeend', komp({ jenis: 'pendapatan', nama: '', nominal: '', tetap: true, sekali: false })); });
  on(m.el, 'click', '[data-rm]', b => b.closest('.komp').remove());
}

/* ============================ IMPOR CSV ============================ */
function empImport(done) {
  let csv = '';
  const m = modal({ title: 'Impor Karyawan dari CSV', wide: true, sticky: true, body: '<div class="muted" style="font-size:12.5px;margin-bottom:10px">Kolom: nik, nama, email, jabatan, departemen, tgl_masuk (YYYY-MM-DD), status_kerja, atasan_nik, gaji_pokok, ktp, npwp, bank, no_rekening. Baris dengan galat tidak diimpor.</div><div class="row" style="gap:8px"><button class="btn sm" id="im-tpl" type="button">' + ic('download') + 'Unduh templat</button><button class="btn sm" id="im-pick" type="button">' + ic('upload') + 'Pilih berkas CSV</button><span class="muted" id="im-name" style="font-size:12px"></span></div><div id="im-res" style="margin-top:12px"></div>',
    actions: [{ label: 'Tutup' }, { label: 'Impor', cls: 'primary', close: false, onClick: async (mm) => {
      if (!csv) { toast('Pilih berkas CSV terlebih dahulu.', 'err'); return false; }
      const r = await api('emp.import', { csv, commit: true }); toast((r.inserted || 0) + ' karyawan diimpor.' + (r.sheet && !r.sheet.ok ? ' ' + r.sheet.pesan : ''), r.sheet && !r.sheet.ok ? 'err' : 'ok'); mm.close(); done && done(); return false; } }] });
  on(m.el, 'click', '#im-tpl', () => download('templat_karyawan.csv', 'text/csv;charset=utf-8', '﻿nik,nama,email,jabatan,departemen,tgl_masuk,status_kerja,atasan_nik,gaji_pokok,ktp,npwp,bank,no_rekening\r\nK-100,Contoh Nama,contoh@perusahaan.co.id,Staf,Operasional,2026-01-05,Tetap,K-001,5000000,3174010101010001,,BCA,1234567890', true));
  on(m.el, 'click', '#im-pick', b => busy(b, async () => {
    const f = await pickFile('.csv,text/csv'); if (!f) return;
    if (f.size > 2 * 1024 * 1024) { toast('Berkas CSV maksimal 2 MB.', 'err'); return; }
    csv = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(new Error('Gagal membaca berkas.')); fr.readAsText(f); });
    $('#im-name', m.el).textContent = f.name;
    const r = await api('emp.import', { csv, commit: false });
    ($('#im-res', m.el)||NUL).innerHTML = '<div class="row" style="gap:8px;margin-bottom:8px"><span class="chip mint">' + r.valid + ' valid</span><span class="chip ' + (r.errors.length ? 'red' : '') + '">' + r.errors.length + ' galat</span><span class="chip">' + r.total + ' baris</span></div>' +
      (r.errors.length ? '<div class="tbl-wrap" style="max-height:180px;overflow:auto"><table class="t"><tbody>' + r.errors.map(x => '<tr><td>Baris ' + x.baris + '</td><td>' + esc(x.nik || '') + '</td><td style="color:var(--red)">' + esc(x.pesan) + '</td></tr>').join('') + '</tbody></table></div>' : '') +
      (r.preview && r.preview.length ? '<div class="sect">Pratinjau</div><div class="tbl-wrap" style="max-height:200px;overflow:auto"><table class="t"><tbody>' + r.preview.map(p => '<tr><td>' + esc(p.nik) + '</td><td>' + esc(p.nama) + '</td><td>' + esc(p.email) + '</td><td>' + esc(p.jabatan || '') + '</td></tr>').join('') + '</tbody></table></div>' : '');
  }));
}

/* ============================ DETAIL KARYAWAN ============================ */
VIEWS.empDetail = {
  shell: 'd',
  async render(el, p) {
    if (!p || !p.id) return go('emp');
    el.innerHTML = loadingHtml(5);
    const e = await apiRetry('emp.get', { id: p.id });
    const kv = (k, v, mono) => '<div><div class="k">' + k + '</div><div class="v ' + (mono ? 'mono' : '') + '">' + (v ? (v === 'Belum terdaftar' ? '<span style="color:#dc2626;font-weight:600">' + esc(v) + '</span>' : esc(v)) : '-') + '</div></div>';
    const tot = (e.komponen || []).filter(k => k.jenis === 'pendapatan' && k.tetap && !k.sekali).reduce((s, k) => s + k.nominal, 0);
    const rb = (id, icn, lbl, cls) => '<button class="rbtn ' + (cls || '') + '" id="' + id + '" type="button" title="' + lbl + '" aria-label="' + lbl + '">' + ic(icn) + '<span class="lbl">' + lbl + '</span></button>';
    const aksi = rb('d-edit', 'edit', 'Edit data', 'edit') + (e.aktif ? (e.wajah === true ? rb('d-see', 'eye', 'Lihat wajah') + rb('d-face', 'camera', 'Reset wajah') : '') + rb('d-reset', 'lock', 'Reset password') + rb('d-off', 'logout', 'Nonaktifkan', 'danger') : rb('d-on', 'refresh', 'Aktifkan kembali', 'edit show'));
    const spTone = st => st === 'Aktif' ? 'red' : st === 'Belum TTD' ? 'amber' : '';
    const spHtml = (e.sp && e.sp.length) ? '<section class="sec"><h3 class="sec-h"><span class="si">' + ic('warn', 'sm') + '</span>Riwayat Surat Peringatan &amp; Pembinaan <span class="muted" style="font-weight:400;font-size:12px">· ' + e.sp.length + ' tercatat</span></h3>' + e.sp.map(x => '<button class="sprow" data-sppdf="' + esc(x.id) + '" title="Buka dokumen"><div class="row between" style="gap:8px"><span class="row" style="gap:8px"><span class="chip ' + (x.tingkat === 'Pembinaan' ? '' : x.tingkat === 'SP1' ? 'amber' : 'red') + '">' + esc(x.tingkat) + '</span><b style="font-size:13px">' + esc(x.nomor) + '</b></span><span class="chip ' + spTone(x.status) + '">' + esc(x.status) + '</span></div><div class="muted" style="font-size:12px;margin-top:6px">' + fmtDate(x.tgl_terbit) + (x.berlaku_sampai ? ' s/d ' + fmtDate(x.berlaku_sampai) : '') + (x.kategori ? ' · ' + esc(x.kategori) : '') + '</div>' + (x.uraian ? '<div style="font-size:12.5px;margin-top:4px;line-height:1.45">' + esc(x.uraian) + '</div>' : '') + '</button>').join('') + '</section>' : '';
    const docs = e.docs.length ? e.docs.map(d => '<div class="docrow" style="margin-bottom:8px"><div class="ic">' + ic('file') + '</div><div class="grow"><div class="nm">' + esc(d.nama) + '</div><div class="sb">' + esc(d.jenis) + ' · ' + esc(kb(d.ukuran)) + ' · ' + fmtDate(d.tgl) + '</div></div><button class="iconbtn" data-doc="' + esc(d.id) + '" aria-label="Unduh">' + ic('ext') + '</button></div>').join('') : '<div class="empty">Belum ada dokumen.</div>';
    const GR = { diri: [/pendidikan|sekolah|univers|kampus|jurusan|prodi|fakultas|ijazah|lulus|gelar|\bipk\b|\bsd\b|\bsmp\b|\bsma\b|\bsmk\b/, 'pendidikan'], alamat: [/alamat|kecamatan|kabupaten|\bkota\b|\bkel\b|kelurahan|desa|provinsi|\brt\b|\brw\b|kode ?pos|^jl\b|jalan|domisili|^no$/, 'alamat'] };
    const secOf = k => { const t = String(k).toLowerCase().replace(/[._\/\-]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (GR.diri[0].test(t)) return 'pendidikan'; if (GR.alamat[0].test(t)) return 'alamat';
      if (/gaji|bank|rekening|npwp|bpjs|tunjangan|pph|ptkp|upah|payroll|pajak|bonus|\bthr\b/.test(t)) return 'payroll';
      if (/email|telepon|telp|\bhp\b|whatsapp|\bwa\b|kontak/.test(t)) return 'kontak';
      if (/agama|nikah|pernikahan|kelamin|gender|lahir|golongan darah|kewarganegaraan|suku|\bnik\b|ktp|anak|tanggungan|tinggi|berat|hobi/.test(t)) return 'diri';
      if (/jabatan|level|divisi|departemen|\bunit\b|golongan|grade|lokasi|penempatan|status kerja|status karyawan|kontrak|masuk|masa kerja|atasan|\bnip\b|\bnrp\b|seksi|bagian|section|area|cabang|^hari$|shift/.test(t)) return 'kerja';
      return 'lain'; };
    const xv = (k, v) => /^(jenis kelamin|jk|gender|kelamin|sex)$/i.test(k.trim()) ? ({ L: 'Laki-laki', P: 'Perempuan' }[String(v).trim().toUpperCase()] || v) : v;
    const xby = {}; Object.keys(e.extra || {}).forEach(k => { (xby[secOf(k)] = xby[secOf(k)] || []).push(kv(k, xv(k, e.extra[k]))); });
    const sect = (key, title, color, icon, inner, hint) => '<section class="sec"><h3 class="sec-h"><span class="si">' + ic(icon, 'sm') + '</span>' + title + '</h3>' + (inner || '<div class="muted" style="font-size:12.5px">' + (hint || 'Belum ada data.') + '</div>') + '</section>';
    const grid = items => items.length ? '<div class="fgrid">' + items.join('') + '</div>' : '';
    const LY = e.layout;
    const lySecs = () => {
      const lab = (k, d) => (LY.labels && LY.labels[k]) || d, nrm = t => String(t).toLowerCase().replace(/[._\/\-]+/g, ' ').replace(/\s+/g, ' ').trim();
      const ALLG = ['Identitas', 'Data Pribadi', 'Kontak', 'Alamat', 'Kontak Darurat', 'Pendidikan', 'Kepegawaian', 'Penggajian'];
      const TTL = { Identitas: 'Data Diri', Penggajian: 'Payroll & Pajak' }, ICO = { Identitas: 'user', 'Data Pribadi': 'user', Kontak: 'mail', Alamat: 'pin', 'Kontak Darurat': 'mail', Pendidikan: 'file', Kepegawaian: 'badge', Penggajian: 'wallet' };
      const hid = LY.hidden || [], drop = (LY.dropped || []).map(nrm), fo = LY.forder || {};
      const placedX = {}; Object.keys(fo).forEach(g => (fo[g] || []).forEach(t => { if (t.indexOf('x:') === 0) placedX[t.slice(2)] = 1; }));
      const placedF = {}; Object.keys(fo).forEach(g => (fo[g] || []).forEach(t => { if (t.indexOf('x:') !== 0) placedF[t] = 1; }));
      const xnames = Object.keys(placedX).map(nrm);
      const hasX = re => xnames.some(n => re.test(n));
      const fixed = { nik: ['NIK Karyawan', e.nik, 1], nama: ['Nama', e.nama], email: ['Email', e.email], jk: ['Jenis Kelamin', e.jk === 'P' ? 'Perempuan' : e.jk === 'L' ? 'Laki-laki' : ''], jenis_pekerja: ['Jenis Karyawan', e.jenis_pekerja ? e.jenis_pekerja + ' · ' + (e.hari_kerja ? e.hari_kerja + ' hari kerja/bulan' : 'hari kerja otomatis') : ''], tgl_masuk: ['Tanggal Masuk', e.tgl_masuk ? fmtDate(e.tgl_masuk) + ' (' + e.masa_kerja + ')' : ''], jabatan: ['Jabatan', e.jabatan], departemen: ['Departemen', e.departemen], hp: ['Nomor HP / WhatsApp', e.hp], no_rekening: ['Rekening Transfer Gaji', [e.bank, e.no_rekening].filter(Boolean).join(' · ')], status_kerja: ['Status Kerja', e.status_kerja], atasan: ['Atasan Langsung', e.atasan ? e.atasan + (e.atasan_jabatan ? ' (' + e.atasan_jabatan + ')' : '') : ''], ktp: ['NIK KTP (16 Digit)', e.ktp, 1], tgl_lahir: ['Tanggal Lahir', e.tgl_lahir ? fmtDate(e.tgl_lahir) + (e.umur ? ' (' + e.umur + ')' : '') : ''], status_nikah: ['Status Pernikahan (PTKP)', e.ptkp], alamat: ['Alamat Domisili', e.alamat], npwp: ['NPWP', e.npwp, 1], no_bpjs_kes: ['BPJS Kesehatan', e.no_bpjs_kes, 1], no_bpjs_tk: ['BPJS Ketenagakerjaan', e.no_bpjs_tk, 1], bank: ['Bank', e.bank] };
      const legacy = { Identitas: [['NIK KTP (16 Digit)', e.ktp, 1, /ktp/, 'ktp'], ['Tanggal Lahir', e.tgl_lahir ? fmtDate(e.tgl_lahir) + (e.umur ? ' (' + e.umur + ')' : '') : '', 0, /lahir/, 'tgl_lahir'], ['Status Pernikahan (PTKP)', e.ptkp, 0, /ptkp|pernikahan|nikah/, 'status_nikah']], Alamat: [['Alamat Domisili', e.alamat, 0, /alamat/, 'alamat']], Kepegawaian: [['Atasan Langsung', e.atasan ? e.atasan + (e.atasan_jabatan ? ' (' + e.atasan_jabatan + ')' : '') : '', 0, /atasan/, 'atasan'], ['Peran Sistem', e.peran, 0, /peran/], ['Tanggal Keluar', e.tgl_keluar ? fmtDate(e.tgl_keluar) : '', 0, /keluar/]].concat(e.aktif ? [] : [['Alasan Keluar', e.alasan_keluar, 0, /alasan/]]).concat(e.wajah === null ? [] : [['Wajah untuk Absen', e.wajah ? 'Terdaftar' : 'Belum terdaftar', 0, /wajah/]]), Penggajian: [['NPWP', e.npwp, 1, /npwp/, 'npwp'], ['BPJS Kesehatan', e.no_bpjs_kes, 1, /bpjs.*(kes)|kesehatan/, 'no_bpjs_kes'], ['BPJS Ketenagakerjaan', e.no_bpjs_tk, 1, /bpjs.*(tk|ketenaga)|ketenagakerjaan/, 'no_bpjs_tk']] };
      const SEC2G = { diri: 'Data Pribadi', kontak: 'Kontak', alamat: 'Alamat', pendidikan: 'Pendidikan', kerja: 'Kepegawaian', payroll: 'Penggajian' };
      const rest = {}; Object.keys(e.extra || {}).forEach(k => { if (placedX[k] || drop.indexOf(nrm(k)) >= 0) return; const g = SEC2G[secOf(k)] || 'lain'; (rest[g] = rest[g] || []).push(k); });
      const out = {};
      ALLG.forEach(g => {
        const items = [];
        (fo[g] || []).forEach(t => {
          if (hid.indexOf(t) >= 0) return;
          if (t.indexOf('x:') === 0) { const h = t.slice(2); items.push(kv(esc(lab(t, h)), xv(h, (e.extra || {})[h]))); }
          else if (fixed[t]) items.push(kv(esc(lab(t, fixed[t][0])), fixed[t][1], fixed[t][2]));
        });
        (legacy[g] || []).forEach(l => { if (!hasX(l[3]) && !(l[4] && (placedF[l[4]] || hid.indexOf(l[4]) >= 0))) items.push(kv(l[0], l[1], l[2])); });
        (rest[g] || []).forEach(k => items.push(kv(esc(k), xv(k, e.extra[k]))));
        out[g] = { items, title: TTL[g] || g, icon: ICO[g] };
      });
      out.lain = { items: (rest.lain || []).map(k => kv(esc(k), xv(k, e.extra[k]))), title: 'Data Lainnya', icon: 'file' };
      return out;
    };
    const lyS = LY ? lySecs() : null;
    const lyHtml = g => !lyS || !lyS[g].items.length && g !== 'Penggajian' ? '' : sect(g, lyS[g].title, '#6366f1', lyS[g].icon, grid(lyS[g].items) + (g === 'Penggajian' ? salaryHtml : ''));
    const salaryHtml = e.bisaLihatGaji ? '<div class="card tint" style="margin-top:16px">' + (e.komponen.length ? e.komponen.map(k => '<div class="sline"><span>' + esc(k.nama) + (k.sekali ? ' <span class="chip">sekali · ' + esc(k.periode) + '</span>' : '') + (k.jenis === 'potongan' ? ' <span class="chip red">potongan</span>' : '') + '</span><span class="mono">' + rp(k.nominal) + '</span></div>').join('') : '<div class="empty">Belum ada komponen gaji.</div>') + '<div class="sline tot"><span>Total Pendapatan Tetap</span><span class="mono">' + rp(tot) + '</span></div></div>' : '';
    const secs = {
      diri: sect('diri', 'Data Diri', '#6366f1', 'user', grid([kv('NIK Karyawan', e.nik, 1), kv('NIK KTP (16 Digit)', e.ktp, 1), kv('Tanggal Lahir', e.tgl_lahir ? fmtDate(e.tgl_lahir) + (e.umur ? ' (' + e.umur + ')' : '') : ''), kv('Jenis Kelamin', e.jk === 'P' ? 'Perempuan' : e.jk === 'L' ? 'Laki-laki' : ''), kv('Status Pernikahan (PTKP)', e.ptkp)].concat(xby.diri || []))),
      kontak: sect('kontak', 'Kontak', '#0ea5e9', 'mail', grid([kv('Email Google Workspace', e.email), kv('Nomor HP / WhatsApp', e.hp)].concat(xby.kontak || []))),
      alamat: sect('alamat', 'Alamat', '#10b981', 'pin', grid([ '<div style="grid-column:1/-1">' + kv('Alamat Domisili', e.alamat) + '</div>'].concat(xby.alamat || []))),
      pendidikan: sect('pendidikan', 'Pendidikan', '#f59e0b', 'file', grid(xby.pendidikan || []), 'Belum ada data pendidikan. Kolom pendidikan dari Sheet/CSV sumber (mis. Pendidikan, Jurusan, Sekolah) otomatis tampil di sini.'),
      kerja: sect('kerja', 'Kepegawaian', '#8b5cf6', 'badge', grid([kv('Tanggal Masuk', fmtDate(e.tgl_masuk) + ' (' + e.masa_kerja + ')'), kv('Atasan Langsung', e.atasan ? e.atasan + (e.atasan_jabatan ? ' (' + e.atasan_jabatan + ')' : '') : ''), kv('Status Kerja', e.status_kerja), kv('Jenis Karyawan', e.jenis_pekerja + ' · ' + (e.hari_kerja ? e.hari_kerja + ' hari kerja/bulan' : 'hari kerja otomatis')), kv('Peran Sistem', e.peran), kv('Tanggal Keluar', e.tgl_keluar ? fmtDate(e.tgl_keluar) : '')].concat(e.aktif ? [] : [kv('Alasan Keluar', e.alasan_keluar)]).concat(e.wajah === null ? [] : [kv('Wajah untuk Absen', e.wajah ? 'Terdaftar' : 'Belum terdaftar')]).concat(xby.kerja || []))),
      payroll: sect('payroll', 'Payroll & Pajak', '#f43f5e', 'wallet', grid([kv('Rekening Transfer Gaji', [e.bank, e.no_rekening].filter(Boolean).join(' · ')), kv('NPWP', e.npwp, 1), kv('BPJS Kesehatan', e.no_bpjs_kes, 1), kv('BPJS Ketenagakerjaan', e.no_bpjs_tk, 1)].concat(xby.payroll || [])) +
        (e.bisaLihatGaji ? '<div class="card tint" style="margin-top:16px">' + (e.komponen.length ? e.komponen.map(k => '<div class="sline"><span>' + esc(k.nama) + (k.sekali ? ' <span class="chip">sekali · ' + esc(k.periode) + '</span>' : '') + (k.jenis === 'potongan' ? ' <span class="chip red">potongan</span>' : '') + '</span><span class="mono">' + rp(k.nominal) + '</span></div>').join('') : '<div class="empty">Belum ada komponen gaji.</div>') + '<div class="sline tot"><span>Total Pendapatan Tetap</span><span class="mono">' + rp(tot) + '</span></div></div>' : '')),
      lain: (xby.lain || []).length ? sect('lain', 'Data Lainnya', '#64748b', 'file', grid(xby.lain)) : ''
    };
    el.innerHTML = '<button class="linkbtn" id="d-back" style="color:var(--brand);font-size:12.5px;margin-bottom:10px">← Kembali ke Daftar Karyawan</button>' +
      '<div class="pf"><div class="pf-ph"><div id="d-photo" title="' + (e.foto ? 'Klik untuk memperbesar' : 'Belum ada foto') + '"' + (e.foto ? ' style="cursor:zoom-in"' : '') + '>' + (e.foto ? '<img alt="Foto ' + esc(e.nama) + '" src="' + esc(e.foto) + '">' : '<span>' + esc(e.initials) + '</span>') + '</div><button class="rbtn pf-cam" id="d-ph" type="button" title="' + (e.foto ? 'Ganti foto' : 'Unggah foto') + '" aria-label="Unggah foto">' + ic('camera') + '</button></div>' +
      '<div class="pf-main"><h2>' + esc(e.nama) + ' <span class="chip ' + (e.aktif ? 'mint' : 'red') + '">' + (e.aktif ? 'Aktif · ' + esc(e.status_kerja) : 'Nonaktif') + '</span></h2><div class="pf-meta">' + [['NIK', e.nik, 1], ['Jabatan', e.jabatan], ['Departemen', e.departemen], ['Lokasi', e.lokasi || 'Kantor Utama']].filter(x => x[1]).map(x => '<span' + (x[2] ? ' class="mono"' : '') + '>' + esc(x[1]) + '</span>').join('') + '</div></div><div class="pf-act">' + aksi + '</div></div>' +
      '<div class="twocol"><div>' + (lyS ? ['Identitas', 'Data Pribadi', 'Kontak', 'Alamat', 'Kontak Darurat', 'Pendidikan'].map(lyHtml).join('') : secs.diri + secs.kontak + secs.alamat + secs.pendidikan) + '</div><div>' + (lyS ? lyHtml('Kepegawaian') + spHtml + lyHtml('Penggajian') + lyHtml('lain') : secs.kerja + spHtml + secs.payroll + secs.lain) +
      '<section class="sec"><div class="sec-h" style="justify-content:space-between"><span class="row" style="gap:10px"><span class="si">' + ic('file', 'sm') + '</span>Dokumen Karyawan</span><button class="btn primary sm" id="d-up">' + ic('upload') + 'Unggah</button></div>' + docs + '</section></div></div>';
    on(el, 'click', '#d-back', () => go('emp'));
    on(el, 'click', '#d-ph', () => openPhotoDialog({ id: e.id, nama: e.nama, initials: e.initials, foto: e.foto, done: () => go('empDetail', { id: e.id }) }));
    on(el, 'click', '#d-photo', () => { if (e.foto) modal({ title: e.nama, body: '<div style="display:grid;place-items:center"><img alt="" src="' + esc(e.foto) + '" style="width:min(100%,340px);aspect-ratio:3/4;object-fit:cover;border-radius:12px"></div>', actions: [{ label: 'Tutup' }] }); });
    on(el, 'click', '#d-edit', () => empForm(e.id, () => go('empDetail', { id: e.id })));
    on(el, 'click', '#d-face', async () => { if (!await confirmDlg('Reset data wajah?', e.nama + ' harus mendaftarkan wajah lagi sebelum bisa absen.', 'Reset', true)) return; try { await api('face.reset', { id: e.id }); toast('Data wajah direset.', 'ok'); go('empDetail', { id: e.id }); } catch (er) { toast(er.message, 'err'); } });
    on(el, 'click', '#d-off', () => {
      const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      const ALS = ['Pengunduran diri (resign)', 'Kontrak berakhir', 'Pemutusan hubungan kerja (PHK)', 'Pensiun', 'Mutasi / pindah perusahaan', 'Meninggal dunia', 'Lainnya'];
      modal({ title: 'Nonaktifkan karyawan', sub: 'Akun ' + e.nama + ' tidak bisa login lagi; data tetap tersimpan dan bisa diaktifkan kembali.',
        body: '<div class="field"><label class="f">Tanggal Keluar</label><input class="in" type="date" id="of-tgl" value="' + today + '" min="' + esc(e.tgl_masuk || '') + '"></div>' +
          '<div class="field"><label class="f">Alasan Keluar</label><select class="in" id="of-als">' + ALS.map(a => '<option>' + a + '</option>').join('') + '</select></div>' +
          '<div class="field"><label class="f">Catatan (opsional)</label><textarea class="in" id="of-cat" style="min-height:56px" maxlength="180" placeholder="Keterangan tambahan"></textarea></div>',
        actions: [{ label: 'Batal' }, { label: 'Nonaktifkan', cls: 'danger', close: false, onClick: async (mm) => {
          const tgl = $('#of-tgl', mm.el).value; if (!tgl) { toast('Isi tanggal keluar.', 'err'); return false; }
          const cat = $('#of-cat', mm.el).value.trim(), alasan = $('#of-als', mm.el).value + (cat ? ' — ' + cat : '');
          try { await api('emp.deactivate', { id: e.id, tgl_keluar: tgl, alasan }); mm.close(); toast('Karyawan dinonaktifkan.', 'ok'); go('empDetail', { id: e.id }); } catch (er) { if (er.code !== 'LOGIN') toast(limitErr(er), 'err'); }
          return false;
        } }] });
    });
    on(el, 'click', '#d-on', async () => {
      if (!await confirmDlg('Aktifkan kembali?', 'Akun <b>' + esc(e.nama) + '</b> aktif lagi dan bisa login. Tanggal dan alasan keluar dikosongkan.', 'Aktifkan')) return;
      try { await api('emp.reactivate', { id: e.id }); toast('Karyawan diaktifkan kembali.', 'ok'); go('empDetail', { id: e.id }); } catch (er) { if (er.code !== 'LOGIN') toast(limitErr(er), 'err'); }
    });
    on(el, 'click', '#d-reset', () => resetPwDlg(e));
    on(el, 'click', '#d-see', () => faceViewDlg(e.id, e.nama));
    if (S.boot.user.isAdmin && e.aktif && e.lokasiOpts) {
      const sec = document.createElement('div'); sec.className = 'card abs-set'; let dipilih = (e.lokasi_absen || [e.lokasi_id || 'utama']).slice(), antre = Promise.resolve();
      sec.innerHTML = '<h3 class="h-title">Pengaturan Absensi</h3><div class="field"><label class="f">Lokasi absen</label><div class="lok-pick">' + e.lokasiOpts.map(l => '<label class="lok-chip"><input type="checkbox" name="lok" value="' + esc(l.id || 'utama') + '"' + (dipilih.indexOf(l.id || 'utama') >= 0 ? ' checked' : '') + '><span>' + esc(l.nama) + '</span></label>').join('') + '</div></div><label class="sw-row"><span>Akses absensi WFH / WFA</span><input type="checkbox" class="sw" id="d-wfa"' + (e.absen_luar ? ' checked' : '') + '></label>';
      el.appendChild(sec);
      sec.addEventListener('change', ev => {
        const cek = $$('[name=lok]', sec).filter(x => x.checked).map(x => x.value), wfa = $('#d-wfa', sec);
        if (!cek.length) { ev.target.checked = true; return toast('Pilih minimal satu lokasi absen.', 'err'); }
        const utama = dipilih[0];   /* penempatan tetap di urutan pertama selama masih dicentang */
        cek.sort((a, b) => (b === utama) - (a === utama)); dipilih = cek;
        const baru = { id: e.id, lokasi: cek, absen_luar: wfa.checked };
        kirim(() => (antre = antre.catch(() => {}).then(() => api('emp.setAbsen', baru))), { msg: 'Pengaturan absensi disimpan.', ok: r => Object.assign(e, r),
          gagal: () => { dipilih = (e.lokasi_absen || [e.lokasi_id || 'utama']).slice(); $$('[name=lok]', sec).forEach(x => { x.checked = dipilih.indexOf(x.value) >= 0; }); wfa.checked = !!e.absen_luar; } });
      });
    }
    if (S.boot.user.isAdmin && e.kontrak && modulOk('ktr')) {
      const k = e.kontrak, c = document.createElement('button'); c.type = 'button'; c.className = 'card ktr-mini';
      const teks = k.ada ? '<b>' + esc(k.jenis) + (k.status === 'Aktif' ? '' : ' · ' + esc(k.status)) + '</b><small>' + esc(fmtDate(k.mulai)) + ' – ' + (k.berakhir ? esc(fmtDate(k.berakhir)) : 'tidak terbatas') + '</small>' : '<b>Belum ada kontrak</b><small>Klik untuk membuat kontrak</small>';
      c.innerHTML = '<span class="si">' + ic('badge') + '</span><span class="grow"><span class="muted" style="font-size:11.5px">Kontrak</span>' + teks + '</span>' + (k.ada && k.sisa !== null && k.status === 'Aktif' && k.sisa <= 30 ? '<span class="chip ' + (k.sisa < 0 ? 'red">Sudah lewat' : 'amber">' + k.sisa + ' hari lagi') + '</span>' : '') + '<span class="btn sm' + (k.ada ? '' : ' primary') + '">' + (k.ada ? 'Buka' : 'Buat kontrak') + '</span>';
      c.onclick = () => go('ktrDet', { id: e.id, baru: !k.ada && e.aktif });
      el.appendChild(c);
    }
    on(el, 'click', '[data-sppdf]', b => busy(b, async () => saveFile(await api('sp.pdf', { id: b.dataset.sppdf }))));
    on(el, 'click', '[data-doc]', b => busy(b, async () => { const f = await api('doc.download', { id: b.dataset.doc }); if (f.url) window.open(f.url, '_blank', 'noopener'); else download(f.name, f.mime, f.data); }));
    on(el, 'click', '#d-up', async () => {
      const opt = ['KTP', 'NPWP', 'Kontrak', 'Ijazah', 'Lainnya']; let file = null;
      const m = modal({ title: 'Unggah Dokumen', sticky: true, body: '<div class="field"><label class="f">Jenis dokumen</label><select class="in" id="u-j">' + opt.map(o => '<option>' + o + '</option>').join('') + '</select></div><button class="btn block" id="u-pick" type="button">' + ic('clip') + '<span id="u-n">Pilih berkas (PDF/JPG/PNG, maks 5 MB)</span></button>', actions: [{ label: 'Batal' }, { label: 'Unggah', cls: 'primary', close: false, onClick: async (mm) => {
        if (!file) { toast('Pilih berkas dulu.', 'err'); return false; }
        await api('emp.uploadDoc', { karyawan_id: e.id, jenis: $('#u-j', mm.el).value, nama: file.name, file }); mm.close(); toast('Dokumen terunggah.', 'ok'); go('empDetail', { id: e.id }); return false; } }] });
      on(m.el, 'click', '#u-pick', b => busy(b, async () => { const f = await pickFile('application/pdf,image/jpeg,image/png'); if (!f) return; file = await readFile(f, 5); $('#u-n', m.el).textContent = f.name; }));
    });
  }
};

/* ============================ ABSENSI (HR) ============================ */
VIEWS.att = {
  shell: 'd',
  async render(el) {
    const st = { tanggal: '', q: '', status: '', page: 1 };
    el.innerHTML = loadingHtml(6);
    const STAT = ['', 'Tepat Waktu', 'Terlambat', 'Cuti', 'Izin', 'Sakit', 'Menunggu Persetujuan', 'Alpa', 'Belum Absen'];
    const load = async (keep) => {
      const r = await apiRetry('att.list', st); st.tanggal = r.tanggal; const s = r.summary;
      el.innerHTML = dHead('Absensi', esc(fmtDateLong(r.tanggal)) + (r.libur ? ' · Libur: ' + esc(r.libur) : r.hariKerja ? '' : ' · Akhir pekan'), '<input class="in" type="date" id="a-date" value="' + esc(r.tanggal) + '" style="width:auto">') +
        '<div class="grid4" style="margin-bottom:16px"><div class="tile"' + tg('att', { status: 'Tepat Waktu' }) + '><div class="lb">Tepat Waktu</div><div class="nm" style="color:var(--teal)">' + s.tepat + '</div></div><div class="tile"' + tg('att', { status: 'Terlambat' }) + '><div class="lb">Terlambat</div><div class="nm" style="color:var(--amber)">' + s.terlambat + '</div></div><div class="tile"' + tg('att', { status: 'Cuti' }) + '><div class="lb">Cuti / Izin</div><div class="nm" style="color:var(--blue)">' + s.cutiIzin + '</div></div><div class="tile"' + tg('att', { status: 'Belum Absen' }) + '><div class="lb">Belum Absen</div><div class="nm" style="color:var(--red)">' + s.belum + '</div></div></div>' +
        '<div class="toolbar"><div class="searchbox">' + ic('search') + '<input class="in" id="a-q" placeholder="Cari nama atau NIK..." value="' + esc(st.q) + '"></div><select class="in" id="a-st" style="width:auto">' + STAT.map(x => '<option value="' + x + '"' + (st.status === x ? ' selected' : '') + '>' + (x || 'Semua status') + '</option>').join('') + '</select></div>' +
        '<div class="tbl-wrap"><table class="t"><thead><tr><th>Karyawan</th><th>Departemen</th><th>Status</th><th>Masuk</th><th>Pulang</th><th class="r">Jarak</th><th>Sumber</th></tr></thead><tbody>' +
        (r.items.length ? r.items.map(x => '<tr><td><b>' + esc(x.nama) + '</b><div class="muted mono" style="font-size:11px">' + esc(x.nik) + '</div></td><td>' + esc(x.departemen) + '</td><td>' + statusChip(x.status) + (x.menit_terlambat ? ' <span class="muted" style="font-size:11px">' + x.menit_terlambat + ' mnt</span>' : '') + '</td><td class="mono">' + esc(x.jam_masuk || '-') + '</td><td class="mono">' + esc(x.jam_pulang || '-') + '</td><td class="r mono">' + (x.jam_masuk ? esc(x.jarak) + ' m' : '-') + '</td><td>' + esc(x.sumber || '-') + '</td></tr>').join('') : '<tr><td colspan="7" class="empty">Tidak ada data.</td></tr>') + '</tbody></table></div>' + pagerHtml(r.page, r.pageSize, r.total, 'karyawan');
      if (keep) { const q = $('#a-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    };
    const safe = k => load(k).catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    await load();
    el.addEventListener('change', e => { if (e.target.id === 'a-date' && e.target.value) { st.tanggal = e.target.value; st.page = 1; safe(); } if (e.target.id === 'a-st') { st.status = e.target.value; st.page = 1; safe(); } });
    el.addEventListener('input', debounce(e => { if (e.target.id === 'a-q') { st.q = e.target.value; st.page = 1; safe(true); } }, 350));
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; safe(); });
  }
};

/* ============================ PENGAJUAN (HR) ============================ */
VIEWS.req = { shell: 'd', render: el => renderApprovals(el, true) };

/* ============================ PAYROLL ============================ */
const rpNum = v => Number(String(v == null ? '' : v).replace(/\D/g, '')) || 0;
const rpFmt = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/* Angka dari berkas CSV: "Rp 1.500.000", "1500000,00", "1,500,000" dibaca sama; selain itu dikembalikan NaN. */
function csvNum(v) { let s = String(v == null ? '' : v).replace(/^'/, '').replace(/rp|\s/gi, ''); s = s.replace(/[.,]00?$/, '').replace(/[.,](?=\d{3}(\D|$))/g, ''); return /^\d+$/.test(s) ? Number(s) : NaN; }
function saveCsv(name, head, rows) {
  const cell = v => { let s = String(v == null ? '' : v); if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s; return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  download(name, 'text/csv;charset=utf-8', '\ufeff' + [head].concat(rows).map(r => r.map(cell).join(',')).join('\r\n'), true);
}
const payIco = (n, label, attr) => '<button type="button" class="btn sm ico" title="' + esc(label) + '" aria-label="' + esc(label) + '" ' + attr + '>' + ic(n, 'sm') + '</button>';
const payBtn = (id, icon, label, cls) => '<button type="button" class="btn sm ' + (cls || '') + '" id="' + id + '">' + (icon ? ic(icon, 'sm') : '') + label + '</button>';

/* Daftar karyawan bercentang dengan pencarian. rows: {id, nama, sub, kanan, off} */
function pickList(box, rows, on0, onChange) {
  const sel = new Set(on0); let q = '';
  box.innerHTML = '<div class="searchbox">' + ic('search') + '<input class="in" data-pq placeholder="Cari nama atau No. Induk"></div>' +
    '<label class="check pk-all"><input type="checkbox" data-pall> <b data-pn></b></label><div class="pk-list" data-pl></div>';
  const shown = () => rows.filter(r => !q || (r.nama + ' ' + r.sub).toLowerCase().includes(q));
  const head = () => { const v = shown().filter(r => !r.off), n = v.filter(r => sel.has(r.id)).length, a = $('[data-pall]', box); a.checked = !!v.length && n === v.length; a.indeterminate = n > 0 && n < v.length; $('[data-pn]', box).textContent = sel.size + ' dipilih'; if (onChange) onChange(sel); };
  const draw = () => { $('[data-pl]', box).innerHTML = shown().map(r => '<label class="pk-row' + (r.off ? ' off' : '') + '"><input type="checkbox" data-pid="' + esc(r.id) + '"' + (sel.has(r.id) ? ' checked' : '') + (r.off ? ' disabled' : '') + '><span class="pk-main"><b>' + esc(r.nama) + '</b><span>' + esc(r.sub) + '</span></span><span class="pk-side">' + (r.kanan || '') + '</span></label>').join('') || '<div class="empty">Tidak ada yang cocok.</div>'; head(); };
  box.addEventListener('input', e => { if (e.target.matches('[data-pq]')) { q = e.target.value.toLowerCase(); draw(); } });
  box.addEventListener('change', e => { const t = e.target; if (t.matches('[data-pid]')) { if (t.checked) sel.add(t.dataset.pid); else sel.delete(t.dataset.pid); head(); } if (t.matches('[data-pall]')) { shown().filter(r => !r.off).forEach(r => { if (t.checked) sel.add(r.id); else sel.delete(r.id); }); draw(); } });
  draw();
  return sel;
}

async function lemburModal(periode, id) {
  const d = await api('pay.lembur', { periode, karyawan_id: id });
  modal({ title: 'Lembur · ' + d.nama, wide: true, noFocus: true,
    body: d.baris.length ? '<div class="tbl-wrap"><table class="t"><thead><tr><th>Tanggal</th><th>Hari</th><th class="r">Jam</th><th class="r">Pengali</th><th class="r">Nilai</th></tr></thead><tbody>' +
      d.baris.map(b => '<tr><td>' + esc(fmtDate(b.tanggal)) + '</td><td><span class="chip ' + (b.jenis === 'libur' ? 'amber' : '') + '">' + (b.jenis === 'libur' ? 'Libur' : 'Kerja') + '</span></td><td class="r mono">' + b.jam + '</td><td class="r mono">' + b.pengali + '×</td><td class="r mono">' + rp(b.nilai) + '</td></tr>').join('') +
      '</tbody></table></div><div class="kv"><span>Upah per jam</span><span class="mono">' + rp(d.upahJam) + '</span></div><div class="kv"><span>Total ' + d.totalJam + ' jam</span><span class="mono">' + rp(d.total) + '</span></div>' : '<div class="empty">Tidak ada lembur disetujui pada periode ini.</div>',
    actions: [{ label: 'Tutup', cls: 'primary' }] });
}

async function komponenModal(periode, id, done) {
  const d = await api('pay.komponen', { periode, karyawan_id: id });
  const row = (k, baru) => '<div class="kp-row" data-kp>' + (baru ? '<input class="in" data-kn placeholder="Nama, mis. Bonus" maxlength="60">' : '<div class="kp-name"><b data-kn="' + esc(k.nama) + '">' + esc(k.nama) + '</b>' + (k.ubah ? '<span>' + (k.induk == null ? 'periode ini' : 'induk ' + rp(k.induk)) + '</span>' : '') + '</div>') +
    '<div class="kp-amt"><span>Rp</span><input class="in mono" data-kv inputmode="numeric" value="' + rpFmt(k.nominal) + '"' + (d.bisaUbah ? '' : ' disabled') + '></div>' + (d.bisaUbah && (baru || k.induk == null) ? payIco('trash', 'Hapus', 'data-kdel') : '<span></span>') + '</div>';
  const group = (j, label) => '<div class="kp-group" data-kg="' + j + '"><div class="kp-head"><b>' + label + '</b>' + (d.bisaUbah ? '<button type="button" class="linkbtn" data-kadd="' + j + '">+ Tambah</button>' : '') + '</div><div data-krows>' + d.komponen.filter(k => k.jenis === j).map(k => row(k)).join('') + '</div></div>';
  const info = (d.lembur.total ? '<div class="kv"><span>Lembur disetujui · ' + d.lembur.totalJam + ' jam</span><span><button type="button" class="linkbtn" data-klm>' + rp(d.lembur.total) + '</button></span></div>' : '') +
    d.piutang.map(x => '<div class="kv"><span>Cicilan piutang ' + esc(x.n) + '</span><span class="mono">' + rp(x.v) + '</span></div>').join('');
  const m = modal({ title: d.nama, sub: d.nik + ' · ' + d.jabatan, sticky: false, noFocus: true,
    body: group('pendapatan', 'Pendapatan') + group('potongan', 'Potongan') + info,
    actions: d.bisaUbah ? [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async () => {
      const items = []; let salah = '';
      $$('[data-kg]', m.el).forEach(g => $$('[data-kp]', g).forEach(r => { const n = $('[data-kn]', r), nama = n.dataset.kn || n.value.trim(), v = rpNum($('[data-kv]', r).value); if (!nama) { if (v) salah = 'Isi nama komponen baru.'; return; } items.push({ jenis: g.dataset.kg, nama, nominal: v }); }));
      if (salah) { toast(salah, 'err'); return false; }
      await api('pay.adjust', { periode, karyawan_id: id, items }); toast('Tersimpan.', 'ok'); done(); return true;
    } }] : [{ label: 'Tutup', cls: 'primary' }] });
  on(m.el, 'click', '[data-kadd]', b => { const box = $('[data-krows]', b.closest('[data-kg]')); box.insertAdjacentHTML('beforeend', row({ nama: '', nominal: 0 }, true)); $('[data-kn]', box.lastElementChild).focus(); });
  on(m.el, 'click', '[data-kdel]', b => b.closest('[data-kp]').remove());
  on(m.el, 'click', '[data-klm]', b => busy(b, () => lemburModal(periode, id)));
  m.el.addEventListener('input', e => { if (e.target.matches('[data-kv]')) e.target.value = e.target.value.replace(/\D/g, '') ? rpFmt(rpNum(e.target.value)) : ''; });
}

VIEWS.pay = {
  shell: 'd',
  async render(el, p) {
    if (!S.boot.user.canSalary) { el.innerHTML = '<div class="empty">Anda tidak memiliki akses ke data gaji.</div>'; return; }
    const st = { periode: (p && p.periode) || '', tab: (p && p.tab) || 'proses', q: '', dept: '', warn: false, page: 1, lap: '' };
    const PS = 10; let timer = null, alive = true, last = null, ver = 0;
    setCleanup(() => { alive = false; clearTimeout(timer); });
    el.innerHTML = loadingHtml(6);
    const TABS = [['proses', 'Proses Gaji'], ['slip', 'Slip Gaji'], ['thr', 'THR'], ['laporan', 'Laporan'], ['pajak', 'Kalkulator PPh 21']];
    const ro = () => S.boot.lisensi && !S.boot.lisensi.writable;
    const boxEl = () => $('#p-body', el);
    const frame = () => {
      const r = last, s = r.status, locked = s === 'Dikunci';
      el.innerHTML = dHead('Payroll ' + r.label, 'Periode ' + fmtRange(r.start, r.end) + (r.dihitung_at ? ' · Terakhir dihitung ' + esc(fmtStamp(r.dihitung_at)) : ''), '<select class="in" id="p-per" style="width:auto">' + r.periods.map(x => '<option value="' + x.periode + '"' + (x.periode === r.periode ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select>', ' <span class="chip ' + (locked ? 'mint' : s === 'Draft' ? '' : 'amber') + '" style="vertical-align:middle">' + esc(s.toUpperCase()) + '</span>') +
        '<div class="set-tabs" role="tablist">' + TABS.map(t => '<button type="button" role="tab" data-ptab="' + t[0] + '"' + (st.tab === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>').join('') + '</div><div id="p-body"></div>';
      draw();
    };
    const draw = () => { ver++; clearTimeout(timer); ({ proses, slip, thr, laporan, pajak })[st.tab](ver); };
    const reload = async () => { const r = await apiRetry('pay.get', { periode: st.periode }); if (!alive) return; last = r; st.periode = r.periode; frame(); };
    const safe = () => reload().catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    const fail = v => e => { if (alive && v === ver && e.code !== 'LOGIN') boxEl().innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; };

    /* ---------- proses gaji ---------- */
    const filtered = () => last.items.filter(i => (!st.q || (i.nama + ' ' + i.nik).toLowerCase().includes(st.q.toLowerCase())) && (!st.dept || i.dept_id === st.dept) && (!st.warn || i.warn));
    const prosesTable = () => {
      const r = last, s = r.status, rows = filtered(), pages = rows.slice((st.page - 1) * PS, st.page * PS);
      const uang = v => v ? rp(v) : '<span class="muted">-</span>';
      $('#p-tbl', el).innerHTML = '<div class="tbl-wrap"><table class="t pay-t"><thead><tr><th>Karyawan</th><th class="r" title="Hari masuk / hari seharusnya masuk">Hadir</th><th class="r">Gaji &amp; Tunjangan</th><th class="r">Lembur</th><th class="r">Tambahan</th><th class="r">BPJS</th><th class="r">PPh 21</th><th class="r">Potongan</th><th class="r">Neto</th><th></th></tr></thead><tbody>' +
        (pages.length ? pages.map(i => '<tr><td><b>' + esc(i.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(i.nik) + ' · ' + esc(i.jabatan) + '</div></td>' +
          '<td class="r mono" style="white-space:nowrap"><b>' + i.hm + '</b> / ' + i.hs + (i.hs && i.hm < i.hs && r.end < todayStr() ? '<div class="muted" style="font-size:11px;color:var(--amber)">kurang ' + (i.hs - i.hm) + '</div>' : '') + '</td>' +
          '<td class="r mono">' + rp(i.bruto - i.lemRp - i.tambahan) + '</td>' +
          '<td class="r mono" style="white-space:nowrap">' + (i.lemJam > 0 || i.lemRp > 0 ? '<button type="button" class="linkbtn" data-lm="' + esc(i.karyawan_id) + '">' + rp(i.lemRp) + '</button><div class="muted" style="font-size:11px">' + i.lemJam + ' jam</div>' : '<span class="muted">-</span>') + '</td>' +
          '<td class="r mono">' + uang(i.tambahan) + '</td><td class="r mono">' + rp(i.bpjs) + '</td><td class="r mono">' + rp(i.pph21) + '</td><td class="r mono" style="color:' + (i.potongan ? 'var(--red)' : 'inherit') + '">' + uang(i.potongan) + '</td>' +
          '<td class="r mono" style="white-space:nowrap"><b>' + rp(i.neto) + '</b>' + (i.warn ? '<div><span class="tag-warn">' + ic('alert') + (i.selisih > 0 ? '+' : '') + Math.round(i.selisih) + '%</span></div>' : '') + '</td>' +
          '<td class="r">' + payIco(s === 'Dihitung' ? 'edit' : 'eye', s === 'Dihitung' ? 'Ubah komponen' : 'Lihat komponen', 'data-kom="' + esc(i.karyawan_id) + '"') + '</td></tr>').join('')
          : '<tr><td colspan="10" class="empty">' + (r.items.length ? 'Tidak ada yang cocok.' : s === 'Draft' ? 'Payroll periode ini belum dihitung.' : 'Belum ada data.') + '</td></tr>') + '</tbody></table></div>' + pagerHtml(st.page, PS, rows.length, 'karyawan');
    };
    function proses() {
      const r = last, s = r.status, locked = s === 'Dikunci', run = s === 'Berlanjut', isSuper = S.boot.user.isSuper, sx = r.stats, buka = s === 'Draft' || s === 'Dihitung';
      const utama = [], lain = [];
      if (!locked && s !== 'Disetujui') utama.push('<button class="btn primary sm" id="p-run"' + (ro() || run ? ' disabled' : '') + '>' + ic('refresh', 'sm') + (s === 'Draft' ? 'Jalankan Payroll' : 'Hitung Ulang') + '</button>');
      if (s === 'Dihitung' && isSuper) utama.push(payBtn('p-appr', 'checkc', 'Setujui', 'teal'));
      if (s === 'Disetujui') utama.push(payBtn('p-lock', 'lock', 'Kunci & Terbitkan Slip', 'primary'));
      if ((locked || s === 'Disetujui') && isSuper) utama.push(payBtn('p-open', '', 'Buka Kunci'));
      if (buka) lain.push(payBtn('p-imp', 'upload', 'Impor komponen'));
      lain.push(payBtn('p-exp', 'download', 'Ekspor komponen'));
      if (r.items.length) lain.push(payBtn('p-xls', 'sheet', 'Excel'), payBtn('p-trf', 'wallet', 'Transfer bank'));
      if (s === 'Dihitung') lain.push(payBtn('p-reset', 'trash', 'Reset periode', 'danger'));
      const prog = run ? '<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><b>Menghitung payroll…</b><span class="mono" id="p-pn">' + r.progress + ' / ' + r.total + '</span></div><div class="prog"><i style="width:' + (r.total ? Math.round(r.progress / r.total * 100) : 0) + '%"></i></div></div>' : '';
      const stats = '<div class="grid3 pay-stats"><div class="card stat"><div class="lb"><span>Karyawan</span>' + ic('users') + '</div><div class="nm">' + sx.karyawan + '<small> / ' + sx.aktif + '</small></div></div>' +
        '<div class="card stat"><div class="lb"><span>Total Gaji Neto</span>' + ic('wallet') + '</div><div class="nm">' + rp(sx.neto) + '</div></div>' +
        '<div class="card stat"><div class="lb"><span>Selisih &gt;20%</span>' + ic('alert') + '</div><div class="nm" style="color:' + (sx.warn ? 'var(--amber)' : 'inherit') + '">' + sx.warn + '</div></div></div>';
      boxEl().innerHTML = '<div class="pay-acts"><div>' + utama.join('') + '</div><div>' + lain.join('') + '</div></div>' + prog + stats +
        '<div class="toolbar"><div class="searchbox">' + ic('search') + '<input class="in" id="p-q" placeholder="Cari nama atau No. Induk" value="' + esc(st.q) + '"></div><select class="in" id="p-dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + esc(d.id) + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select><button type="button" class="pill ' + (st.warn ? 'on' : '') + '" id="p-warn">Selisih &gt;20%</button></div><div id="p-tbl"></div>';
      prosesTable();
      if (run) timer = setTimeout(poll, 3000);
    }
    const poll = async () => {
      if (!alive || st.tab !== 'proses') return;
      try { const g = await api('pay.progress', { periode: st.periode }); if (!alive) return; if (g.status === 'Berlanjut') { const b = $('.prog i', el), n = $('#p-pn', el); if (b) b.style.width = (g.total ? Math.round(g.progress / g.total * 100) : 0) + '%'; if (n) n.textContent = g.progress + ' / ' + g.total; timer = setTimeout(poll, 3000); } else { toast('Perhitungan payroll selesai.', 'ok'); safe(); } }
      catch (e) { if (e.code === 'NET' && alive) timer = setTimeout(poll, 6000); }
    };
    async function runModal() {
      const d = await api('pay.peserta', { periode: st.periode });
      if (!d.items.length) { toast('Tidak ada karyawan pada periode ini.', 'err'); return; }
      let sel;
      const m = modal({ title: (d.status === 'Draft' ? 'Jalankan Payroll ' : 'Hitung Ulang ') + last.label, noFocus: true, body: '<div data-pick></div>',
        actions: [{ label: 'Batal' }, { label: 'Hitung', cls: 'primary', onClick: async () => {
          if (!sel.size) { toast('Pilih minimal satu karyawan.', 'err'); return false; }
          const body = { periode: st.periode, konfirmasi: true }; if (sel.size < d.items.length) body.ids = [...sel];
          const r = await api('pay.run', body); toast(r && r.selesai ? 'Payroll selesai dihitung.' : 'Perhitungan dimulai…', 'ok'); await reload(); return true;
        } }] });
      sel = pickList($('[data-pick]', m.el), d.items.map(x => ({ id: x.id, nama: x.nama, sub: x.nik + ' · ' + x.jabatan + (x.departemen ? ' · ' + x.departemen : ''), off: !x.gaji, kanan: !x.gaji ? '<span class="chip amber">Belum ada gaji</span>' : x.dihitung ? '<span class="chip mint">Dihitung</span>' : '' })), d.items.filter(x => x.gaji).map(x => x.id));
    }
    async function impor() {
      const f = await pickFile('.csv,text/csv'); if (!f) return;
      if (f.size > 1048576) { toast('Ukuran berkas melebihi 1 MB.', 'err'); return; }
      const g = parseCsv((await f.text()).replace(/^\ufeff/, ''));
      const h = (g[0] || []).map(x => x.trim().toLowerCase()), at = n => h.indexOf(n);
      if (['no_induk', 'jenis', 'komponen', 'nominal'].some(n => at(n) < 0)) { toast('Kolom wajib: no_induk, jenis, komponen, nominal. Pakai berkas dari Ekspor komponen.', 'err', 6000); return; }
      const bad = [], rows = g.slice(1).map((r, i) => { const n = csvNum(r[at('nominal')]); if (isNaN(n)) bad.push(i + 2); return { nik: r[at('no_induk')], jenis: (r[at('jenis')] || '').trim(), nama: r[at('komponen')], nominal: n }; });
      if (bad.length) { toast('Nominal tidak terbaca pada baris ' + bad.slice(0, 5).join(', '), 'err', 6000); return; }
      if (!await confirmDlg('Impor komponen?', rows.length + ' baris untuk ' + esc(last.label) + '.', 'Impor')) return;
      const r = await api('pay.impor', { periode: st.periode, rows });
      if (r.errors.length) modal({ title: 'Belum diimpor', body: r.errors.map(e => '<div class="kv"><span>Baris ' + e.baris + '</span><span>' + esc(e.pesan) + '</span></div>').join(''), actions: [{ label: 'Tutup', cls: 'primary' }] });
      else { toast(r.diterapkan + ' baris diimpor.', 'ok'); await reload(); }
    }

    /* ---------- slip gaji ---------- */
    async function slip(v) {
      const box = boxEl(); box.innerHTML = loadingHtml(4);
      const d = await api('pay.slips', { periode: st.periode }).catch(fail(v)); if (!d || v !== ver || !alive) return;
      if (!d.terbit) { box.innerHTML = '<div class="empty">Slip terbit setelah periode ' + esc(last.label) + ' disetujui dan dikunci.</div>'; return; }
      box.innerHTML = '<div class="pay-acts"><div>' + payBtn('s-pdf', 'download', 'Unduh PDF', 'primary') + payBtn('s-mail', 'mail', 'Kirim Email') + '</div></div><div data-pick></div>';
      const sel = pickList($('[data-pick]', box), d.items.map(x => ({ id: x.id, nama: x.nama, sub: x.nik + (x.departemen ? ' · ' + x.departemen : '') + (x.email ? '' : ' · tanpa email'), kanan: '<span class="mono">' + rp(x.neto) + '</span>' + payIco('download', 'Unduh slip', 'data-s1="' + esc(x.id) + '"') })), d.items.map(x => x.id));
      $('#s-pdf', box).onclick = e => busy(e.currentTarget, async () => { if (!sel.size) return toast('Pilih karyawan.', 'err'); const f = await api(sel.size === 1 ? 'slip.pdf' : 'pay.slipDownload', sel.size === 1 ? { periode: st.periode, karyawan_id: [...sel][0] } : { periode: st.periode, ids: [...sel] }); download(f.name, f.mime, f.data); });
      $('#s-mail', box).onclick = async e => { const b = e.currentTarget; if (!sel.size) return toast('Pilih karyawan.', 'err'); if (!await confirmDlg('Kirim email slip?', sel.size + ' karyawan akan menerima email berisi tautan slip ' + esc(last.label) + '.', 'Kirim')) return; busy(b, async () => { const r = await api('pay.slipKirim', { periode: st.periode, ids: [...sel] }); toast(r.terkirim + ' email masuk antrean' + (r.tanpaEmail ? ' · ' + r.tanpaEmail + ' tanpa email' : ''), 'ok'); }); };
      on($('[data-pick]', box), 'click', '[data-s1]', (b, e) => { e.preventDefault(); busy(b, async () => { const f = await api('slip.pdf', { periode: st.periode, karyawan_id: b.dataset.s1 }); download(f.name, f.mime, f.data); }); });
    }

    /* ---------- THR ---------- */
    async function thr(v) {
      st.thrTgl = st.thrTgl || todayStr();
      const box = boxEl(); box.innerHTML = '<div class="toolbar"><label class="f" for="t-tgl" style="margin:0">Tanggal hari raya</label><input class="in" type="date" id="t-tgl" value="' + st.thrTgl + '" style="width:auto"></div><div id="t-body">' + loadingHtml(4) + '</div>';
      const d = await api('pay.thr', { periode: st.periode, tanggal: st.thrTgl }).catch(fail(v)); if (!d || v !== ver || !alive) return;
      const body = $('#t-body', el), buka = d.status === 'Draft' || d.status === 'Dihitung', ada = d.items.filter(x => x.diterapkan !== null);
      body.innerHTML = '<div class="pay-acts"><div>' + (buka ? payBtn('t-go', 'check', 'Masukkan ke payroll ' + esc(last.label), 'primary') : '') + payBtn('t-csv', 'download', 'CSV') + '</div><div><b class="mono" id="t-tot"></b></div></div><div data-pick></div>';
      const sel = pickList($('[data-pick]', body), d.items.map(x => ({ id: x.id, nama: x.nama, sub: x.nik + ' · ' + x.bulan + ' bulan · upah ' + rp(x.upah), off: !x.thr || !buka, kanan: '<span class="mono">' + rp(x.thr) + '</span>' + (x.diterapkan !== null ? '<span class="chip mint">Masuk</span>' : '') })),
        (ada.length ? ada : d.items.filter(x => x.thr > 0)).map(x => x.id), s => { const t = $('#t-tot', body); if (t) t.textContent = rp(d.items.filter(x => s.has(x.id)).reduce((a, x) => a + x.thr, 0)); });
      $('#t-csv', body).onclick = () => saveCsv('THR_' + st.periode + '.csv', ['no_induk', 'nama', 'tanggal_masuk', 'masa_kerja_bulan', 'upah', 'thr'], d.items.map(x => [x.nik, x.nama, x.masuk, x.bulan, x.upah, x.thr]));
      if (buka) $('#t-go', body).onclick = e => { const b = e.currentTarget; busy(b, async () => { const r = await api('pay.thrApply', { periode: st.periode, tanggal: st.thrTgl, ids: [...sel] }); toast('THR ' + r.jumlah + ' karyawan · ' + rp(r.total), 'ok'); await reload(); }); };
    }

    /* ---------- laporan ---------- */
    const LAP = [['rekap', 'sheet', 'Rekap gaji'], ['departemen', 'building', 'Per departemen'], ['komponen', 'clip', 'Per komponen'], ['pph', 'file', 'PPh 21'], ['bpjs', 'shield', 'BPJS'], ['lembur', 'clock', 'Lembur'], ['piutang', 'wallet', 'Potongan piutang'], ['banding', 'history', 'Banding bulan lalu'], ['tahunan', 'calendar', 'Rekap tahunan']];
    async function laporan(v) {
      const box = boxEl();
      box.innerHTML = '<div class="lap-grid">' + LAP.map(x => '<button type="button" class="lap' + (st.lap === x[0] ? ' on' : '') + '" data-lap="' + x[0] + '">' + ic(x[1], 'sm') + '<span>' + x[2] + '</span></button>').join('') + '</div><div id="l-body"></div>';
      if (!st.lap) return;
      const body = $('#l-body', box); body.innerHTML = loadingHtml(4);
      let d;
      try { d = await api('pay.report', { periode: st.periode, jenis: st.lap }); }
      catch (e) { if (alive && v === ver) body.innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; return; }
      if (!alive || v !== ver) return;
      const num = i => d.rows.length && typeof d.rows[0][i] === 'number';
      const cell = (x, i) => x === '' || x == null ? '' : d.uang.indexOf(i) >= 0 ? rp(x) : st.lap === 'lembur' && i === 2 ? esc(fmtDate(x)) : esc(x);
      const tr = (r, tag) => '<tr>' + r.map((x, i) => '<' + tag + (num(i) ? ' class="r mono"' : '') + '>' + cell(x, i) + '</' + tag + '>').join('') + '</tr>';
      body.innerHTML = '<div class="pay-acts"><div><h3 class="h-title">' + esc(d.judul) + '</h3></div><div>' + payBtn('l-csv', 'download', 'Unduh CSV') + '</div></div><div class="tbl-wrap lap-t"><table class="t"><thead><tr>' + d.head.map((h, i) => '<th' + (num(i) ? ' class="r"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        (d.rows.length ? d.rows.map(r => tr(r, 'td')).join('') : '<tr><td class="empty" colspan="' + d.head.length + '">Tidak ada data.</td></tr>') + '</tbody>' + (d.total ? '<tfoot>' + tr(d.total, 'th') + '</tfoot>' : '') + '</table></div>';
      $('#l-csv', body).onclick = () => saveCsv(d.judul.replace(/[^A-Za-z0-9]+/g, '_') + '_' + st.periode + '.csv', d.head, d.total ? d.rows.concat([d.total]) : d.rows);
    }

    /* ---------- kalkulator ---------- */
    function pajak() {
      const inp = (id, label) => '<div class="field"><label class="f" for="' + id + '">' + label + '</label><input class="in mono" id="' + id + '" inputmode="numeric" data-rp value="' + ((st.kal || {})[id] || '') + '" placeholder="0"></div>';
      boxEl().innerHTML = '<div class="kal"><form class="card" id="k-form">' + inp('k-pokok', 'Gaji pokok') + inp('k-tunj', 'Tunjangan tetap') + inp('k-lain', 'Bonus / pendapatan lain') +
        '<div class="grid2"><div class="field"><label class="f" for="k-nikah">Status</label><select class="in" id="k-nikah"><option value="TK">Tidak kawin</option><option value="K">Kawin</option></select></div><div class="field"><label class="f" for="k-tg">Tanggungan</label><select class="in" id="k-tg"><option>0</option><option>1</option><option>2</option><option>3</option></select></div></div><button class="btn primary" type="submit">Hitung</button></form><div class="card" id="k-out"><div class="empty">Isi gaji lalu tekan Hitung.</div></div></div>';
      $('#k-form', el).onsubmit = e => {
        e.preventDefault(); const b = $('#k-form button', el);
        busy(b, async () => {
          st.kal = { 'k-pokok': $('#k-pokok', el).value, 'k-tunj': $('#k-tunj', el).value, 'k-lain': $('#k-lain', el).value };
          const d = await api('pay.kalkulator', { pokok: rpNum(st.kal['k-pokok']), tunjangan: rpNum(st.kal['k-tunj']), lain: rpNum(st.kal['k-lain']), nikah: $('#k-nikah', el).value, tanggungan: $('#k-tg', el).value });
          const kv = (a, b2) => '<div class="kv"><span>' + a + '</span><span class="mono">' + b2 + '</span></div>';
          $('#k-out', el).innerHTML = kv('Bruto', rp(d.bruto)) + kv('Bruto kena pajak', rp(d.brutoPajak)) + kv('TER kategori ' + esc(d.kategori), d.tarif + '%') + kv('PPh 21 per bulan', rp(d.pph21)) + kv('BPJS ditanggung karyawan', rp(d.bpjs)) + kv('BPJS ditanggung perusahaan', rp(d.perusahaan)) + '<div class="kal-neto"><span>Diterima</span><b class="mono">' + rp(d.neto) + '</b></div>';
        });
      };
    }

    el.addEventListener('change', e => { if (e.target.id === 'p-per') { st.periode = e.target.value; st.page = 1; st.thrTgl = ''; safe(); } if (e.target.id === 'p-dept') { st.dept = e.target.value; st.page = 1; prosesTable(); } if (e.target.id === 't-tgl' && e.target.value) { st.thrTgl = e.target.value; draw(); } });
    el.addEventListener('input', e => { if (e.target.matches('[data-rp]')) e.target.value = e.target.value.replace(/\D/g, '') ? rpFmt(rpNum(e.target.value)) : ''; });
    el.addEventListener('input', debounce(e => { if (e.target.id === 'p-q') { st.q = e.target.value; st.page = 1; prosesTable(); } }, 200));
    on(el, 'click', '[data-ptab]', b => { st.tab = b.dataset.ptab; $$('[data-ptab]', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    on(el, 'click', '#p-warn', b => { st.warn = !st.warn; st.page = 1; b.classList.toggle('on', st.warn); prosesTable(); });
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; prosesTable(); });
    on(el, 'click', '[data-lap]', b => { st.lap = b.dataset.lap; draw(); });
    on(el, 'click', '[data-kom]', b => busy(b, () => komponenModal(st.periode, b.dataset.kom, safe)));
    on(el, 'click', '[data-lm]', b => busy(b, () => lemburModal(st.periode, b.dataset.lm)));
    const act = async (btn, name, msg, label, okMsg) => { if (!(await confirmDlg(label, msg, label, name === 'pay.reset'))) return; await busy(btn, async () => { await api(name, { periode: st.periode }); toast(okMsg, 'ok'); await reload(); }); };
    on(el, 'click', '#p-run', b => busy(b, runModal));
    on(el, 'click', '#p-imp', b => busy(b, impor));
    on(el, 'click', '#p-exp', b => busy(b, async () => { const f = await api('pay.komponenCsv', { periode: st.periode }); saveCsv(f.name, f.head, f.rows); }));
    on(el, 'click', '#p-reset', b => act(b, 'pay.reset', 'Hasil hitung dan perubahan komponen periode ' + esc(last.label) + ' dihapus. Data gaji induk tetap.', 'Reset periode', 'Periode direset.'));
    on(el, 'click', '#p-appr', b => act(b, 'pay.approve', 'Setujui hasil payroll periode ini? Setelah disetujui, periode siap dikunci.', 'Setujui', 'Payroll disetujui.'));
    on(el, 'click', '#p-lock', b => act(b, 'pay.lock', 'Data payroll tidak bisa diubah lagi dan slip gaji diterbitkan ke karyawan.', 'Kunci Periode', 'Periode dikunci. Slip gaji diterbitkan.'));
    on(el, 'click', '#p-open', async b => {
      const alasan = await promptDlg('Buka kunci periode', 'Alasan (wajib, dicatat di Log Audit)', 'Buka Kunci', 'Mis. koreksi tunjangan karyawan', true); if (!alasan) return;
      await busy(b, async () => { await api('pay.reopen', { periode: st.periode, alasan }); toast('Kunci dibuka.', 'ok'); await reload(); });
    });
    on(el, 'click', '#p-xls', b => busy(b, async () => { const f = await api('pay.excel', { periode: st.periode }); if (f.url) { window.open(f.url, '_blank', 'noopener'); toast(f.pesan || 'Berkas dibuka di tab baru.', 'ok'); } else download(f.name, f.mime, f.data); }));
    on(el, 'click', '#p-trf', b => busy(b, async () => { const f = await api('pay.transfer', { periode: st.periode }); download(f.name, f.mime || 'text/csv;charset=utf-8', f.text, true); toast(f.baris + ' baris transfer · ' + rp(f.total) + (f.tanpaRekening ? ' · ' + f.tanpaRekening + ' tanpa rekening' : ''), f.tanpaRekening ? '' : 'ok'); }));
    await reload();
  }
};

/* ============================ PENGATURAN ============================ */
let _leaflet = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (_leaflet) return _leaflet;
  _leaflet = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = () => res(window.L); s.onerror = () => { _leaflet = null; rej(new Error('Peta tidak dapat dimuat')); };
    setTimeout(() => { if (!window.L) { _leaflet = null; rej(new Error('Peta tidak dapat dimuat')); } }, 8000); document.head.appendChild(s);
  });
  return _leaflet;
}
VIEWS.set = {
  shell: 'd',
  async render(el) {
    if (!S.boot.user.isSuper) { el.innerHTML = '<div class="empty">Hanya Super Admin yang dapat membuka pengaturan.</div>'; return; }
    el.innerHTML = loadingHtml(6);
    const d = await apiRetry('set.get'); const c = d.cfg, pr = d.params, L = d.lisensi;
    if (S.setPend) { Object.assign(c, S.setPend.cfg); Object.assign(pr, S.setPend.params); }
    const f = (k, lb, v, ex) => '<div class="field"><label class="f">' + lb + '</label><input class="in" data-c="' + k + '" value="' + esc(v) + '" ' + (ex || '') + '></div>';
    const pf = (k, lb, v) => '<div class="tile"><div class="lb">' + lb + '</div><input class="in mono" data-p="' + k + '" inputmode="decimal" value="' + esc(v) + '" style="margin-top:6px"></div>';
    const ART = { login: ['Gambar Login', '1344 × 756 px (melebar 16:9). Objek utama di sisi kanan.'], header: ['Gambar Header Karyawan', '1600 × 420 px (melebar). Objek utama di kanan atau tengah, tulisan ada di kiri.'] };
    const artMock = (j, hp) => {
      if (j === 'header') return '<div class="art-mock">' + heroBanner('Halo, ' + String(S.boot.user.nama).split(' ')[0], 'Semangat bekerja', '', hp ? 'm' : '') + '</div>';
      const k = artKind(j);
      return '<div class="lg-mock ' + k + (hp ? ' hp' : '') + '">' + (k === 'none' ? '' : '<div class="i"><img alt="" src="' + esc(artSrc(j)) + '"></div>') + '<div class="f"><b></b><i></i><i></i><u></u></div></div>';
    };
    const artCard = j => { const k = artKind(j), badge = k === 'own' ? 'Gambar perusahaan' : k === 'none' ? 'Tanpa gambar' : 'Bawaan';
      return kartu(ART[j][0], '<div class="art-duo"><figure><figcaption>Komputer</figcaption>' + artMock(j, false) + '</figure><figure class="hp"><figcaption>HP</figcaption>' + artMock(j, true) + '</figure></div>' +
        '<div class="art-info">' + ic('image', 'sm') + '<span>Ukuran: <b>' + ART[j][1].split('.')[0] + '</b>.' + ART[j][1].slice(ART[j][1].indexOf('.') + 1) + ' JPG, PNG, atau WebP; diperkecil otomatis.</span></div>' +
        '<div class="art-acts"><button type="button" class="btn primary" data-art-up="' + j + '">' + ic('upload', 'sm') + 'Unggah gambar</button><button type="button" class="btn" data-art-set="' + j + '" data-v=""' + (k === 'def' ? ' disabled' : '') + '>Pakai bawaan</button><button type="button" class="btn danger" data-art-set="' + j + '" data-v="none"' + (k === 'none' ? ' disabled' : '') + '>Hapus</button></div>', '<span class="chip">' + badge + '</span>'); };
    const sw = (k, label, on_) => '<label class="sw-row"><span>' + label + '</span><input type="checkbox" class="sw" data-c="' + k + '"' + (on_ ? ' checked' : '') + '></label>';
    const sl = (k, label, val, opts) => '<div class="field"><label class="f">' + label + '</label><select class="in" data-c="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(val) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>';
    const kartu = (judul, isi, extra) => '<section class="card set-card"><header><h3 class="h-title">' + judul + '</h3>' + (extra || '') + '</header>' + isi + '</section>';
    const kv = rows => rows.map(x => '<div class="kv"><span>' + x[0] + '</span><span>' + x[1] + '</span></div>').join('');
    const adaWajah = !(L.fitur && L.fitur.indexOf('wajah') < 0);
    const bpjs = '<div class="rate-tbl"><div class="rh"></div><div class="rh">Karyawan (%)</div><div class="rh">Perusahaan (%)</div>' +
      [['BPJS Kesehatan', 'bpjs_kes_k', 'bpjs_kes_p'], ['BPJS TK · JHT', 'jht_k', 'jht_p'], ['BPJS TK · JP', 'jp_k', 'jp_p']].map(r => '<div class="rl">' + r[0] + '</div>' + r.slice(1).map(k => '<input class="in mono" data-p="' + k + '" inputmode="decimal" aria-label="' + r[0] + '" value="' + esc(pr[k]) + '">').join('')).join('') + '</div>';
    const TABS = [['perusahaan', 'Perusahaan'], ['absensi', 'Absensi & Cuti'], ['payroll', 'Payroll'], ['notif', 'Notifikasi'], ['gambar', 'Gambar'], ['sistem', 'Lisensi & Sistem']];
    const panel = (id, isi) => '<div class="set-panel" data-panel="' + id + '"' + (id === 'perusahaan' ? '' : ' hidden') + '>' + isi + '</div>';
    el.innerHTML = '<div class="set-page">' + dHead('Pengaturan', '', '<button class="btn primary" id="s-save">' + ic('check') + 'Simpan Perubahan</button>') +
      '<div class="set-tabs" role="tablist">' + TABS.map((t, i) => '<button type="button" role="tab" data-tab="' + t[0] + '"' + (i ? '' : ' class="on"') + '>' + t[1] + '</button>').join('') + '</div>' +
      panel('perusahaan',
        kartu('Profil Perusahaan', '<div class="grid2">' + f('nama_perusahaan', 'Nama perusahaan', c.nama_perusahaan, c.lock_nama ? 'disabled title="Dikelola penyedia lisensi"' : '') + f('domain', 'Domain Google Workspace', c.domain) + f('google_client_id', 'Google Client ID (opsional)', c.google_client_id || '', 'placeholder="xxxx.apps.googleusercontent.com"') + '</div>') +
        kartu('Kantor Utama', '<div class="grid2">' + f('coord', 'Koordinat (lintang, bujur)', c.office_lat + ', ' + c.office_lng, 'id="s-coord"') + f('radius', 'Radius absen (meter)', c.radius, 'inputmode="numeric"') + '</div><div class="mapbox" id="s-map"><div class="empty">Memuat peta…</div></div>', '<button type="button" class="linkbtn" id="s-here">' + ic('target', 'sm') + ' Gunakan lokasi saat ini</button>')) +
      panel('absensi',
        kartu('Jam Kerja & Cuti', '<div class="grid3">' + f('jam_masuk', 'Jam masuk', c.jam_masuk, 'type="time"') + f('toleransi', 'Toleransi (menit)', c.toleransi, 'inputmode="numeric"') + f('cuti_tahunan', 'Cuti tahunan (hari)', c.cuti_tahunan, 'inputmode="numeric"') + '</div>') +
        kartu('Karyawan Tidak Absen', '<div class="grid2">' + sl('absen_mode', 'Penanganan', c.absen_mode === 'auto' ? 'auto' : 'hr', [['hr', 'Perlu tindakan HR'], ['auto', 'Otomatis dicatat Alpa']]) + f('auto_alpa_tunda', 'Alpa otomatis setelah (hari kerja)', c.auto_alpa_tunda, 'inputmode="numeric"') + '</div>') +
        kartu('Verifikasi Absen', sw('allow_outside', 'Izinkan absen di luar radius kantor', c.allow_outside) + (adaWajah ? sw('face_on', 'Wajib verifikasi wajah', c.face_on) + '<div class="grid2" style="margin-top:12px">' + sl('face_thr', 'Ketelitian wajah', Number(c.face_thr), [['0.45', 'Ketat'], ['0.5', 'Normal'], ['0.55', 'Longgar']]) + '</div>' : '<div class="sw-row"><span class="muted">Verifikasi wajah tidak termasuk paket Anda</span></div>'))) +
      panel('payroll',
        kartu('Iuran BPJS', bpjs) +
        kartu('PPh 21', '<div class="grid2">' + sl('pph_metode', 'Metode', c.pph_metode, [['TER', 'TER bulanan + penyesuaian akhir tahun']]) + '</div>')) +
      panel('notif', (modulOk('ktr') ? kartu('Kontrak Akan Berakhir', sw('nilai_kontrak', 'Kirim email pemberitahuan', c.nilai_kontrak) + '<div class="ke-lbl">Penerima</div><div class="ke-grid">' + [['ke_atasan', 'Atasan langsung'], ['ke_hr', 'HR Admin'], ['ke_super', 'Super Admin'], ['ke_karyawan', 'Karyawan ybs.']].map(x => '<label class="check"><input type="checkbox" data-c="' + x[0] + '"' + (c[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>').join('') + '</div><div class="grid2" style="margin-top:12px">' + f('kontrak_cc', 'Email tambahan (pisahkan dengan koma)', c.kontrak_cc, 'placeholder="direksi@perusahaan.com"') + f('nilai_hari', 'Dikirim berapa hari sebelum berakhir', c.nilai_hari, 'inputmode="numeric"') + (S.boot.modul.indexOf('penilaian') >= 0 ? sl('nilai_penilai', 'Pengisi penilaian kinerja', c.nilai_penilai, [['atasan', 'Atasan langsung'], ['hr', 'HR Admin']].concat((d.penilaiOpts || []).map(o => [o[0], esc(o[1])]))) : '') + '</div>') : '') + kartu('Email', sw('email_keputusan', 'Email karyawan saat pengajuan disetujui / ditolak', c.email_keputusan) + '<div style="margin-top:14px">' + f('app_url', 'Alamat aplikasi untuk tautan email (GitHub Pages)', c.app_url || (window.NEXTONE_API ? location.origin + location.pathname : ''), 'placeholder="https://nama.github.io/nextone/"') + '</div>')) +
      panel('gambar', ['login', 'header'].map(j => '<div data-art="' + j + '">' + artCard(j) + '</div>').join('')) +
      panel('sistem',
        kartu('Lisensi', kv([['Paket', esc((L.paket || (L.mode === 'percobaan' ? 'Masa percobaan' : 'Belum diketahui')) + (L.maks && L.paket ? ' (maks. ' + L.maks + ' karyawan)' : ''))], ['Kunci', esc(L.kunci || '-')], ['Berlaku', esc(L.sampai ? 'Aktif s/d ' + fmtDate(L.sampai) : (L.mode === 'aktif' ? 'Aktif selamanya' : '-'))], ['Fitur', esc(L.fitur ? L.fitur.length + ' fitur: ' + L.fitur.join(', ') : 'Semua fitur')], ['Validasi terakhir', esc(L.validasi ? fmtStamp(L.validasi) : '-')]]) +
          (L.catatan ? '<div class="banner" style="margin-top:12px">' + esc(L.catatan) + '</div>' : '') +
          '<label class="f" style="margin-top:14px" for="s-key">Kunci lisensi</label><div class="inline-act"><input class="in mono" id="s-key" placeholder="SHR-XXX-0000-0000"><button type="button" class="btn primary" id="s-lic">Aktifkan</button><button type="button" class="btn" id="s-val">' + ic('refresh', 'sm') + 'Validasi ulang</button></div>',
          '<span class="chip ' + (L.mode === 'aktif' || L.mode === 'internal' ? 'mint' : 'amber') + '">' + esc(L.label) + '</span>') +
        kartu('Otomatisasi', kv([['Pemicu terjadwal', '<span class="chip ' + (d.otomatisasi.aktif >= d.otomatisasi.total ? 'mint' : 'amber') + '">' + d.otomatisasi.aktif + '/' + d.otomatisasi.total + ' aktif</span>'], ['Kuota email harian', d.email.terpakai + ' / ' + d.email.total], ['Pencadangan Drive', esc(d.backup || '-')], ['Versi', esc(d.versi || '-')]]) +
          (d.sheetUrl ? '<a class="btn" style="margin-top:12px" href="' + esc(d.sheetUrl) + '" target="_blank" rel="noopener">' + ic('sheet', 'sm') + 'Buka Google Sheet</a>' : ''))) +
      '</div>';

    on(el, 'click', '.set-tabs [data-tab]', b => { $$('.set-tabs [data-tab]', el).forEach(x => x.classList.toggle('on', x === b)); $$('[data-panel]', el).forEach(x => { x.hidden = x.dataset.panel !== b.dataset.tab; }); if (map) setTimeout(() => map && map.invalidateSize(), 50); });
    const artRedraw = j => { const box = $('[data-art="' + j + '"]', el); if (box) box.innerHTML = artCard(j); };
    ['login', 'header'].forEach(async j => { const v = j === 'header' ? (S.boot.cfg.banner_v || '') : null; try { const d = await api('art.get', { jenis: j }); if (PENDING) return; if (d.gambar) store('shr_art_' + j, JSON.stringify({ v: d.v, img: d.gambar }), true); if (j === 'header') S.boot.cfg.banner_v = d.v; else { window.__BRAND__ = window.__BRAND__ || {}; window.__BRAND__.loginV = d.v; store('shr_loginv', d.v || null, true); } artRedraw(j); } catch (e) { /* pakai yang tersimpan */ } });
    on(el, 'click', '[data-art-up]', b => { const j = b.dataset.artUp, f = document.createElement('input'); f.type = 'file'; f.accept = 'image/jpeg,image/png,image/webp'; f.onchange = async () => { if (!f.files[0]) return; try { saveArt(j, await artFromFile(f.files[0], j), () => artRedraw(j), 'Gambar disimpan.'); } catch (e) { toast(e.message, 'err'); } }; f.click(); });
    on(el, 'click', '[data-art-set]', async b => { const j = b.dataset.artSet, v = b.dataset.v; if (v === 'none' && !await confirmDlg('Hapus gambar?', 'Tampil tanpa gambar. Bisa diunggah lagi kapan saja.', 'Hapus', true)) return; saveArt(j, v, () => artRedraw(j), v ? 'Gambar dihapus.' : 'Kembali ke gambar bawaan.'); });
    /* peta */
    const coord = () => { const m = String($('#s-coord', el).value).split(/[,;\s]+/).map(Number); return m.length >= 2 && isFinite(m[0]) && isFinite(m[1]) && Math.abs(m[0]) <= 90 && Math.abs(m[1]) <= 180 ? [m[0], m[1]] : null; };
    const rad = () => Math.max(10, Number($('[data-c="radius"]', el).value) || 100);
    let map = null, mk = null, ci = null;
    const setPt = (lat, lng, pan) => { $('#s-coord', el).value = lat.toFixed(6) + ', ' + lng.toFixed(6); if (mk) { mk.setLatLng([lat, lng]); ci.setLatLng([lat, lng]); if (pan) map.setView([lat, lng], map.getZoom()); } };
    loadLeaflet().then(Lf => {
      if (!$('#s-map', el)) return; const p0 = coord() || [-6.2297, 106.8295]; ($('#s-map', el)||NUL).innerHTML = '';
      map = Lf.map('s-map', { zoomControl: true, attributionControl: true }).setView(p0, 17);
      Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
      mk = Lf.marker(p0, { draggable: true }).addTo(map); ci = Lf.circle(p0, { radius: rad(), color: '#312E81', fillColor: '#312E81', fillOpacity: .12, weight: 2 }).addTo(map);
      mk.on('drag', e => { const q = e.target.getLatLng(); ci.setLatLng(q); }); mk.on('dragend', e => { const q = e.target.getLatLng(); setPt(q.lat, q.lng); });
      setTimeout(() => map && map.invalidateSize(), 200);
      setCleanupMap = () => { try { map.remove(); } catch (e) { /* abaikan */ } };
    }).catch(() => { const m = $('#s-map', el); if (m) m.innerHTML = '<div class="empty">Peta tidak dapat dimuat. Isi koordinat secara manual.</div>'; });
    var setCleanupMap = null; setCleanup(() => { if (setCleanupMap) setCleanupMap(); });
    el.addEventListener('input', e => { if (!map) return; if (e.target.id === 's-coord') { const q = coord(); if (q) { mk.setLatLng(q); ci.setLatLng(q); map.setView(q); } } if (e.target.dataset.c === 'radius') ci.setRadius(rad()); });
    on(el, 'click', '#s-here', b => busy(b, () => new Promise((res) => {
      if (!navigator.geolocation) { toast('Perangkat tidak mendukung GPS.', 'err'); return res(); }
      navigator.geolocation.getCurrentPosition(pos => { setPt(pos.coords.latitude, pos.coords.longitude, true); res(); }, () => { toast('Lokasi tidak dapat diakses. Izinkan akses lokasi di browser.', 'err'); res(); }, { enableHighAccuracy: true, timeout: 10000 });
    })));
    on(el, 'click', '#s-save', () => {
      const q = coord(); if (!q) { toast('Koordinat tidak valid. Format: -6.2297, 106.8295', 'err'); return; }
      const cfg = {}; $$('[data-c]', el).forEach(i => { if (i.dataset.c === 'coord') return; cfg[i.dataset.c] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
      cfg.office_lat = q[0]; cfg.office_lng = q[1];
      const params = {}; $$('[data-p]', el).forEach(i => { params[i.dataset.p] = i.value.trim().replace(',', '.'); });
      const pend = S.setPend = { cfg, params }, lepas = () => { if (S.setPend === pend) S.setPend = null; };
      kirim(() => api('set.save', pend), { msg: 'Pengaturan disimpan.', ok: lepas, gagal: lepas });
    });
    on(el, 'click', '#s-lic', b => busy(b, async () => { const k = $('#s-key', el).value.trim(); if (!k) { toast('Isi kunci lisensi.', 'err'); return; } await api('set.license', { key: k }); toast('Kunci lisensi disimpan.', 'ok'); go('set'); }));
    on(el, 'click', '#s-val', b => busy(b, async () => { const r = await api('set.validate'); toast((r && r.pesan) || 'Validasi lisensi selesai.', 'ok'); go('set'); }));
  }
};

/* ============================ LOG AUDIT ============================ */
VIEWS.audit = {
  shell: 'd',
  async render(el) {
    if (!S.boot.user.isSuper) { el.innerHTML = '<div class="empty">Hanya Super Admin yang dapat melihat log audit.</div>'; return; }
    const st = { q: '', aksi: '', page: 1, pageSize: 20 };
    el.innerHTML = loadingHtml(6);
    const load = async (keep) => {
      const r = await apiRetry('audit.list', st);
      el.innerHTML = dHead('Log Audit', 'Catatan permanen aktivitas sensitif — tidak dapat diubah dari aplikasi') +
        '<div class="toolbar"><div class="searchbox">' + ic('search') + '<input class="in" id="l-q" placeholder="Cari pengguna, aksi, atau objek..." value="' + esc(st.q) + '"></div></div>' +
        '<div class="tbl-wrap"><table class="t"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Objek</th><th>Perubahan</th></tr></thead><tbody>' +
        (r.items.length ? r.items.map(a => '<tr><td class="mono" style="white-space:nowrap">' + esc(a.waktu) + '</td><td>' + esc(a.pengguna) + '</td><td><b>' + esc(a.aksi) + '</b></td><td>' + esc(a.objek) + (a.id_objek ? '<div class="muted mono" style="font-size:11px">' + esc(a.id_objek) + '</div>' : '') + '</td><td style="max-width:300px;font-size:12px">' + (a.nilai_lama || a.nilai_baru ? '<span class="muted">' + esc(String(a.nilai_lama || '').slice(0, 80)) + '</span>' + (a.nilai_lama && a.nilai_baru ? ' → ' : '') + esc(String(a.nilai_baru || '').slice(0, 80)) : '-') + '</td></tr>').join('') : '<tr><td colspan="5" class="empty">Belum ada catatan.</td></tr>') + '</tbody></table></div>' + pagerHtml(r.page, r.pageSize, r.total, 'catatan');
      if (keep) { const q = $('#l-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
    };
    const safe = k => load(k).catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    await load();
    el.addEventListener('input', debounce(e => { if (e.target.id === 'l-q') { st.q = e.target.value; st.page = 1; safe(true); } }, 350));
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; safe(); });
  }
};
