/* =====================================================================
 * JS_Admin3 — layar HR lanjutan (bagian 2):
 * KPI, surat peringatan, laporan & rekap absensi, pusat unduh, jadwal, pengumuman,
 * visibilitas menu, impor CSV dengan pemetaan kolom, audit log
 * ===================================================================== */
const thisMonth = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7);
const todayStr = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

/* ============================ KPI ============================ */
VIEWS.kpi = {
  shell: 'd',
  async render(el, p) {
    const st = { filter: (p && p.filter) || 'semua', q: '', page: 1, periode: '' };
    const lp = listPage(el, 'kpi.get', st, r => {
      const s = r.stats, c = r.counts, col = x => !x.dinilai ? 'var(--muted)' : x.skor >= 90 ? 'var(--teal)' : x.predikat === 'Perlu Bimbingan' ? 'var(--red)' : 'var(--ink)';
      st.periode = r.periode;
      const rows = r.items.map(x => '<tr><td>' + personCell(x) + '</td><td style="max-width:260px;font-size:12.5px">' + esc(x.indikator || '—') + '</td><td><b class="mono" style="color:' + col(x) + '">' + (x.dinilai ? dfmt(x.skor) + '%' : '—') + '</b></td><td>' + chipS(x.predikat) + '</td><td class="r">' +
        (r.canEdit ? '<button class="btn sm ' + (x.predikat === 'Perlu Bimbingan' || !x.dinilai ? 'primary' : '') + '" data-ev="' + x.karyawan_id + '">' + (x.dinilai ? (x.predikat === 'Perlu Bimbingan' ? 'Evaluasi' : 'Lihat Rincian') : 'Nilai') + '</button>' : '<button class="btn sm" data-ev="' + x.karyawan_id + '">Lihat Rincian</button>') + '</td></tr>').join('');
      return dHead('KPI & Penilaian Kinerja', 'Pantau pencapaian target KPI per divisi, skor individu, dan evaluasi kuartal ' + esc(r.periode.replace('-', ' ')),
        '<select class="in" data-st="periode" style="width:auto">' + r.periods.map(p => '<option' + (p === r.periode ? ' selected' : '') + '>' + p + '</option>').join('') + '</select>' + (r.canEdit ? '<button class="btn primary sm" id="k-tgt">' + ic('target') + 'Tetapkan Target KPI</button>' : '')) +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Rata-rata Skor KPI', dfmt(s.rata) + '%', 'Target perusahaan ' + r.targetPerusahaan + '%') + dStat('Mencapai Target (≥ ' + r.targetPerusahaan + '%)', s.capai + ' / ' + s.dinilai, s.dinilai + ' karyawan sudah dinilai') + dStat('Perlu Bimbingan (< 70%)', s.bimbingan, 'Dijadwalkan sesi 1-on-1', '<span class="chip amber">Coaching</span>', 'a') + dStat('Progres Evaluasi', s.dinilai + ' / ' + s.total, s.belum + ' karyawan belum dinilai', '<span class="chip blue">' + s.belum + ' Sisa</span>') + '</div>' +
        '<div class="card" style="margin-bottom:16px"><div class="row between"><h3 class="h-title">Rata-rata Capaian KPI Per Divisi</h3><span class="muted" style="font-size:12px">Target perusahaan ' + r.targetPerusahaan + '%</span></div><div class="grid4" style="margin-top:12px">' +
        r.divisi.map(d => '<div class="tile"><div class="row between"><b style="font-size:13px">' + esc(d.nama) + '</b><b class="mono" style="color:var(--teal)">' + (d.dinilai ? dfmt(d.rata) + '%' : '—') + '</b></div><div class="prog" style="margin:8px 0"><i style="width:' + Math.min(100, d.rata) + '%"></i></div><div class="muted" style="font-size:11.5px">' + d.dinilai + ' dinilai · ' + d.belum + ' belum</div></div>').join('') + '</div></div>' +
        '<div class="toolbar">' + filterChips([['semua', 'Semua', c.semua], ['baik', 'Sangat Baik ≥90%', c.baik], ['bimbingan', 'Perlu Bimbingan', c.bimbingan], ['belum', 'Belum Dinilai', c.belum]], st.filter) + searchBox(st.q, 'Cari nama, NIK, atau divisi...') + '</div>' +
        tblWrap([['Karyawan'], ['Indikator Utama'], ['Skor KPI'], ['Predikat'], ['Aksi', 'r']], rows || emptyRow(5), pagerHtml(r.page, r.pageSize, r.total, 'karyawan'));
    });
    await lp.load();
    let last = null; const orig = lp.load; // simpan data terakhir untuk modal
    const rowOf = async id => (await api('kpi.get', { periode: st.periode, pageSize: 500, page: 1 })).items.find(x => x.karyawan_id === id);
    on(el, 'click', '[data-ev]', async b => {
      const x = await rowOf(b.dataset.ev), edit = S.boot.user.isAdmin;
      modal({ title: (edit ? 'Evaluasi KPI · ' : 'Rincian KPI · ') + x.nama, sub: st.periode + ' · ' + x.departemen, body: fldHtml('e-i', 'Indikator utama', inp('e-i', x.indikator, 'text', 'maxlength="160"' + (edit ? '' : ' disabled'))) + '<div class="fgrid">' + fldHtml('e-s', 'Skor KPI (%)', inp('e-s', x.skor || '', 'number', 'min="0" max="150" step="0.1"' + (edit ? '' : ' disabled'))) + fldHtml('e-t', 'Target (%)', inp('e-t', x.target, 'number', 'disabled')) + '</div>' + fldHtml('e-c', 'Catatan penilai', '<textarea class="in" id="e-c" maxlength="300"' + (edit ? '' : ' disabled') + '>' + esc(x.catatan) + '</textarea>'),
        actions: edit ? [{ label: 'Batal', onClick: () => true }, { label: 'Simpan Penilaian', cls: 'primary', onClick: async m => { try { await api('kpi.save', { karyawan_id: x.karyawan_id, periode: st.periode, indikator: val('e-i', m.el), skor: val('e-s', m.el), target: x.target, catatan: val('e-c', m.el) }); toast('Penilaian tersimpan.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] : [{ label: 'Tutup', onClick: () => true }] });
    });
    on(el, 'click', '#k-tgt', () => modal({ title: 'Tetapkan target KPI', sub: 'Target perusahaan dipakai untuk predikat dan indikator pencapaian.', body: fldHtml('t-v', 'Target skor perusahaan (%)', inp('t-v', 85, 'number', 'min="50" max="100"')), actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async m => { try { await api('kpi.target', { target: val('t-v', m.el) }); toast('Target diperbarui.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] }));
  }
};

/* ============================ SURAT PERINGATAN ============================ */
VIEWS.sp = {
  shell: 'd',
  async render(el, p) {
    const st = { filter: (p && p.filter) || 'semua', q: '', page: 1 };
    const lp = listPage(el, 'sp.list', st, r => {
      const s = r.stats, c = r.counts;
      const rows = r.items.map(x => '<tr><td><span class="mono" style="font-size:12px">' + esc(x.nomor) + '</span><div><b>' + esc(x.nama) + '</b> <span class="muted mono" style="font-size:11px">' + esc(x.nik) + '</span></div></td><td><span class="chip ' + (x.tingkat === 'SP2' ? 'amber' : x.tingkat === 'SP3' ? 'red' : 'blue') + '">' + esc(x.tingkat) + '</span></td><td style="max-width:280px;font-size:12.5px">' + esc(x.uraian) + '</td><td class="mono" style="font-size:12px;white-space:nowrap">' + esc(fmtDate(x.tgl_terbit)) + ' – ' + esc(fmtDate(x.berlaku_sampai)) + '</td><td>' + chipS(x.status) + '</td><td class="r" style="white-space:nowrap">' + (x.status === 'Belum TTD' ? '<button class="btn sm teal" data-sign="' + x.id + '">Tandai TTD</button> ' : '') + '<button class="btn sm" data-pdf="' + x.id + '">' + ic('download', 'sm') + 'PDF</button></td></tr>').join('');
      return dHead('Surat Peringatan & Pembinaan', 'Kelola penerbitan SP1, SP2, SP3, masa berlaku, dan arsip PDF di <span class="mono">Drive/Next One</span>', '<button class="btn sm" id="s-xls">' + ic('sheet') + 'Ekspor Excel</button><button class="btn primary sm" data-go="spNew">' + ic('plus') + 'Terbitkan SP Baru</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('SP Aktif Berlaku', s.aktif, s.sp1 + ' SP1 · ' + s.sp2 + ' SP2 · ' + s.sp3 + ' SP3', '<span class="chip red">Pembinaan</span>') + dStat('Menunggu Tanda Tangan', s.belumTtd, 'Konfirmasi tanda terima karyawan', '<span class="chip amber">Perlu TTD</span>', 'a') + dStat('Berakhir Bulan Ini', s.berakhirBulanIni, 'Selesai masa pembinaan', '<span class="chip mint">Bulan ini</span>') + dStat('Total Diterbitkan ' + new Date().getFullYear(), s.tahunIni, s.arsip + ' sudah arsip PDF') + '</div>' +
        '<div class="toolbar">' + filterChips([['semua', 'Semua', c.semua], ['aktif', 'Aktif Berlaku', c.aktif], ['SP1', 'SP1', c.SP1], ['SP2', 'SP2', c.SP2], ['selesai', 'Selesai', c.selesai]], st.filter) + searchBox(st.q, 'Cari nama, NIK, atau nomor SP...') + '</div>' +
        tblWrap([['Nomor & Karyawan'], ['Tingkat'], ['Ringkasan Pelanggaran'], ['Masa Berlaku'], ['Status'], ['Aksi', 'r']], rows || emptyRow(6), pagerHtml(r.page, r.pageSize, r.total, 'surat'));
    });
    await lp.load();
    on(el, 'click', '[data-pdf]', b => busy(b, async () => saveFile(await api('sp.pdf', { id: b.dataset.pdf }))));
    on(el, 'click', '[data-sign]', b => busy(b, async () => { await api('sp.sign', { id: b.dataset.sign }); toast('Surat ditandai sudah ditandatangani.', 'ok'); lp.safe(); }));
    on(el, 'click', '#s-xls', b => busy(b, async () => { const r = await api('sp.list', { pageSize: 100 }); exportCsv('Surat_Peringatan', ['Nomor', 'NIK', 'Nama', 'Tingkat', 'Kategori', 'Uraian', 'Terbit', 'Berlaku Sampai', 'Status'], r.items.map(x => [x.nomor, x.nik, x.nama, x.tingkat, x.kategori, x.uraian, x.tgl_terbit, x.berlaku_sampai, x.status])); }));
  }
};
const SP_KAT = ['Kedisiplinan & Keterlambatan Kehadiran', 'Mangkir / Tidak Masuk Tanpa Keterangan', 'Kelalaian Pekerjaan', 'Pelanggaran SOP & Kebijakan', 'Perilaku & Etika Kerja'];
VIEWS.spNew = {
  shell: 'd',
  async render(el) {
    const m = await apiRetry('sp.meta', {}); let tingkat = 'SP1', meta = m, info = '';
    const emps = m.employees;
    el.innerHTML = backLink('sp', 'Kembali ke Daftar Surat Peringatan') + dHead('Terbitkan Surat Peringatan & Pembinaan', 'Isi rincian pelanggaran untuk menghasilkan draf PDF otomatis dan menyimpannya ke <span class="mono">Drive/Next One/SP</span>') +
      '<div class="twocol"><div class="card">' + fldHtml('sp-e', 'Pilih Karyawan', sel('sp-e', [['', '— Pilih karyawan —']].concat(emps.map(e => [e.id, e.nama + ' (' + e.nik + ' · ' + e.jabatan + ')'])), '')) + '<div id="sp-info" class="muted" style="font-size:12px;margin:-6px 0 12px"></div>' +
      '<div class="field"><label class="f">Tingkat Surat Peringatan / Pembinaan</label><div class="seg" id="sp-t">' + ['Pembinaan', 'SP1', 'SP2', 'SP3'].map(t => '<button type="button" data-t="' + t + '" class="' + (t === tingkat ? 'on' : '') + '">' + t + '</button>').join('') + '</div></div>' +
      '<div class="fgrid">' + fldHtml('sp-n', 'Nomor Surat (Otomatis)', inp('sp-n', '', 'text', 'readonly')) + fldHtml('sp-d', 'Tanggal Terbit', inp('sp-d', m.today, 'date')) + fldHtml('sp-b', 'Berlaku Hingga', inp('sp-b', m.berlaku, 'date')) + '</div>' +
      fldHtml('sp-k', 'Kategori Pelanggaran', sel('sp-k', SP_KAT.map(x => [x, x]), SP_KAT[0])) + fldHtml('sp-u', 'Uraian Alasan Pelanggaran', '<textarea class="in" id="sp-u" maxlength="1000" placeholder="Jelaskan kronologi dan dasar pelanggaran"></textarea>') + fldHtml('sp-r', 'Rencana Pembinaan & Tindak Lanjut', '<textarea class="in" id="sp-r" maxlength="600"></textarea>') +
      '<label class="check" style="margin:6px 0 14px"><input type="checkbox" id="sp-ttd" checked> Wajib ditandatangani karyawan sebelum aktif</label><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" id="sp-draft">Simpan Draf</button><button class="btn primary" id="sp-go">' + ic('file') + 'Terbitkan & Buat PDF</button></div></div>' +
      '<div class="card" id="sp-prev"></div></div>';
    const data = () => ({ karyawan_id: val('sp-e'), tingkat, nomor: '', kategori: val('sp-k'), uraian: val('sp-u'), rencana: val('sp-r'), tgl_terbit: val('sp-d'), berlaku_sampai: val('sp-b'), perluTtd: $('#sp-ttd').checked });
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const nomor = () => { const d = val('sp-d') || m.today; return (tingkat === 'Pembinaan' ? 'PB' : tingkat) + '/HR/' + roman[+d.slice(5, 7) - 1] + '/' + d.slice(0, 4) + '/' + ('00' + meta.nomorBerikut).slice(-3); };
    const preview = () => {
      const e = emps.find(x => x.id === val('sp-e')) || { nama: '(pilih karyawan)', nik: '-', jabatan: '', departemen: '' }; $('#sp-n').value = nomor();
      ($('#sp-prev')||NUL).innerHTML = '<div class="row between"><b>Pratinjau Draf PDF Otomatis</b><button class="btn sm" id="sp-dl">' + ic('download', 'sm') + 'Unduh Draf</button></div><div style="border:1px solid var(--line);border-radius:12px;padding:18px;margin-top:10px;font-size:12px;line-height:1.55"><div style="text-align:center"><b>' + esc(S.boot.cfg.nama_perusahaan) + '</b><div class="muted">Divisi Sumber Daya Manusia (HRD)</div></div><hr style="border:0;border-top:1px solid var(--line);margin:10px 0"><div style="text-align:center"><b>SURAT ' + (tingkat === 'Pembinaan' ? 'PEMBINAAN' : 'PERINGATAN ' + ({ SP1: 'PERTAMA (SP1)', SP2: 'KEDUA (SP2)', SP3: 'KETIGA (SP3)' }[tingkat])) + '</b><div class="mono">No: ' + esc($('#sp-n').value) + '</div></div>' +
        '<div class="tile" style="margin:10px 0"><div class="row between"><span class="muted">Nama / NIK</span><b>' + esc(e.nama) + ' (' + esc(e.nik) + ')</b></div><div class="row between"><span class="muted">Jabatan / Divisi</span><b>' + esc(e.jabatan) + (e.departemen ? ' · ' + esc(e.departemen) : '') + '</b></div><div class="row between"><span class="muted">Masa Berlaku</span><b>' + esc(fmtDate(val('sp-d'))) + ' – ' + esc(fmtDate(val('sp-b'))) + '</b></div></div><p>Berdasarkan catatan kedisiplinan dan peraturan perusahaan, surat ini diterbitkan atas pelanggaran:</p><p style="background:var(--sand);padding:8px;border-radius:8px">' + (esc(val('sp-u')) || '<span class="muted">Uraian pelanggaran akan tampil di sini.</span>') + '</p><div class="fgrid" style="margin-top:14px;text-align:center"><div>Diterbitkan oleh,<br><br><b>HR</b></div><div>Disetujui atasan,<br><br><b>' + esc((info || '').split(' (')[0] || '—') + '</b></div><div>Diterima,<br><br><b>' + esc(e.nama) + '</b></div></div></div>';
    };
    el.addEventListener('input', e => { if (e.target.id !== 'sp-n') preview(); });
    el.addEventListener('change', async e => { if (e.target.id === 'sp-e') { try { meta = await api('sp.meta', { karyawan_id: e.target.value }); info = meta.atasan || ''; const rw = (meta.riwayat || []).filter(x => x.status === 'Aktif'); ($('#sp-info')||NUL).innerHTML = e.target.value ? 'Riwayat: ' + (rw.length ? rw.map(x => esc(x.tingkat)).join(', ') + ' aktif' : 'Belum ada SP aktif') + ' · Atasan: ' + esc(info) : ''; preview(); } catch (x) { toast(x.message, 'err'); } } else preview(); });
    on(el, 'click', '[data-t]', b => { tingkat = b.dataset.t; $$('#sp-t button').forEach(x => x.classList.toggle('on', x === b)); preview(); });
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '#sp-dl', b => busy(b, async () => saveFile(await api('sp.pdf', Object.assign(data(), { nomor: $('#sp-n').value })))));
    const save = (b, draf) => busy(b, async () => { const d = data(); d.nomor = $('#sp-n').value; d.draf = draf; const r = await api('sp.save', d); if (!draf) saveFile(await api('sp.pdf', { id: r.id })); toast((draf ? 'Draf tersimpan: ' : 'Surat diterbitkan: ') + r.nomor, 'ok'); go('sp'); });
    $('#sp-draft').onclick = e => save(e.currentTarget, true); $('#sp-go').onclick = e => save(e.currentTarget, false);
    preview();
  }
};

/* ============================ LAPORAN & REKAP ABSENSI ============================ */
VIEWS.lap = {
  shell: 'd',
  async render(el) {
    const st = { periode: thisMonth(), q: '', dept: '', page: 1 };
    const lp = listPage(el, 'rpt.absen', st, r => {
      const rows = r.items.map(x => '<tr><td>' + personCell(x) + '<div class="muted" style="font-size:11px">' + esc(x.jenis) + '</div></td><td class="mono r">' + x.hk + '</td><td class="mono r"><b>' + x.hadir + '</b><div class="muted" style="font-size:11px">' + (x.hk ? Math.min(100, Math.round(x.hadir / x.hk * 100)) : 0) + '%</div></td><td class="mono r" style="color:var(--amber)">' + x.telat + ' (' + x.menit + ' mnt)</td><td class="mono r" style="color:var(--blue)">' + x.cuti + '</td><td class="mono r" style="color:' + (x.alpa ? 'var(--red)' : 'var(--muted)') + '">' + x.alpa + '</td><td class="mono r">' + dfmt(x.lembur) + ' jam</td><td class="r"><button class="linkbtn" data-log="' + x.id + '" style="color:var(--brand);font-weight:600">Log Harian</button></td></tr>').join('');
      return dHead('Laporan & Rekap Absensi', 'Rekap otomatis sebagai dasar hitung gaji dan lembur periode ' + esc(Util_label(r.periode)), '<input class="in" type="month" data-st="periode" value="' + esc(r.periode) + '" style="width:auto"><button class="btn sm" data-go="rpt">' + ic('download') + 'Pusat Unduh</button><button class="btn primary sm" id="l-xls">' + ic('sheet') + 'Ekspor Excel</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Hari Kerja Periode Ini', r.hariKerja + ' Hari', Object.keys(r.hkJenis || {}).map(k => esc(k) + ' ' + r.hkJenis[k].hk + ' hr').join(' · ') + ' · ' + r.libur + ' libur nasional') + dStat('Rata-rata Kehadiran', dfmt(r.rata) + '%', 'Seluruh karyawan aktif', '', 'g') + dStat('Total Keterlambatan', r.telatTotal, 'Rata-rata ' + r.telatRata + ' menit / kejadian', '', 'a') + dStat('Koreksi Disetujui', r.koreksi, 'Ditandai di rekap') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama karyawan atau NIK...') + '<select class="in" data-st="dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + d.id + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select></div>' +
        tblWrap([['Karyawan'], ['Jumlah Hari Kerja', 'r'], ['Hari Kehadiran', 'r'], ['Terlambat', 'r'], ['Cuti / Izin', 'r'], ['Alpa', 'r'], ['Lembur', 'r'], ['Aksi', 'r']], rows || emptyRow(8), pagerHtml(r.page, r.pageSize, r.total, 'karyawan'));
    });
    await lp.load();
    on(el, 'click', '#l-xls', b => busy(b, async () => saveFile(await api('rpt.file', { kode: 'abs_rekap', periode: st.periode, fmt: 'csv' }))));
    on(el, 'click', '[data-log]', async b => { const r = await api('rpt.log', { karyawan_id: b.dataset.log, periode: st.periode }); modal({ title: 'Log harian · ' + r.nama, sub: Util_label(st.periode), wide: true, body: tblWrap([['Tanggal'], ['Masuk'], ['Pulang'], ['Status'], ['Jarak', 'r']], r.items.map(x => '<tr><td>' + esc(fmtDate(x.tanggal)) + '</td><td class="mono">' + esc(x.jam_masuk || '--:--') + '</td><td class="mono">' + esc(x.jam_pulang || '--:--') + '</td><td>' + statusChip(x.status) + (x.menit ? ' <span class="muted" style="font-size:11px">' + x.menit + ' mnt</span>' : '') + '</td><td class="r mono">' + (x.jarak || 0) + ' m</td></tr>').join('') || emptyRow(5)), actions: [{ label: 'Tutup', onClick: () => true }] }); });
  }
};
const Util_label = p => BLN_FULL[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4);

/* ============================ PUSAT UNDUH LAPORAN ============================ */
VIEWS.rpt = {
  shell: 'd',
  async render(el) {
    const r = await apiRetry('rpt.list'); let per = r.periode;
    el.innerHTML = backLink('lap', 'Kembali ke Rekap Absensi') + dHead('Pusat Unduh Laporan HR', 'Rekap absensi, lembur, cuti, payroll, dan rekrutmen dari <span class="mono">Next One Database</span>', '<input class="in" type="month" id="r-per" value="' + esc(per) + '" style="width:auto">') +
      r.groups.map(g => '<div class="card" style="margin-bottom:14px"><h3 class="h-title">' + esc(g.judul) + '</h3>' + g.items.map(i => '<div class="lrow" data-k="' + i.kode + '" style="padding:12px 0"><div class="lmain"><b style="font-size:13.5px">' + esc(i.judul) + '</b><div class="lalasan">' + esc(i.desk) + '</div></div><div class="lact"><button class="btn sm" data-fmt="pdf">PDF</button><button class="btn sm" data-fmt="csv">' + ic('sheet', 'sm') + 'Excel</button></div></div>').join('') + '</div>').join('');
    $('#r-per').onchange = e => { per = e.target.value || per; };
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '[data-fmt]', b => busy(b, async () => { const f = await api('rpt.file', { kode: b.closest('[data-k]').dataset.k, periode: per, fmt: b.dataset.fmt }); saveFile(f); toast(f.baris != null ? f.baris + ' baris diunduh.' : 'PDF diunduh.', 'ok'); }));
  }
};

/* ============================ JADWAL & SHIFT ============================ */
VIEWS.jadwal = {
  shell: 'd',
  async render(el) {
    el.innerHTML = dHead('Jadwal & Shift Kerja', '') + loadingHtml(4);
    const draw = async () => {
      const [sh, cal] = await Promise.all([apiRetry('shift.list'), apiRetry('cal.list')]);
      el.innerHTML = dHead('Jadwal & Shift Kerja', 'Atur pola jam kerja, penugasan shift departemen, dan kalender hari libur nasional', '<button class="btn sm" id="j-imp">' + ic('upload') + 'Impor Libur CSV</button><button class="btn primary sm" id="j-new">' + ic('plus') + 'Tambah Shift</button>') +
        '<div class="grid4" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-bottom:18px">' + sh.items.map(s => '<div class="card"><div class="row between"><b>' + esc(s.nama) + '</b>' + (s.utama ? '<span class="chip mint">Bawaan</span>' : '<button class="linkbtn" data-del="' + s.id + '" style="color:var(--red);font-size:12px">Hapus</button>') + '</div><div class="muted" style="font-size:12px">' + esc(s.lokasi || '—') + ' · ' + s.karyawan + ' karyawan</div><div class="mono" style="font-size:16px;font-weight:700;margin:10px 0;color:var(--brand)">' + esc(s.jam_mulai) + ' – ' + esc(s.jam_selesai) + ' WIB</div><div class="muted" style="font-size:12px">Toleransi terlambat ' + s.toleransi + ' menit' + (s.depts.length ? ' · ' + esc(s.depts.join(', ')) : '') + '</div><button class="btn sm" data-edit="' + s.id + '" style="margin-top:10px">Ubah</button></div>').join('') + '</div>' +
        '<div class="card"><div class="row between"><h3 class="h-title">Kalender Libur Nasional & Cuti Bersama</h3><button class="btn sm" id="j-add">' + ic('plus', 'sm') + 'Tambah Libur</button></div>' + tblWrap([['Tanggal'], ['Keterangan Hari Libur'], ['Jenis'], ['', 'r']], cal.items.map(k => '<tr><td class="mono">' + esc(fmtDate(k.tanggal)) + '</td><td>' + esc(k.nama) + '</td><td><span class="chip ' + (k.jenis === 'cuti bersama' ? 'blue' : 'amber') + '">' + (k.jenis === 'cuti bersama' ? 'Cuti Bersama' : 'Libur Nasional') + '</span></td><td class="r"><button class="linkbtn" data-cd="' + k.tanggal + '" style="color:var(--red)">Hapus</button></td></tr>').join('') || emptyRow(4, 'Belum ada hari libur.')) + '</div>';
      const shiftModal = s => {
        s = s || { nama: '', jam_mulai: '08:00', jam_selesai: '17:00', toleransi: 15, lokasi: '', dept_ids: [] };
        modal({ title: s.id ? 'Ubah shift' : 'Tambah shift', body: fldHtml('s-n', 'Nama shift', inp('s-n', s.nama, 'text', 'maxlength="40"')) + '<div class="fgrid">' + fldHtml('s-a', 'Jam mulai', inp('s-a', s.jam_mulai, 'time')) + fldHtml('s-b', 'Jam selesai', inp('s-b', s.jam_selesai, 'time')) + fldHtml('s-t', 'Toleransi (menit)', inp('s-t', s.toleransi, 'number', 'min="0" max="120"')) + '</div>' + fldHtml('s-l', 'Lokasi / keterangan', inp('s-l', s.lokasi, 'text', 'maxlength="60"')) + '<div class="field"><label class="f">Departemen yang memakai shift ini</label><div class="col" style="gap:6px">' + sh.depts.map(d => '<label class="check"><input type="checkbox" data-d="' + d.id + '"' + (s.dept_ids.indexOf(d.id) >= 0 ? ' checked' : '') + '> ' + esc(d.nama) + '</label>').join('') + '</div></div>',
          actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async m => { try { await api('shift.save', { id: s.id, nama: val('s-n', m.el), jam_mulai: val('s-a', m.el), jam_selesai: val('s-b', m.el), toleransi: val('s-t', m.el), lokasi: val('s-l', m.el), dept_ids: $$('[data-d]', m.el).filter(c => c.checked).map(c => c.dataset.d) }); toast('Shift tersimpan.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
      };
      $('#j-new').onclick = () => shiftModal();
      on(el, 'click', '[data-edit]', b => shiftModal(sh.items.find(x => x.id === b.dataset.edit)));
      on(el, 'click', '[data-del]', async b => { if (await confirmDlg('Hapus shift?', 'Shift yang dihapus tidak dapat dikembalikan.', 'Hapus', true)) busy(b, async () => { await api('shift.delete', { id: b.dataset.del }); draw(); }); });
      on(el, 'click', '[data-cd]', b => busy(b, async () => { await api('cal.delete', { tanggal: b.dataset.cd }); draw(); }));
      $('#j-add').onclick = () => modal({ title: 'Tambah hari libur', body: '<div class="fgrid">' + fldHtml('h-d', 'Tanggal', inp('h-d', todayStr(), 'date')) + fldHtml('h-j', 'Jenis', sel('h-j', [['libur nasional', 'Libur Nasional'], ['cuti bersama', 'Cuti Bersama']], '')) + '</div>' + fldHtml('h-n', 'Keterangan', inp('h-n', '', 'text', 'maxlength="80"')), actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async m => { try { await api('cal.save', { tanggal: val('h-d', m.el), nama: val('h-n', m.el), jenis: val('h-j', m.el) }); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
      $('#j-imp').onclick = async b => { const f = await pickFile('.csv,text/csv'); if (!f) return; const text = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsText(f); }); try { const r = await api('cal.import', { csv: text }); toast(r.diimpor + ' hari libur diimpor' + (r.dilewati ? ', ' + r.dilewati + ' dilewati' : '') + '.', 'ok'); draw(); } catch (e) { toast(e.message, 'err'); } };
    };
    await draw();
  }
};

/* ============================ PENGUMUMAN & DOKUMEN UMUM ============================ */
VIEWS.pengum = {
  shell: 'd',
  async render(el) {
    el.innerHTML = dHead('Pengumuman & Dokumen Umum', '') + loadingHtml(4);
    const draw = async () => {
      const [a, d] = await Promise.all([apiRetry('ann.admin'), apiRetry('pub.list')]);
      el.innerHTML = dHead('Pengumuman & Dokumen Umum', 'Siarkan informasi internal ke seluruh karyawan atau departemen tertentu', '<button class="btn primary sm" id="p-new">' + ic('megaphone') + 'Buat Pengumuman</button>') +
        '<div class="twocol"><div class="col" style="gap:12px">' + (a.items.map(x => '<div class="card" data-ann="' + x.id + '" style="cursor:pointer"><div class="row between" style="gap:10px"><b>' + esc(x.judul) + '</b><span class="row" style="gap:6px">' + (x.lampiran ? '<span class="chip">' + ic('file', 'sm') + 'Memo</span>' : '') + '<span class="chip mint">Dibaca ' + x.dibaca + '/' + x.total + '</span></span></div><div class="muted" style="font-size:11.5px;margin:2px 0 8px">' + esc(fmtDate(x.tgl)) + ' · Target: ' + esc(x.target) + '</div><div class="clamp" style="font-size:13px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap">' + esc(x.isi) + '</div></div>').join('') || '<div class="card empty">Belum ada pengumuman.</div>') + '</div>' +
        '<div class="card"><div class="row between"><div><h3 class="h-title">Dokumen Umum</h3></div><button class="btn sm" id="p-up">' + ic('upload', 'sm') + 'Unggah</button></div><div style="margin-top:8px">' + (d.items.map(x => '<div class="docrow" style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--sand);border-radius:12px;margin-bottom:8px"><div style="flex:1;min-width:0"><b style="font-size:13px;overflow-wrap:anywhere">' + esc(x.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.jenis) + ' · ' + kb(x.ukuran) + '</div></div><button class="iconbtn" data-dl="' + x.id + '" aria-label="Unduh">' + ic('download') + '</button></div>').join('') || '<div class="empty">Belum ada dokumen.</div>') + '</div></div></div>';
      $('#p-new').onclick = () => { let lamp = null; const mm0 = modal({ title: 'Buat pengumuman', body: fldHtml('a-j', 'Judul', inp('a-j', '', 'text', 'maxlength="120"')) + fldHtml('a-i', 'Isi pengumuman', '<textarea class="in" id="a-i" maxlength="2000" rows="5"></textarea>') + '<div class="field"><label class="f">Lampiran memorandum (PDF/JPG/PNG, maks. 5 MB)</label><div class="row" style="gap:8px"><button class="btn sm" type="button" id="a-pick">' + ic('upload', 'sm') + 'Pilih Berkas</button><span class="muted" id="a-fn" style="font-size:12.5px">Belum ada berkas</span><button class="link" type="button" id="a-rm" style="display:none">Hapus</button></div></div><div class="field"><label class="f">Target (kosongkan untuk semua karyawan)</label><div class="col" style="gap:6px">' + a.depts.map(x => '<label class="check"><input type="checkbox" data-d="' + x.id + '"> ' + esc(x.nama) + '</label>').join('') + '</div></div>', actions: [{ label: 'Batal', onClick: () => true }, { label: 'Terbitkan', cls: 'primary', onClick: async m => { try { await api('ann.save', { judul: val('a-j', m.el), isi: val('a-i', m.el), target: $$('[data-d]', m.el).filter(c => c.checked).map(c => c.dataset.d), file: lamp }); toast('Pengumuman diterbitkan.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
        $('#a-pick', mm0.el).onclick = async () => { try { const f = await pickFile('.pdf,image/jpeg,image/png'); if (!f) return; lamp = await readFile(f, 5); $('#a-fn', mm0.el).textContent = f.name; $('#a-rm', mm0.el).style.display = ''; } catch (e) { toast(e.message, 'err'); } };
        $('#a-rm', mm0.el).onclick = e => { lamp = null; $('#a-fn', mm0.el).textContent = 'Belum ada berkas'; e.currentTarget.style.display = 'none'; };
      };
      $('#p-up').onclick = async () => { const f = await pickFile('.pdf,image/*'); if (!f) return; try { const file = await readFile(f, 5); await api('pub.upload', { nama: f.name, jenis: 'Dokumen', file }); toast('Dokumen diunggah.', 'ok'); draw(); } catch (e) { toast(e.message, 'err'); } };
      on(el, 'click', '[data-ann]', c => { const it = a.items.find(x => x.id === c.dataset.ann); if (it) annDetail(it, fmtDate(it.tgl) + ' · Target: ' + it.target + ' · Dibaca ' + it.dibaca + '/' + it.total); });
      on(el, 'click', '[data-dl]', b => busy(b, async () => { const f = await api('pub.download', { id: b.dataset.dl }); download(f.name, f.mime, f.data); }));
    };
    await draw();
  }
};

/* ============================ VISIBILITAS MENU ============================ */
VIEWS.menu = {
  shell: 'd',
  async render(el) {
    const m = await apiRetry('menu.get'), PR = m.peran; let tab = 'Semua', items = m.items.map(x => Object.assign({}, x, { akses: x.akses.slice() }));
    const same = (a, b) => a.length === b.length && a.every(r => b.indexOf(r) >= 0);
    const orig = {}; m.items.forEach(x => { orig[x.kode] = x.akses.slice(); });
    const dirty = () => items.filter(x => !same(x.akses, orig[x.kode])).length;
    const TABS = [['Semua', 'Semua Modul', x => true]].concat(PR.map(r => [r, r, x => x.akses.indexOf(r) >= 0]));
    const draw = () => {
      const shown = items.filter(TABS.find(t => t[0] === tab)[2]);
      const lock = (x, r) => r === 'Super Admin' || (x.wajib && r === 'HR Admin');
      el.innerHTML = dHead('Pengaturan Visibilitas Menu & Modul', 'Atur peran yang dapat mengakses setiap menu dan tampilkan atau sembunyikan modul · Tersimpan ke <span class="mono">Next One Database</span>', '<button class="btn sm" id="m-reset">Kembalikan Bawaan</button><button class="btn primary sm" id="m-save">' + ic('check') + 'Simpan Pengaturan Menu</button>') +
        '<div class="toolbar">' + filterChips(TABS.map(t => [t[0], t[1], items.filter(t[2]).length]), tab) + '<span class="muted" style="margin-left:auto;font-size:12px">' + items.filter(x => x.tampil).length + ' modul aktif · ' + items.filter(x => !x.tampil).length + ' disembunyikan' + (dirty() ? ' · <b style="color:var(--amber,#B45309)">' + dirty() + ' perubahan akses belum disimpan</b>' : '') + '</span></div>' +
        tblWrap([['Menu & Modul']].concat(PR.map(r => [r, 'mx-c'])).concat([['Tampilkan', 'r']]), shown.map(x => '<tr data-k="' + x.kode + '"><td><b>' + esc(x.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.desk) + '</div></td>' +
          PR.map(r => { const on_ = x.akses.indexOf(r) >= 0, ch = on_ !== (orig[x.kode].indexOf(r) >= 0); return '<td class="mx-c"' + (ch ? ' style="background:#FEF3C7"' : '') + '><input type="checkbox" class="mx-ck" data-r="' + esc(r) + '"' + (on_ ? ' checked' : '') + (lock(x, r) ? ' disabled' : '') + ' aria-label="' + esc(r) + ' dapat mengakses ' + esc(x.nama) + '"></td>'; }).join('') +
          '<td class="r">' + (x.wajib ? '<span class="chip">' + ic('lock', 'sm') + 'Wajib</span>' : '<button class="switch ' + (x.tampil ? 'on' : '') + '" role="switch" aria-checked="' + x.tampil + '" aria-label="Tampilkan ' + esc(x.nama) + '"><i></i></button>') + '</td></tr>').join('')) +
        '<div class="muted" style="font-size:12px;margin-top:10px">Super Admin selalu memiliki akses penuh agar tidak terkunci. Pembatasan berlaku juga di server, bukan hanya menyembunyikan menu. Mencentang peran di luar bawaan hanya efektif bila peran tersebut memiliki layar untuk modul itu.</div>';
    };
    draw();
    on(el, 'click', '[data-f]', b => { tab = b.dataset.f; draw(); });
    on(el, 'click', '.switch', b => { const it = items.find(x => x.kode === b.closest('tr').dataset.k); it.tampil = !it.tampil; draw(); });
    el.addEventListener('change', e => {
      const r = e.target.dataset && e.target.dataset.r; if (!r) return;
      const it = items.find(x => x.kode === e.target.closest('tr').dataset.k);
      it.akses = e.target.checked ? it.akses.concat(r) : it.akses.filter(y => y !== r); draw();
    });
    on(el, 'click', '#m-reset', async () => { if (!await confirmDlg('Kembalikan bawaan', 'Akses peran semua modul dikembalikan ke pengaturan awal (belum disimpan sampai Anda menekan Simpan).', 'Kembalikan')) return; items.forEach(x => { x.akses = x.bawaan.slice(); }); draw(); });
    on(el, 'click', '#m-save', b => busy(b, async () => {
      const r = await api('menu.save', { hidden: items.filter(x => !x.tampil).map(x => x.kode), akses: Object.fromEntries(items.map(x => [x.kode, x.akses])) });
      S.boot.menuHidden = r.hidden; S.boot.modul = r.modul; items.forEach(x => { orig[x.kode] = r.akses[x.kode].slice(); x.akses = r.akses[x.kode].slice(); });
      const nav = $('#nav'); if (nav) nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); draw(); toast('Pengaturan menu & akses peran disimpan.', 'ok');
    }));
  }
};

/* ============================ TTD DIGITAL ============================ */
const TTD_W = 400, TTD_H = 150, TTD_MAX = 45000;
function ttdEncode(cv) {
  let url = cv.toDataURL('image/png'), c = cv, k = 1;
  while (url.length > TTD_MAX && k > 0.35) { k -= 0.15; const t = document.createElement('canvas'); t.width = Math.round(cv.width * k); t.height = Math.round(cv.height * k); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height); url = t.toDataURL('image/png'); }
  return url;
}
function ttdFromFile(f) {
  return new Promise((res, rej) => {
    const im = new Image(), u = URL.createObjectURL(f);
    im.onload = () => {
      const cv = document.createElement('canvas'), r = Math.min(TTD_W / im.width, TTD_H / im.height, 1); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r);
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { if (a[i] + a[i + 1] + a[i + 2] > 690) a[i + 3] = 0; }   // putih menjadi transparan
      g.putImageData(d, 0, 0); URL.revokeObjectURL(u); res(ttdEncode(cv));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Berkas bukan gambar yang valid.')); };
    im.src = u;
  });
}
function ttdPad(root, initial) {
  const cv = $('#ttd-cv', root), g = cv.getContext('2d'); let drawing = false, dirty = false, last = null, img = initial || '';
  cv.width = TTD_W; cv.height = TTD_H; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1E2140';
  const paint = () => { g.clearRect(0, 0, cv.width, cv.height); if (img) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0, cv.width, cv.height); im.src = img; } };
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true; last = pos(e); g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(last.x + 0.1, last.y + 0.1); g.stroke(); dirty = true; });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke(); last = p; });
  const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  paint();
  return {
    clear() { img = ''; dirty = false; g.clearRect(0, 0, cv.width, cv.height); },
    async upload() { const f = await pickFile('image/png,image/jpeg'); if (!f) return; img = await ttdFromFile(f); dirty = false; paint(); },
    value() { if (dirty) { img = ''; return ttdEncode(cv); } return img; }
  };
}
VIEWS.ttd = {
  shell: 'd',
  async render(el) {
    let d = await apiRetry('ttd.get');
    const form = it => {
      it = it || {}; let pad = null;
      const m = modal({ title: it.id ? 'Ubah Penanda Tangan' : 'Tambah Penanda Tangan', sub: 'Gambar tanda tangan pada kotak, atau unggah foto tanda tangan di kertas putih (latar putih dibuat transparan).', wide: true,
        body: fldHtml('t-n', 'Nama lengkap *', inp('t-n', it.nama || '', 'text', 'maxlength="60"')) + fldHtml('t-j', 'Jabatan', inp('t-j', it.jabatan || '', 'text', 'maxlength="60" placeholder="mis. HR Manager"')) +
          '<label class="f">Tanda tangan *</label><div style="border:1.5px dashed var(--line);border-radius:12px;background:#fff;touch-action:none"><canvas id="ttd-cv" style="width:100%;height:auto;aspect-ratio:' + TTD_W + '/' + TTD_H + ';display:block;cursor:crosshair"></canvas></div>' +
          '<div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" type="button" id="t-clr">Hapus Gambar</button><button class="btn sm" type="button" id="t-up">' + ic('upload', 'sm') + 'Unggah Gambar</button></div>' +
          (it.id ? '<label class="check" style="margin-top:12px"><input type="checkbox" id="t-a"' + (it.aktif ? ' checked' : '') + '> Aktif (dapat dipilih untuk dokumen)</label>' : ''),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async mm => {
          try {
            const g = pad.value(); if (!g) { toast('Gambar atau unggah tanda tangan dulu.', 'err'); return false; }
            await api('ttd.save', { id: it.id, nama: val('t-n', mm.el), jabatan: val('t-j', mm.el), gambar: g, aktif: it.id ? $('#t-a', mm.el).checked : true });
            toast('Tanda tangan tersimpan.', 'ok'); d = await api('ttd.get'); draw(); return true;
          } catch (e) { toast(e.message, 'err'); return false; } } }] });
      pad = ttdPad(m.el, it.gambar);
      $('#t-clr', m.el).onclick = () => pad.clear(); $('#t-up', m.el).onclick = async () => { try { await pad.upload(); } catch (e) { toast(e.message, 'err'); } };
    };
    const draw = () => {
      const act = d.items.filter(x => x.aktif);
      el.innerHTML = dHead('Pengaturan TTD Digital', 'Kelola tanda tangan penanda tangan perusahaan dan pilih dokumen yang memakainya', '<button class="btn primary sm" id="t-new">' + ic('plus') + 'Tambah Penanda Tangan</button>') +
        '<div class="twocol"><div class="card"><h3 class="h-title">Penanda Tangan</h3>' +
        (d.items.length ? d.items.map(x => '<div class="lrow" data-id="' + x.id + '" style="align-items:center"><div style="width:150px;height:60px;border:1px solid var(--line);border-radius:10px;background:#fff;display:flex;align-items:center;justify-content:center;flex:none"><img src="' + esc(x.gambar) + '" alt="Tanda tangan ' + esc(x.nama) + '" style="max-width:140px;max-height:52px"></div><div class="lmain"><b>' + esc(x.nama) + '</b> ' + (x.aktif ? '<span class="chip mint">Aktif</span>' : '<span class="chip">Nonaktif</span>') + '<div class="muted" style="font-size:12px">' + esc(x.jabatan || '—') + '</div></div><div class="row" style="gap:6px"><button class="btn sm" data-edit="' + x.id + '">Ubah</button><button class="btn sm danger" data-del="' + x.id + '">Hapus</button></div></div>').join('') : '<div class="empty">Belum ada penanda tangan. Tekan “Tambah Penanda Tangan”.</div>') + '</div>' +
        '<div class="card"><h3 class="h-title">Pemakaian pada Dokumen</h3>' +
        d.dok.map(k => '<div class="field" style="margin-top:12px"><label class="f" for="u-' + k.kode + '">' + esc(k.nama) + '</label><select class="in" id="u-' + k.kode + '" data-dok="' + k.kode + '"><option value="">Tanpa tanda tangan digital</option>' + act.map(x => '<option value="' + x.id + '"' + (k.penanda === x.id ? ' selected' : '') + '>' + esc(x.nama) + (x.jabatan ? ' · ' + esc(x.jabatan) : '') + '</option>').join('') + '</select></div>').join('') +
        '<div class="muted" style="font-size:12px;margin-top:14px">Tanda tangan digital berupa gambar yang disisipkan ke PDF. Perubahan dicatat di Log Audit. Untuk kekuatan hukum tanda tangan tersertifikasi, gunakan penyedia tanda tangan elektronik tersertifikasi.</div></div></div>';
    };
    draw();
    on(el, 'click', '#t-new', () => form());
    on(el, 'click', '[data-edit]', b => form(d.items.find(x => x.id === b.dataset.edit)));
    on(el, 'click', '[data-del]', async b => { const x = d.items.find(i => i.id === b.dataset.del); if (!await confirmDlg('Hapus penanda tangan', 'Hapus tanda tangan ' + esc(x.nama) + '? Dokumen berikutnya tidak akan memakainya.', 'Hapus', true)) return; try { await api('ttd.delete', { id: x.id }); d = await api('ttd.get'); draw(); toast('Dihapus.', 'ok'); } catch (e) { toast(e.message, 'err'); } });
    el.addEventListener('change', async e => { const k = e.target.dataset && e.target.dataset.dok; if (!k) return; try { await api('ttd.pakai', { dok: k, id: e.target.value }); d = await api('ttd.get'); toast('Pemakaian tanda tangan disimpan.', 'ok'); } catch (er) { toast(er.message, 'err'); draw(); } });
  }
};

/* ============================ LOKASI KERJA (PENEMPATAN / PoH) ============================ */
VIEWS.lok = {
  shell: 'd',
  async render(el) {
    let d = await apiRetry('lok.list');
    const fmtR = n => Number(n).toLocaleString('id-ID') + ' m';
    const form = it => {
      it = it || {}; let map, mk, ci;
      const m = modal({ title: it.id ? 'Ubah Lokasi Kerja' : 'Tambah Lokasi Kerja', wide: true,
        body: '<div class="grid2">' + fldHtml('l-n', 'Nama lokasi *', inp('l-n', it.nama || '', 'text', 'maxlength="80" placeholder="mis. Cabang Surabaya"')) + fldHtml('l-k', 'Kode', inp('l-k', it.kode || '', 'text', 'maxlength="20" placeholder="SBY"')) + '</div>' +
          fldHtml('l-a', 'Alamat', inp('l-a', it.alamat || '', 'text', 'maxlength="200"')) +
          '<div class="grid2">' + fldHtml('l-c', 'Koordinat (lat, lng) *', inp('l-c', it.lat != null ? it.lat + ', ' + it.lng : '', 'text', 'placeholder="-6.2297, 106.8295"')) + fldHtml('l-r', 'Radius absen (meter) *', inp('l-r', it.radius || 100, 'number', 'min="10" max="5000"')) + '</div>' +
          '<div class="mapbox" id="l-map"><div class="empty">Memuat peta…</div></div><div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" type="button" id="l-here">' + ic('pin', 'sm') + 'Gunakan lokasi saya</button></div>' +
          (it.id ? '<label class="check" style="margin-top:12px"><input type="checkbox" id="l-on"' + (it.aktif ? ' checked' : '') + '> Aktif</label>' : ''),
        actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async mm => {
          try {
            const q = coord(); if (!q) { toast('Koordinat tidak valid. Format: -6.2297, 106.8295', 'err'); return false; }
            await api('lok.save', { id: it.id, nama: val('l-n', mm.el), kode: val('l-k', mm.el), alamat: val('l-a', mm.el), lat: q[0], lng: q[1], radius: val('l-r', mm.el), aktif: it.id ? $('#l-on', mm.el).checked : true });
            toast('Lokasi tersimpan.', 'ok'); cleanup(); d = await api('lok.list'); draw(); return true;
          } catch (e) { toast(e.message, 'err'); return false; } } }] });
      const cleanup = () => { try { map && map.remove(); } catch (e) { /* abaikan */ } map = null; };
      const coord = () => { const mt = String(val('l-c', m.el)).replace(/,/g, ' ').trim().split(/\s+/).map(Number); return mt.length === 2 && isFinite(mt[0]) && isFinite(mt[1]) && Math.abs(mt[0]) <= 90 && Math.abs(mt[1]) <= 180 ? mt : null; };
      const rad = () => Math.max(10, Number(val('l-r', m.el)) || 100);
      const setPt = (la, ln) => { $('#l-c', m.el).value = la.toFixed(6) + ', ' + ln.toFixed(6); if (map) { mk.setLatLng([la, ln]); ci.setLatLng([la, ln]); map.setView([la, ln], Math.max(map.getZoom(), 16)); } };
      loadLeaflet().then(Lf => {
        const box = $('#l-map', m.el); if (!box) return; box.innerHTML = '';
        const p0 = coord() || [d.utama.lat, d.utama.lng];
        map = Lf.map(box, { zoomControl: true }).setView(p0, 16);
        Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
        mk = Lf.marker(p0, { draggable: true }).addTo(map); ci = Lf.circle(p0, { radius: rad(), color: '#312E81', fillOpacity: .12, weight: 2 }).addTo(map);
        mk.on('drag', e => ci.setLatLng(e.target.getLatLng())); mk.on('dragend', e => { const q = e.target.getLatLng(); $('#l-c', m.el).value = q.lat.toFixed(6) + ', ' + q.lng.toFixed(6); });
        map.on('click', e => setPt(e.latlng.lat, e.latlng.lng));
        setTimeout(() => map && map.invalidateSize(), 250);
      }).catch(() => { const b = $('#l-map', m.el); if (b) b.innerHTML = '<div class="empty">Peta tidak dapat dimuat. Isi koordinat secara manual.</div>'; });
      m.el.addEventListener('input', e => { if (!map) return; if (e.target.id === 'l-c') { const q = coord(); if (q) { mk.setLatLng(q); ci.setLatLng(q); map.setView(q); } } if (e.target.id === 'l-r') ci.setRadius(rad()); });
      $('#l-here', m.el).onclick = e => busy(e.currentTarget, () => new Promise(res => {
        if (!navigator.geolocation) { toast('Perangkat tidak mendukung GPS.', 'err'); return res(); }
        navigator.geolocation.getCurrentPosition(pos => { setPt(pos.coords.latitude, pos.coords.longitude); res(); }, () => { toast('Lokasi tidak dapat diakses. Izinkan akses lokasi di browser.', 'err'); res(); }, { enableHighAccuracy: true, timeout: 10000 });
      }));
      const sc = m.el.closest('.scrim') || m.el; new MutationObserver(() => { if (!document.body.contains(sc)) cleanup(); }).observe(document.body, { childList: true });
    };
    const draw = () => {
      el.innerHTML = dHead('Lokasi Kerja', 'Titik absen dan radius tiap kantor atau site. Tetapkan lewat Penempatan (PoH) pada data karyawan.', '<button class="btn primary sm" id="l-new">' + ic('plus') + 'Tambah Lokasi</button>') +
        '<div class="tbl-wrap"><table class="t"><thead><tr><th>Lokasi</th><th>Koordinat</th><th>Radius</th><th>Karyawan</th><th></th></tr></thead><tbody>' +
        '<tr><td><b>' + esc(d.utama.nama) + '</b> <span class="chip">Bawaan</span></td><td class="mono">' + d.utama.lat + ', ' + d.utama.lng + '</td><td>' + fmtR(d.utama.radius) + '</td><td>' + d.utama.karyawan + '</td><td><button class="btn sm" data-go="set">Atur di Pengaturan</button></td></tr>' +
        d.items.map(x => '<tr><td><b>' + esc(x.nama) + '</b>' + (x.kode ? ' <span class="muted">(' + esc(x.kode) + ')</span>' : '') + (x.aktif ? '' : ' <span class="chip">Nonaktif</span>') + (x.alamat ? '<div class="muted" style="font-size:12px">' + esc(x.alamat) + '</div>' : '') + '</td><td class="mono">' + x.lat + ', ' + x.lng + '</td><td>' + fmtR(x.radius) + '</td><td>' + x.karyawan + '</td><td style="white-space:nowrap"><button class="btn sm" data-edit="' + x.id + '">Ubah</button> <button class="btn sm" data-del="' + x.id + '">Hapus</button></td></tr>').join('') +
        '</tbody></table></div>';
    };
    draw();
    on(el, 'click', '#l-new', () => form());
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '[data-edit]', b => form(d.items.find(x => x.id === b.dataset.edit)));
    on(el, 'click', '[data-del]', async b => {
      const x = d.items.find(i => i.id === b.dataset.del);
      if (!await confirmDlg('Hapus lokasi', 'Hapus lokasi ' + esc(x.nama) + '?', 'Hapus')) return;
      try { await api('lok.delete', { id: x.id }); toast('Lokasi dihapus.', 'ok'); d = await api('lok.list'); draw(); } catch (e) { toast(e.message, 'err'); }
    });
  }
};

/* ============================ TAUTAN GOOGLE SHEET SUMBER ============================ */
/* Daftar kolom tambahan: tiap kolom sumber satu baris, bisa di-drag untuk mengurutkan, tanda × kecil untuk membuang. */
function xList(items) {
  return '<div class="xlist" style="border:1px solid var(--line,#e6e0d6);border-radius:12px;overflow:hidden;margin-top:8px">' + items.map(x => '<div class="xr" draggable="true" data-xk="' + esc(x.k) + '" style="display:flex;align-items:center;gap:10px;padding:7px 12px;border-bottom:1px solid var(--line,#eee);cursor:grab"><span title="Geser untuk mengurutkan" style="color:var(--mute,#999);letter-spacing:-2px;user-select:none">⋮⋮</span><b style="font-size:13px;min-width:150px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.t) + '</b><span class="muted" style="flex:1;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.ex || '—') + '</span><button class="iconbtn" data-xdel="' + esc(x.k) + '" type="button" title="Buang kolom ini" aria-label="Buang kolom ' + esc(x.t) + '" style="width:20px;height:20px;min-width:0;padding:0;font-size:15px;line-height:1">×</button></div>').join('') + '</div>';
}
function xRemoved(items) { return '<div class="muted" style="font-size:12px;margin-top:8px">' + (items.length ? 'Dibuang (klik untuk memulihkan): ' + items.map(x => '<button class="chip" data-xadd="' + esc(x.k) + '" type="button" style="cursor:pointer">+ ' + esc(x.t) + '</button>').join(' ') + ' · ' : '') + 'Tekan <b>Ctrl+Z</b> untuk membatalkan.</div>'; }
function xDnd(el, onMove) {
  let src = null;
  el.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('.xr'); if (!r) return; src = r.dataset.xk; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', src); } catch (_) {} } });
  el.addEventListener('dragover', e => { if (src !== null && e.target.closest && e.target.closest('.xr')) e.preventDefault(); });
  el.addEventListener('drop', e => { const r = e.target.closest && e.target.closest('.xr'); if (!r || src === null) return; e.preventDefault(); const from = src, to = r.dataset.xk; src = null; if (from !== to) onMove(from, to); });
  el.addEventListener('dragend', () => { src = null; });
}
function xKey(el, undo) {
  const fn = e => {
    if (!document.body.contains(el)) { document.removeEventListener('keydown', fn); return; }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'z') {
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'checkbox') return;
      if (undo()) { e.preventDefault(); toast('Dibatalkan (Ctrl+Z).', 'ok'); }
    }
  };
  document.addEventListener('keydown', fn);
}
function xMove(arr, from, to) { const a = arr.slice(), i = a.indexOf(from), j = a.indexOf(to); if (i < 0 || j < 0) return a; a.splice(i, 1); a.splice(a.indexOf(to) + (i < j ? 1 : 0), 0, from); return a; }
VIEWS.src = {
  shell: 'd',
  async render(el) {
    let st = await apiRetry('src.get'), def = st.def, cfg = st.cfg, edit = !cfg, f = null, map = {}, opt = { update: true, deactivate: false, auto: true, push: true, hitung: true, hapus: true }, prev = null, draft = '', xs = [], xrem = [], hist = [], newc = [], pick = null, saveDef = false, drag = null, lay = {}, fl = null, hid = [], lbl = {};
    const snap = () => { hist.push([xs.slice(), xrem.slice(), Object.assign({}, map), newc.slice(), JSON.parse(JSON.stringify(lay)), JSON.parse(JSON.stringify(fl || {})), hid.slice(), Object.assign({}, lbl)]); if (hist.length > 50) hist.shift(); };
    const xcols = () => heads().filter(h => !Object.keys(map).some(k => map[k] === h));
    const ZG = ['Data Pribadi', 'Alamat', 'Kontak Darurat', 'Pendidikan'];
    const ZK = [['Kontak Darurat', /darurat/], ['Pendidikan', /pendidikan|sekolah|universitas|jurusan|prodi|gelar|lulus|ijazah/], ['Alamat', /^(jl|jalan|alamat|kel|desa|rt|rw|kecamatan|kabupaten|kota|provinsi|kode pos|domisili)/], ['Data Pribadi', /lahir|usia|umur|pernikahan|nikah|agama|golongan darah|gol darah|kewarganegaraan/], ['Penggajian', /npwp|ptkp|bpjs/]];
    const usedH = () => Object.keys(map).map(k => map[k]);
    const placedZ = () => [].concat(...Object.keys(lay).map(g => lay[g]));
    const autoLay = () => { const pl = placedZ(); heads().filter(h => usedH().indexOf(h) < 0 && pl.indexOf(h) < 0).forEach(h => { const k = ZK.find(z => z[1].test(normH(h))); if (k) (lay[k[0]] = lay[k[0]] || []).push(h); }); };
    const cleanLay = () => { const ok = heads().concat(newc), seen = {}; Object.keys(lay).forEach(g => { lay[g] = lay[g].filter(h => ok.indexOf(h) >= 0 && usedH().indexOf(h) < 0 && xrem.indexOf(h) < 0 && !seen[h] && (seen[h] = 1)); }); };
    const syncX = () => { const a = xcols(); xs = xs.filter(h => a.indexOf(h) >= 0); xrem = xrem.filter(h => a.indexOf(h) >= 0); a.forEach(h => { if (xs.indexOf(h) < 0 && xrem.indexOf(h) < 0) xs.push(h); }); cleanLay(); reconcile(); };
    const exOf = h => { if (!f || !f.grid[1]) return ''; const i = f.grid[0].map(x => String(x).trim()).indexOf(h); return i >= 0 ? String(f.grid[1][i] == null ? '' : f.grid[1][i]) : ''; };
    const FG = ['Identitas', 'Kontak', 'Kepegawaian', 'Penggajian'];
    const ALLG = FG.concat(ZG);
    const flDefault = () => { const o = {}; ALLG.forEach(g => { o[g] = []; }); SRC_TARGET.forEach(t => { (o[t[4]] = o[t[4]] || []).push(t[0]); }); return o; };
    const flFrom = src => { if (!src) return flDefault(); const n = {}, seen = {}; ALLG.forEach(g => { n[g] = (src[g] || []).filter(f => (f.indexOf('x:') === 0 || SRC_TARGET.some(t => t[0] === f)) && !seen[f] && (seen[f] = 1)); }); SRC_TARGET.forEach(t => { if (!seen[t[0]]) { const g = ALLG.indexOf(t[4]) >= 0 ? t[4] : 'Identitas'; n[g].push(t[0]); } }); return n; };
    const flGet = () => (fl = fl || flFrom(null));
    const reconcile = () => { const o = flGet(); ALLG.forEach(g => { o[g] = (o[g] || []).filter(k => k.indexOf('x:') !== 0 || (lay[g] || []).indexOf(k.slice(2)) >= 0); (lay[g] || []).forEach(h => { if (o[g].indexOf('x:' + h) < 0) o[g].push('x:' + h); }); }); };
    const flPut = (tok, g, before) => { const o = flGet(); ALLG.forEach(x => { o[x] = (o[x] || []).filter(y => y !== tok); }); const a = o[g] = o[g] || [], i = before ? a.indexOf(before) : -1; if (i >= 0) a.splice(i, 0, tok); else a.push(tok); };
    const rowMove = (tok, g, before) => { snap(); if (tok.indexOf('x:') === 0) { const h = tok.slice(2); unz(h); (lay[g] = lay[g] || []).push(h); } flPut(tok, g, before); draw(); };
    const chipH = (h, from) => { const isNew = heads().indexOf(h) < 0, ex = exOf(h), z = from && from.indexOf('z:') === 0; return '<span class="mp-chip' + (pick && pick.h === h ? ' sel' : '') + (isNew ? ' neu' : '') + '" draggable="true" data-ch="' + esc(h) + '" data-from="' + esc(from || '') + '"><span class="mp-grip">⋮⋮</span><span><b>' + esc(h) + '</b>' + (isNew ? ' <i class="mp-tag">kolom baru</i>' : '') + (ex ? '<small>contoh: ' + esc(ex.slice(0, 28)) + '</small>' : '') + '</span>' + (z ? '<button type="button" class="mp-x" data-unz="' + esc(h) + '" title="Kembalikan ke kotak kuning">×</button>' : from ? '<button type="button" class="mp-x" data-unmap="' + from + '" title="Lepas dari kolom ini">×</button>' : '<button type="button" class="mp-x" data-xdel="' + esc(h) + '" title="Jangan ikut diimpor">×</button>') + '</span>'; };
    const LAB = { atasan: 'Atasan langsung', ktp: 'NIK KTP', tgl_lahir: 'Tanggal lahir', status_nikah: 'Status pernikahan (PTKP)', no_bpjs_kes: 'BPJS Kesehatan', no_bpjs_tk: 'BPJS Ketenagakerjaan', npwp: 'NPWP', bank: 'Bank', nik: 'NIK', hp: 'No. HP', jk: 'Jenis kelamin', tgl_masuk: 'Tanggal masuk', no_rekening: 'No. rekening', jenis_pekerja: 'Jenis pekerja', status_kerja: 'Status kerja', gaji_pokok: 'Gaji pokok' };
    const xhtml = () => {
      syncX(); const hs = heads(), pz = placedZ(), tray = hs.filter(h => usedH().indexOf(h) < 0 && xrem.indexOf(h) < 0 && pz.indexOf(h) < 0);
      const fo = flGet(), groups = ALLG.map(g => ({ n: g, tk: (fo[g] || []).filter(k => hid.indexOf(k) < 0) }));
      const wajibKosong = SRC_TARGET.filter(t => t[3] && !map[t[0]]).length;
      const foot = g => '<div class="mp-zone"><div class="mp-chips">' + (g.tk.length ? '' : '<span class="mp-empty">Seret kolom Sheet ke sini, atau klik + di kanan atas untuk menambah isian baru</span>') + '</div></div>';
      const rowH = (tok, gn) => { if (tok.indexOf('x:') === 0) { const h = tok.slice(2); return '<div class="mp-r" data-row="' + esc(tok) + '"><div class="mp-lab"><span class="mp-rg" draggable="true" data-rowf="' + esc(tok) + '" title="Geser untuk memindah urutan isian">⋮⋮</span>' + esc(lbl[tok] || h) + '<small>isian tambahan</small><span class="mp-act"><button type="button" class="mp-ren" data-ren="' + esc(tok) + '">Ubah nama</button><button type="button" class="mp-del" data-del="' + esc(tok) + '">Hapus</button></span></div><div class="mp-slot has">' + chipH(h, 'z:' + gn) + '</div></div>'; } const t = SRC_TARGET.find(x => x[0] === tok); if (!t) return ''; const cur = map[t[0]] || '', lab = lbl[t[0]] || LAB[t[0]] || t[0].replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), hint = (t[1].match(/\((.*)\)/) || [])[1] || ''; return '<div class="mp-r" data-row="' + t[0] + '"><div class="mp-lab"><span class="mp-rg" draggable="true" data-rowf="' + t[0] + '" title="Geser untuk memindah urutan isian">⋮⋮</span>' + esc(lab) + (t[3] ? ' <span style="color:#c0392b">*</span>' : '') + (hint ? '<small>' + esc(hint) + '</small>' : '') + (t[0] === 'nik' && cur && /^\d{16}$/.test(String(exOf(cur) || '').trim()) ? '<small style="color:#b45309">Isinya 16 digit seperti NIK KTP. Pastikan ini nomor induk karyawan.</small>' : '') + '<span class="mp-act"><button type="button" class="mp-ren" data-ren="' + t[0] + '">Ubah nama</button>' + (t[3] ? '' : '<button type="button" class="mp-del" data-del="' + t[0] + '">Hapus</button>') + '</span></div><div class="mp-slot' + (cur ? ' has' : t[3] ? ' need' : '') + '" data-slot="' + t[0] + '">' + (cur ? chipH(cur, t[0]) : '<span class="mp-empty">Seret kolom ke sini</span><button type="button" class="mp-new" data-new="' + t[0] + '">+ Buat kolom baru</button>') + '</div></div>'; };
      return '<style>.mp-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin-top:10px}.mp-tray{border:2px dashed #e0b25a;background:#fff8ea;border-radius:14px;padding:10px 12px}.mp-tray.ok{border-color:#9ad2b5;background:#effaf4}.mp-tray h4{margin:0 0 6px;font-size:13px}.mp-chips{display:flex;flex-wrap:wrap;gap:8px;min-height:24px}.mp-chip{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--line,#e2dccf);border-radius:10px;padding:5px 8px;cursor:grab;font-size:12.5px;max-width:100%}.mp-chip small{display:block;color:var(--mute,#8a8a8a);font-size:11px}.mp-chip.sel{outline:2px solid var(--brand,#6b5bd2)}.mp-chip.neu{background:#f1ecff}.mp-grip{color:#aaa;letter-spacing:-2px}.mp-tag{font-style:normal;font-size:10px;background:#6b5bd2;color:#fff;border-radius:6px;padding:1px 5px}.mp-x{border:0;background:none;color:#999;font-size:16px;cursor:pointer;padding:0 2px}.mp-g{border:1px solid var(--line,#e6e0d6);border-radius:14px;padding:10px 12px}.mp-g h4{margin:0 0 6px;font-size:13px}.mp-r{display:grid;grid-template-columns:minmax(120px,170px) 1fr;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line,#f0ebe0)}.mp-r:first-of-type{border-top:0}.mp-lab{font-size:13px;font-weight:600}.mp-lab small{display:block;font-weight:400;color:var(--mute,#8a8a8a);font-size:11px}.mp-slot{min-height:38px;border:1.5px dashed #d8d1c2;border-radius:10px;padding:3px 6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mp-slot.over{background:#efeaff;border-color:#6b5bd2}.mp-slot.need{border-color:#e08a8a;background:#fff4f4}.mp-slot.has{border-style:solid;border-color:#bfe3cf;background:#f4fbf7}.mp-empty{color:#999;font-size:12px}.mp-new{border:1px solid var(--brand,#6b5bd2);color:var(--brand,#6b5bd2);background:#fff;border-radius:8px;padding:2px 8px;font-size:11.5px;cursor:pointer}.mp-act{display:flex;gap:10px}.mp-ren{border:0;background:none;color:var(--brand,#6b5bd2);font-size:11px;cursor:pointer;padding:2px 0;margin-top:2px}.mp-plus{width:26px;height:26px;border-radius:50%;border:1px solid var(--brand,#6b5bd2);background:#fff;color:var(--brand,#6b5bd2);font-size:17px;line-height:1;cursor:pointer}.mp-g h4{display:flex;justify-content:space-between;align-items:center}.mp-del{display:block;border:0;background:none;color:#c0392b;font-size:11px;cursor:pointer;padding:2px 0;margin-top:2px}.mp-rg{cursor:grab;color:#aaa;letter-spacing:-2px;margin-right:6px;user-select:none}.mp-r.rov{box-shadow:0 -3px 0 #6b5bd2}@media(max-width:700px){.mp-r{grid-template-columns:1fr}.mp-slot{min-width:0}}.mp-zone{margin-top:8px;border-top:1px dashed #e0d9c9;padding-top:8px}.mp-zt{font-size:12px;font-weight:600;color:#7a7365;margin-bottom:6px}.mp-zone.over{background:#efeaff;border-radius:10px}.mp-chip.ins{box-shadow:-3px 0 0 #6b5bd2}</style>' +
        '<h3 class="h-title" style="margin-top:16px">Pemetaan kolom</h3><div class="h-sub">Seret kolom Sheet ke tempat yang sesuai: ke <b>isian utama</b> (mengganti) atau ke <b>Isian tambahan</b> pada kelompok yang pas (menyisipkan; lepas di atas kolom lain untuk menaruhnya sebelum kolom itu). Bisa juga klik kolomnya lalu klik tempatnya. Kolom yang belum punya tempat ada di kotak kuning. Kalau Sheet belum punya kolomnya, klik <b>Buat kolom baru</b>, kolom ditambahkan ke Sheet saat disimpan.' + (wajibKosong ? ' <b style="color:#c0392b">' + wajibKosong + ' kolom wajib belum terisi.</b>' : '') + '</div>' +
        '<div class="mp-wrap"><div class="mp-tray' + (tray.length ? '' : ' ok') + '" data-tray="1"><h4>' + (tray.length ? 'Kolom Sheet yang belum punya tempat (' + tray.length + ')' : 'Semua kolom Sheet sudah punya tempat') + '</h4><div class="mp-chips">' + tray.map(h => chipH(h, '')).join('') + '</div>' + (tray.length ? '<div class="muted" style="font-size:11.5px;margin-top:6px">Yang tetap di sini ikut masuk sebagai Data Tambahan karyawan. Klik × untuk tidak mengimpornya.</div>' : '') + ((xrem.length || hid.length) ? '<div class="muted" style="font-size:12px;margin-top:6px">Dibuang (klik untuk memulihkan): ' + hid.map(f => '<button class="chip" data-restore="' + f + '" type="button" style="cursor:pointer">+ ' + esc(LAB[f] || f.replace(/_/g, ' ')) + '</button>').join(' ') + ' ' + xrem.map(h => '<button class="chip" data-xadd="' + esc(h) + '" type="button" style="cursor:pointer">+ ' + esc(h) + '</button>').join(' ') + '</div>' : '') + '</div>' +
        groups.map(g => '<div class="mp-g" data-zone="' + esc(g.n) + '"><h4><span>' + esc(g.n) + '</span><button type="button" class="mp-plus" data-newz="' + esc(g.n) + '" title="Tambah isian / kriteria baru">+</button></h4>' + g.tk.map(k => rowH(k, g.n)).join('') + foot(g) + '</div>').join('') + '</div>' +
        '<div class="row" style="gap:10px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" type="button" id="src-auto-map">Setel ke default</button><label class="check" style="margin:0"><input type="checkbox" id="src-def"' + (saveDef ? ' checked' : '') + '> Simpan susunan ini sebagai default (dipakai otomatis untuk Sheet berikutnya)</label></div>';
    };
    const heads = () => f ? f.grid[0].map(h => String(h).trim()).filter((h, i, a) => h && a.indexOf(h) === i) : [];
    const autoMap = useDef => { const hs = heads(), n = hs.map(normH); map = {}; newc = []; lay = {}; hid = useDef !== false && def && def.hidden ? def.hidden.slice() : []; lbl = useDef !== false && def && def.labels ? Object.assign({}, def.labels) : {}; const d = useDef !== false && def && def.map ? def.map : {}; SRC_TARGET.forEach(t => { if (hid.indexOf(t[0]) >= 0) return; const dh = d[t[0]], di = dh ? n.indexOf(normH(dh)) : -1; if (di >= 0 && Object.keys(map).every(k => map[k] !== hs[di])) { map[t[0]] = hs[di]; return; } let i = -1; const free = ix => Object.keys(map).every(k => map[k] !== hs[ix]), kt = ix => /^\d{16}$/.test(String(exOf(hs[ix]) || '').replace(/\D/g, '')) && /^\d{16}$/.test(String(exOf(hs[ix]) || '').trim()); for (const al of t[2]) { const ix = n.findIndex((h, q) => h === al && free(q) && !(t[0] === 'nik' && kt(q)) && !(t[0] === 'ktp' && false)); if (ix >= 0) { i = ix; break; } } if (t[0] === 'ktp' && i < 0) { const ix = n.findIndex((h, q) => h === 'nik' && free(q) && kt(q)); if (ix >= 0) i = ix; } if (i >= 0) map[t[0]] = hs[i]; }); fl = flFrom(useDef !== false && def && def.forder ? def.forder : null); const dl = useDef !== false && def && def.layout ? def.layout : {}; Object.keys(dl).forEach(g => { lay[g] = (dl[g] || []).filter(h => hs.indexOf(h) >= 0 && Object.keys(map).every(k => map[k] !== h)); }); autoLay(); };
    const lastHtml = () => st.last ? '<div class="muted" style="font-size:12.5px;margin-top:8px">Terakhir ditarik ' + esc(st.last.waktu) + ' oleh ' + esc(st.last.oleh) + ': ' + st.last.baru + ' baru, ' + st.last.diperbarui + ' diperbarui, ' + st.last.dinonaktifkan + ' dinonaktifkan' + (st.last.error ? ', ' + st.last.error + ' baris dilewati' : '') + '.</div>' : '';
    const optHtml = o => '<label class="check" style="margin-top:10px"><input type="checkbox" data-o="update"' + (o.update ? ' checked' : '') + '> Perbarui data karyawan yang sudah ada (nama, email, jabatan, departemen, dll.)</label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-o="push"' + (o.push ? ' checked' : '') + '> Tulis balik dua arah: karyawan yang ditambah/diubah di aplikasi ditulis ke Google Sheet ini. Hanya sel yang berubah yang ditulis, sel berumus tidak pernah ditimpa (akun pemilik skrip perlu akses Edit; gaji tidak ditulis)</label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-o="hitung"' + (o.hitung ? ' checked' : '') + '> Masa Kerja &amp; Umur dihitung sistem: kolom hitungan di Sheet diisi otomatis (sel berumus dilewati, dan nilainya tidak diimpor sebagai data)</label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-o="hapus"' + (o.hapus ? ' checked' : '') + '> Hapus baris di Sheet saat karyawan dihapus permanen di aplikasi</label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-o="auto"' + (o.auto ? ' checked' : '') + '> Tarik otomatis setiap hari (pukul 05.00)</label>' +
      '<label class="check" style="margin-top:8px"><input type="checkbox" data-o="deactivate"' + (o.deactivate ? ' checked' : '') + '> Nonaktifkan karyawan yang tidak ada lagi di Sheet (HR Admin dan Super Admin tidak pernah dinonaktifkan)</label>';
    const prevHtml = () => !prev ? '' : '<div class="banner ' + (prev.errors.length ? 'amber' : 'mint') + '" style="margin-top:14px;align-items:flex-start">' + ic(prev.errors.length ? 'warn' : 'checkc') + '<div><b>' + prev.baru + ' karyawan baru, ' + prev.diperbarui + ' diperbarui, ' + prev.dinonaktifkan + ' dinonaktifkan, ' + prev.sama + ' tanpa perubahan.</b>' +
      (prev.errors.length ? '<div style="font-size:12.5px;margin-top:6px">' + prev.errors.length + ' baris dilewati: ' + prev.errors.slice(0, 5).map(x => 'baris ' + x.baris + ' (' + esc(x.pesan) + ')').join('; ') + (prev.errors.length > 5 ? '; …' : '') + '</div>' : '') + (prev.jmlPeringatan ? '<div style="font-size:12.5px;margin-top:6px;color:#b45309">' + prev.jmlPeringatan + ' baris tetap dimasukkan dengan isian yang dikoreksi: ' + (prev.peringatan || []).slice(0, 5).map(x => 'baris ' + x.baris + ' (' + esc(x.pesan) + ')').join('; ') + (prev.jmlPeringatan > 5 ? '; …' : '') + '</div>' : '') + '</div></div>';
    const draw = () => {
      const head = dHead('Tautkan Google Sheet', 'Ambil data induk karyawan dari Google Sheet lain', '') ;
      if (edit) {
        const hs = heads();
        el.innerHTML = backLink('emp', 'Kembali ke Data Induk Karyawan') + head + '<div class="card">' +
          '<div class="banner" style="margin-bottom:14px">' + ic('shield') + '<span>Bagikan Google Sheet sumber ke akun Google pemilik skrip Next One (akses Lihat sudah cukup), lalu tempel linknya di sini. Baris pertama Sheet berisi nama kolom.</span></div>' +
          fldHtml('src-url', 'Alamat Google Sheet', inp('src-url', draft || (f && f.url) || (cfg ? cfg.url : ''), 'text', 'placeholder="https://docs.google.com/spreadsheets/d/..."')) +
          '<button class="btn primary" id="src-load">' + ic('upload', 'sm') + (f ? 'Muat Ulang' : 'Muat Sheet') + '</button>' +
          (f ? '<div class="muted" style="margin-top:12px;font-size:13px">Sheet: <b>' + esc(f.judul) + '</b>' + (f.terpotong ? ' · hanya 3.000 baris pertama dibaca' : '') + '</div>' +
            fldHtml('src-tab', 'Tab', '<select class="in" id="src-tab">' + f.tabs.map(t => '<option' + (t === f.tab ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>') +
            xhtml() + optHtml(opt) + prevHtml() +
            '<div class="row" style="gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn primary" id="src-save">Simpan Tautan</button>' + (cfg ? '<button class="btn" id="src-cancel">Batal</button>' : '') + '</div>' : '') + '</div>';
        return;
      }
      el.innerHTML = backLink('emp', 'Kembali ke Data Induk Karyawan') + head + '<div class="card"><div class="row between" style="gap:10px;flex-wrap:wrap"><div><b>' + esc(cfg.judul || 'Google Sheet') + '</b> <span class="chip">' + esc(cfg.tab || 'tab pertama') + '</span>' + (cfg.auto ? ' <span class="chip mint">Otomatis harian</span>' : '') +
        '<div class="muted" style="font-size:12.5px;margin-top:4px">' + Object.keys(cfg.map).length + ' kolom dipetakan · ' + (cfg.update ? 'memperbarui data yang ada' : 'hanya menambah karyawan baru') + (cfg.deactivate ? ' · menonaktifkan yang tidak ada di Sheet' : '') + (cfg.push ? ' · tulis balik aktif' : '') + (cfg.extra && cfg.extra.length ? ' · ' + cfg.extra.length + ' kolom tambahan' : '') + '</div></div>' +
        '<span class="row" style="gap:8px;flex-wrap:wrap"><a class="btn sm" href="' + esc(cfg.url) + '" target="_blank" rel="noopener">' + ic('file', 'sm') + 'Tampilkan Google Sheet</a><button class="btn sm" id="src-cols">Ubah Kolom</button><button class="btn sm" id="src-edit">Ubah Tautan</button><button class="btn sm danger" id="src-off">Lepas</button></span></div>' + lastHtml() + prevHtml() +
        '<div class="row" style="gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn" id="src-check">Periksa Perubahan</button><button class="btn primary" id="src-run">' + ic('upload', 'sm') + 'Tarik Data Sekarang</button></div>' +
        '<div class="muted" style="font-size:12px;margin-top:12px">Peran sistem, password, penempatan (PoH), WFA/WFH, foto, dan atasan dikelola di Next One dan tidak ditimpa dari Sheet. Karyawan baru dari Sheet perlu direset passwordnya oleh HR sebelum bisa masuk.</div></div>';
    };
    draw();
    el.addEventListener('input', e => { if (e.target && e.target.id === 'src-url') draft = e.target.value.trim(); });
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    const load = async tab => { draft = val('src-url', el) || draft || (f && f.url) || (cfg && cfg.url) || ''; f = await api('src.fetch', { url: draft, tab }); if (!tab || !Object.keys(map).length) autoMap(); if (cfg && cfg.forder && !fl) fl = flFrom(cfg.forder);
      if (cfg && cfg.hidden && !hid.length) hid = cfg.hidden.slice();
      if (cfg && cfg.labels && !Object.keys(lbl).length) lbl = Object.assign({}, cfg.labels);
      if (cfg && cfg.layout && !Object.keys(lay).length) { lay = JSON.parse(JSON.stringify(cfg.layout)); newc = (cfg.newcols || []).slice(); }
      if (cfg && cfg.extra && !xs.length && !xrem.length) { xs = cfg.extra.slice(); xrem = xcols().filter(h => xs.indexOf(h) < 0); } else { const hs = heads(); Object.keys(map).forEach(k => { if (hs.indexOf(map[k]) < 0 && newc.indexOf(map[k]) < 0) delete map[k]; }); } prev = null; draw(); };
    on(el, 'click', '#src-load', b => busy(b, async () => { map = {}; await load(''); }));
    el.addEventListener('change', async e => {
      const t = e.target;
      if (t.id === 'src-tab') { try { map = {}; await load(t.value); } catch (er) { toast(er.message, 'err'); } }
      else if (t.dataset && t.dataset.m !== undefined) { if (t.value) map[t.dataset.m] = t.value; else delete map[t.dataset.m]; draw(); }
      else if (t.dataset && t.dataset.o) opt[t.dataset.o] = t.checked;
      else if (t.id === 'src-def') saveDef = t.checked;
    });
    on(el, 'click', '#src-save', b => busy(b, async () => {
      if (opt.deactivate && !await confirmDlg('Nonaktifkan otomatis?', 'Karyawan yang tidak ada di Sheet akan dinonaktifkan setiap penarikan. Pastikan Sheet selalu lengkap.', 'Ya, aktifkan', true)) return;
      cfg = await api('src.save', { url: f.url, tab: f.tab, map, update: opt.update, deactivate: opt.deactivate, auto: opt.auto, push: opt.push, hitung: opt.hitung, hapus: opt.hapus, extra: (syncX(), xs.slice()), dropped: xrem.slice(), newcols: newc.filter(h => usedH().indexOf(h) >= 0 || placedZ().indexOf(h) >= 0), layout: lay, forder: flGet(), hidden: hid.slice(), labels: lbl, jadikan_default: saveDef });
      st = await api('src.get'); cfg = st.cfg; def = st.def; edit = false; prev = null; saveDef = false; toast(cfg.warn || ('Tautan tersimpan' + (cfg.baru ? ', ' + cfg.baru + ' kolom baru ditambahkan ke Sheet' : '') + '.'), cfg.warn ? 'err' : 'ok'); draw();
    }));
    on(el, 'click', '[data-xdel]', b => { snap(); const h = b.dataset.xdel; xs = xs.filter(x => x !== h); if (xrem.indexOf(h) < 0) xrem.push(h); draw(); });
    on(el, 'click', '[data-xadd]', b => { snap(); const h = b.dataset.xadd; xrem = xrem.filter(x => x !== h); if (xs.indexOf(h) < 0) xs.push(h); draw(); });
    const unz = h => { Object.keys(lay).forEach(g => { lay[g] = lay[g].filter(x => x !== h); }); };
    const place = (h, from, to) => { snap(); const occ = map[to]; if (from && from.indexOf('z:') === 0) { unz(h); } else if (from) { if (occ && occ !== h) map[from] = occ; else delete map[from]; } map[to] = h; xrem = xrem.filter(x => x !== h); pick = null; draw(); };
    const toZone = (h, from, g, before) => { snap(); if (from && from.indexOf('z:') !== 0) delete map[from]; unz(h); (lay[g] = lay[g] || []).push(h); flPut('x:' + h, g, before); xrem = xrem.filter(x => x !== h); pick = null; draw(); };
    const toTray = (h, from) => { if (!from) return; snap(); if (from.indexOf('z:') === 0) unz(h); else delete map[from]; if (newc.indexOf(h) >= 0) newc = newc.filter(x => x !== h); pick = null; draw(); };
    el.addEventListener('dragstart', e => { const rg = e.target.closest && e.target.closest('[data-rowf]'); if (rg) { drag = { row: rg.dataset.rowf }; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.row); } catch (_) {} } return; } const c = e.target.closest && e.target.closest('[data-ch]'); if (!c) return; drag = { h: c.dataset.ch, from: c.dataset.from }; if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag.h); } catch (_) {} } });
    el.addEventListener('dragover', e => { if (drag && drag.row) { if (e.target.closest && e.target.closest('.mp-g')) e.preventDefault(); return; } const sl = e.target.closest && e.target.closest('[data-slot],[data-tray],[data-zone]'); if (drag && sl) { e.preventDefault(); sl.classList.add('over'); } });
    el.addEventListener('dragleave', e => { const sl = e.target.closest && e.target.closest('[data-slot],[data-zone]'); if (sl) sl.classList.remove('over'); });
    el.addEventListener('drop', e => { if (!drag) return; if (drag.row) { const f0 = drag.row, gg = e.target.closest && e.target.closest('.mp-g'); drag = null; if (!gg) return; e.preventDefault(); const rw = e.target.closest('.mp-r'), gn = gg.dataset.zone; if (ALLG.indexOf(gn) < 0) return; const bf = rw && rw.dataset.row !== f0 ? rw.dataset.row : ''; rowMove(f0, gn, bf); return; } const sl = e.target.closest && e.target.closest('[data-slot]'), zn = e.target.closest && e.target.closest('[data-zone]'), tr = e.target.closest && e.target.closest('[data-tray]'), d = drag; drag = null; if (!sl && zn) { e.preventDefault(); const rw2 = e.target.closest('.mp-r'), bf = rw2 && rw2.dataset.row !== 'x:' + d.h ? rw2.dataset.row : ''; toZone(d.h, d.from, zn.dataset.zone, bf); } else if (sl) { e.preventDefault(); if (sl.dataset.slot !== d.from) place(d.h, d.from, sl.dataset.slot); } else if (tr) { e.preventDefault(); toTray(d.h, d.from); } });
    el.addEventListener('dragend', () => { drag = null; });
    on(el, 'click', '[data-ch]', (c, ev) => { if (ev && ev.target.closest && ev.target.closest('.mp-x')) return; pick = pick && pick.h === c.dataset.ch ? null : { h: c.dataset.ch, from: c.dataset.from }; draw(); });
    on(el, 'click', '[data-slot]', (sl, ev) => { if (!pick || (ev && ev.target.closest && (ev.target.closest('[data-ch]') || ev.target.closest('[data-new]')))) return; if (sl.dataset.slot !== pick.from) place(pick.h, pick.from, sl.dataset.slot); });
    on(el, 'click', '[data-tray]', (tr, ev) => { if (!pick || !pick.from || (ev && ev.target.closest && ev.target.closest('[data-ch],[data-xadd]'))) return; toTray(pick.h, pick.from); });
    on(el, 'click', '[data-zone]', (zn, ev) => { if (!pick || (ev && ev.target.closest && ev.target.closest('[data-new],[data-newz],.mp-x,[data-slot],.mp-rg'))) return; const tc = ev.target.closest('[data-ch]'); if (tc) return; toZone(pick.h, pick.from, zn.dataset.zone, ''); });
    on(el, 'click', '[data-del]', b => { const k = b.dataset.del; snap(); if (k.indexOf('x:') === 0) { const h = k.slice(2); unz(h); newc = newc.filter(x => x !== h); if (xrem.indexOf(h) < 0 && heads().indexOf(h) >= 0) xrem.push(h); } else { const m = map[k]; delete map[k]; if (m) newc = newc.filter(x => x !== m); if (hid.indexOf(k) < 0) hid.push(k); } draw(); });
    on(el, 'click', '[data-ren]', async b => { const k = b.dataset.ren, isX = k.indexOf('x:') === 0, h = isX ? k.slice(2) : '', cur = lbl[k] || (isX ? h : LAB[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())); setTimeout(() => { const i = $('#pd-val'); if (i) { i.value = cur; i.select(); } }, 60); const nm = await promptDlg('Ubah nama isian', 'Nama baru:', 'Simpan', cur, true); if (!nm) return; const n2 = String(nm).trim().slice(0, 60); if (!n2 || n2 === cur) return; snap(); if (isX && newc.indexOf(h) >= 0) { if (heads().concat(newc).some(x => x.toLowerCase() === n2.toLowerCase())) { toast('Nama itu sudah dipakai kolom lain.', 'err'); return; } newc = newc.map(x => x === h ? n2 : x); Object.keys(lay).forEach(g => { lay[g] = lay[g].map(x => x === h ? n2 : x); }); const o = flGet(); Object.keys(o).forEach(g => { o[g] = o[g].map(x => x === k ? 'x:' + n2 : x); }); } else lbl[k] = n2; draw(); });
    on(el, 'click', '[data-restore]', b => { snap(); hid = hid.filter(x => x !== b.dataset.restore); draw(); });
    on(el, 'click', '[data-unz]', b => { snap(); unz(b.dataset.unz); draw(); });
    on(el, 'click', '[data-newz]', async b => { const g = b.dataset.newz, nm = await promptDlg('Tambah isian / kriteria baru', 'Nama isian baru di kelompok ' + g + ' (kolomnya ikut dibuat di Sheet):', 'Tambah', 'mis. Nomor BPJS', true); if (!nm) return; const n2 = String(nm).trim(); if (!n2) return; if (heads().concat(newc).some(h => h.toLowerCase() === n2.toLowerCase())) { toast('Nama kolom itu sudah ada. Seret saja kolomnya.', 'err'); return; } snap(); newc.push(n2); (lay[g] = lay[g] || []).push(n2); draw(); });
    on(el, 'click', '[data-unmap]', b => { const f2 = b.dataset.unmap; toTray(map[f2], f2); });
    on(el, 'click', '[data-new]', async b => { const fld = b.dataset.new, t = SRC_TARGET.find(x => x[0] === fld), nm = await promptDlg('Buat kolom baru di Sheet', 'Nama kolom yang akan ditambahkan di Sheet:', 'Buat', t[1].replace(/\s*\(.*\)\s*$/, '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), true); if (!nm) return; const n2 = String(nm).trim(); if (!n2) return; if (heads().concat(newc).some(h => h.toLowerCase() === n2.toLowerCase())) { toast('Nama kolom itu sudah ada. Seret saja kolomnya.', 'err'); return; } snap(); newc.push(n2); map[fld] = n2; draw(); });
    on(el, 'click', '#src-auto-map', () => { snap(); autoMap(true); xrem = []; xs = []; pick = null; draw(); toast('Dikembalikan ke susunan default.', 'ok'); });
    xKey(el, () => { const h = hist.pop(); if (!h) return false; xs = h[0]; xrem = h[1]; map = h[2]; newc = h[3]; lay = h[4] || {}; fl = h[5] || null; hid = (h[6] || []).slice(); lbl = Object.assign({}, h[7] || {}); draw(); return true; });
    on(el, 'click', '#src-cancel', () => { edit = false; f = null; draw(); });
    on(el, 'click', '#src-edit, #src-cols', b => busy(b, async () => { edit = true; f = null; fl = null; lay = {}; hid = []; lbl = {}; map = Object.assign({}, cfg.map); xs = []; xrem = []; hist = []; opt = { update: !!cfg.update, deactivate: !!cfg.deactivate, auto: !!cfg.auto, push: cfg.push !== false, hitung: cfg.hitung !== false, hapus: cfg.hapus !== false }; prev = null; draft = cfg.url; try { await load(cfg.tab); } catch (er) { toast(er.message, 'err'); draw(); } }));
    on(el, 'click', '#src-off', async () => { if (!await confirmDlg('Lepas tautan', 'Data karyawan yang sudah ada tetap tersimpan. Penarikan otomatis dihentikan.', 'Lepas', true)) return; try { await api('src.unlink'); cfg = null; st = { cfg: null, last: null }; edit = true; f = null; map = {}; prev = null; draw(); toast('Tautan dilepas.', 'ok'); } catch (e) { toast(e.message, 'err'); } });
    on(el, 'click', '#src-check', b => busy(b, async () => { prev = await api('src.sync', { commit: false }); draw(); }));
    on(el, 'click', '#src-run', b => busy(b, async () => {
      const r = await api('src.sync', { commit: true }); st = await api('src.get'); prev = r; draw();
      toast(r.baru || r.diperbarui || r.dinonaktifkan ? 'Selesai: ' + r.baru + ' baru, ' + r.diperbarui + ' diperbarui' + (r.dinonaktifkan ? ', ' + r.dinonaktifkan + ' nonaktif' : '') + '.' : 'Data sudah sama dengan Google Sheet.', 'ok');
    }));
  }
};

/* ============================ IMPOR CSV & PEMETAAN KOLOM ============================ */
const IMP_TARGET = [['nik', 'nik (Wajib · Unik)', ['nik', 'no induk', 'no induk karyawan', 'nomor induk'], true, 'Identitas'], ['nama', 'nama (Wajib)', ['nama', 'nama lengkap', 'name'], true, 'Identitas'], ['email', 'email (opsional)', ['email', 'email kantor', 'email workspace', 'e-mail'], false, 'Kontak'], ['tgl_masuk', 'tgl_masuk (Wajib · YYYY-MM-DD)', ['tgl masuk', 'tgl bergabung', 'tanggal masuk', 'tanggal bergabung', 'join date'], true, 'Kepegawaian'], ['jabatan', 'jabatan', ['jabatan', 'posisi', 'title'], false, 'Kepegawaian'], ['departemen', 'departemen', ['divisi', 'departemen', 'department', 'bagian'], false, 'Kepegawaian'], ['jk', 'jenis_kelamin (opsional · P/L atau Perempuan/Laki-laki)', ['jenis kelamin', 'jk', 'gender', 'kelamin', 'sex', 'l/p', 'p/l'], false, 'Identitas'], ['hp', 'hp', ['hp', 'no hp', 'telepon', 'whatsapp', 'no. hp'], false, 'Kontak'], ['no_rekening', 'no_rekening', ['no rekening', 'no. rekening', 'rekening'], false, 'Penggajian'], ['jenis_pekerja', 'jenis_pekerja (opsional · Staff / PHL, sesuai Tarif Lembur)', ['jenis karyawan', 'jenis pekerja', 'tipe karyawan', 'jenis pegawai'], false, 'Kepegawaian'], ['status_kerja', 'status_kerja', ['status kerja', 'status'], false, 'Kepegawaian'], ['gaji_pokok', 'gaji_pokok', ['gaji pokok', 'gaji'], false, 'Penggajian']];
const SRC_TARGET = IMP_TARGET.concat([
  ['atasan', 'atasan (NIK atau nama atasan)', ['atasan', 'atasan langsung', 'nama atasan', 'nik atasan', 'supervisor'], false, 'Kepegawaian'],
  ['ktp', 'ktp (NIK KTP 16 digit)', ['nik ktp', 'no ktp', 'ktp', 'nomor ktp'], false, 'Identitas'],
  ['tgl_lahir', 'tgl_lahir (tanggal lahir)', ['tanggal lahir', 'tgl lahir'], false, 'Data Pribadi'],
  ['status_nikah', 'status_nikah (PTKP, mis. TK/0 atau K/1)', ['status ptkp', 'ptkp'], false, 'Data Pribadi'],
  ['alamat', 'alamat', ['alamat', 'alamat domisili', 'alamat lengkap'], false, 'Alamat'],
  ['npwp', 'npwp', ['npwp', 'no npwp', 'nomor npwp'], false, 'Penggajian'],
  ['no_bpjs_kes', 'no_bpjs_kes (BPJS Kesehatan)', ['bpjs kesehatan', 'no bpjs kesehatan', 'bpjs kes', 'no bpjs kes'], false, 'Penggajian'],
  ['no_bpjs_tk', 'no_bpjs_tk (BPJS Ketenagakerjaan)', ['bpjs ketenagakerjaan', 'no bpjs ketenagakerjaan', 'bpjs tk', 'no bpjs tk'], false, 'Penggajian'],
  ['bank', 'bank (nama bank)', ['bank', 'nama bank'], false, 'Penggajian']
]);
const normH = s => String(s).toLowerCase().replace(/[._\-]/g, ' ').replace(/\s+/g, ' ').trim();
function parseCsv(text) {
  const first = text.split(/\r?\n/)[0], d = (first.split(';').length > first.split(',').length) ? ';' : ',', rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === d) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c; }
  row.push(cur); rows.push(row); return rows.filter(r => r.join('').trim() !== '');
}
const toIso = v => { v = String(v || '').trim(); const m = /^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2}|\d{4})$/.exec(v); if (!m) return v; let y = +m[3]; if (y < 100) y += y <= 69 ? 2000 : 1900; return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); };
VIEWS.empImport = {
  shell: 'd',
  async render(el) {
    let grid = null, fname = '', map = {}, res = null, xs = [], xrem = [], hist = [];
    const snap = () => { hist.push([xs.slice(), xrem.slice()]); if (hist.length > 50) hist.shift(); };
    const xcols0 = () => grid ? grid[0].map((h, i) => [String(h).trim(), i]).filter(x => x[0] && !Object.keys(map).some(k => map[k] === x[1]) && !/^x:/i.test(x[0])) : [];
    const xcols = () => xcols0().map(x => String(x[1]));
    const syncX = () => { const a = xcols(); xs = xs.filter(k => a.indexOf(k) >= 0); xrem = xrem.filter(k => a.indexOf(k) >= 0); a.forEach(k => { if (xs.indexOf(k) < 0 && xrem.indexOf(k) < 0) xs.push(k); }); };
    const hName = k => String(grid[0][+k]).trim(), exOf = k => (grid[1] && grid[1][+k]) || '';
    const xhtml = () => { syncX(); return (xs.length || xrem.length) ? '<h3 class="h-title" style="margin-top:18px">Kolom tambahan dari CSV</h3><div class="h-sub">Semua kolom CSV yang belum dipetakan otomatis ikut diimpor sebagai Data Tambahan karyawan. Geser baris untuk mengurutkan; klik × untuk membuang yang tidak perlu.</div>' + xList(xs.map(k => ({ k: k, t: hName(k), ex: exOf(k) }))) + xRemoved(xrem.map(k => ({ k: k, t: hName(k) }))) : ''; };
    const draw = () => {
      if (!grid) { el.innerHTML = backLink('emp', 'Kembali ke Data Induk Karyawan') + dHead('Tambah & Impor Data Karyawan', 'Petakan kolom CSV langsung ke Spreadsheet <span class="mono">Next One Database</span> · Tab <span class="mono">Karyawan</span>') + '<div class="card" style="text-align:center;padding:40px"><div class="muted" style="margin-bottom:14px">Pilih berkas CSV (pemisah koma atau titik koma). Baris pertama berisi nama kolom.</div><button class="btn primary" id="i-pick">' + ic('upload') + 'Pilih Berkas CSV</button></div>'; return; }
      const head = grid[0], body = grid.slice(1), nRows = body.length;
      const mapped = IMP_TARGET.filter(t => map[t[0]] !== undefined && map[t[0]] >= 0), missing = IMP_TARGET.filter(t => t[3] && !(map[t[0]] >= 0));
      const conv = body.filter(r => /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test((r[map.tgl_masuk] || '').trim())).length;
      el.innerHTML = backLink('emp', 'Kembali ke Data Induk Karyawan') + dHead('Tambah & Impor Data Karyawan', 'Petakan kolom CSV langsung ke Spreadsheet <span class="mono">Next One Database</span> · Tab <span class="mono">Karyawan</span>') +
        '<div class="card"><div class="row between" style="gap:10px"><div class="row" style="gap:10px"><div class="logo-sq" style="width:36px;height:36px">' + ic('file') + '</div><div><b class="mono">' + esc(fname) + '</b><div class="muted" style="font-size:12px">' + nRows + ' baris terdeteksi · ' + head.length + ' kolom CSV</div></div></div><div class="row" style="gap:8px"><span class="chip ' + (missing.length ? 'amber' : 'mint') + '">' + (missing.length ? 'Kolom wajib belum dipetakan' : 'Siap Dipetakan') + '</span><button class="btn sm" id="i-pick">Ganti File</button></div></div>' +
        '<h3 class="h-title" style="margin-top:18px">Pemetaan Kolom CSV ke Google Sheets</h3><div class="h-sub">' + mapped.length + ' dari ' + IMP_TARGET.length + ' kolom target terpetakan otomatis</div>' +
        tblWrap([['Kolom Target Google Sheet'], ['Kolom CSV'], ['Contoh Data'], ['Status']], IMP_TARGET.map(t => { const i = map[t[0]], ex = i >= 0 && body[0] ? body[0][i] : ''; const st_ = i >= 0 ? (t[0] === 'tgl_masuk' && /^\d{1,2}[\/\-.]/.test((ex || '').trim()) ? '<span class="chip amber">Konversi YYYY-MM-DD</span>' : '<span class="chip mint">Cocok</span>') : (t[3] ? '<span class="chip red">Wajib</span>' : '<span class="chip">Dilewati</span>'); return '<tr><td class="mono" style="font-size:12px">' + esc(t[1]) + '</td><td><select class="in" data-m="' + t[0] + '" style="min-width:180px"><option value="-1">— tidak dipetakan —</option>' + head.map((h, k) => '<option value="' + k + '"' + (i === k ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></td><td class="muted">' + esc(ex || '—') + '</td><td>' + st_ + '</td></tr>'; }).join('')) +
        xhtml() + (res ? '<div class="banner ' + (res.errors.length ? 'amber' : 'mint') + '" style="margin-top:14px">' + ic(res.errors.length ? 'warn' : 'checkc') + '<span>' + res.valid + ' baris valid dari ' + res.total + '.' + (res.errors.length ? ' Baris bermasalah: ' + res.errors.slice(0, 5).map(e => 'baris ' + e.baris + ' (' + esc(e.pesan) + ')').join('; ') + (res.errors.length > 5 ? '…' : '') : '') + '</span></div>' : '') +
        '<div class="row between" style="margin-top:16px;flex-wrap:wrap;gap:10px"><span class="muted" style="font-size:12px">' + nRows + ' baris disiapkan' + (conv ? ' · ' + conv + ' kolom tanggal dikonversi otomatis' : '') + ' · NIK/email yang sudah ada akan ditolak</span><div class="row" style="gap:8px"><button class="btn" data-go="emp">Batal</button><button class="btn" id="i-check">Periksa Data</button><button class="btn primary" id="i-go"' + (missing.length ? ' disabled' : '') + '>' + ic('refresh') + 'Impor & Sinkronkan ke Sheet</button></div></div></div>';
    };
    const build = () => { const cols = IMP_TARGET.filter(t => map[t[0]] >= 0); syncX(); const XS = xs.slice(); const rows = grid.slice(1).map(r => cols.map(t => t[0] === 'tgl_masuk' ? toIso(r[map[t[0]]]) : (r[map[t[0]]] || '').trim()).concat(XS.map(k => (r[+k] || '').trim()))); return csvText(cols.map(t => t[0]).concat(XS.map(k => 'x:' + hName(k))), rows).replace(/^﻿/, ''); };
    draw();
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '#i-pick', async () => {
      const f = await pickFile('.csv,text/csv'); if (!f) return;
      const text = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).replace(/^﻿/, '')); fr.readAsText(f); });
      grid = parseCsv(text); fname = f.name; res = null; map = {}; xs = []; xrem = [];
      const heads = grid[0].map(normH); IMP_TARGET.forEach(t => { map[t[0]] = heads.findIndex(h => t[2].indexOf(h) >= 0); });
      draw();
    });
    el.addEventListener('change', e => { const k = e.target.dataset.m; if (k) { map[k] = +e.target.value; res = null; draw(); } });
    on(el, 'click', '[data-xdel]', b => { snap(); const k = b.dataset.xdel; xs = xs.filter(x => x !== k); if (xrem.indexOf(k) < 0) xrem.push(k); res = null; draw(); });
    on(el, 'click', '[data-xadd]', b => { snap(); const k = b.dataset.xadd; xrem = xrem.filter(x => x !== k); if (xs.indexOf(k) < 0) xs.push(k); res = null; draw(); });
    xDnd(el, (from, to) => { snap(); xs = xMove(xs, from, to); res = null; draw(); });
    xKey(el, () => { const h = hist.pop(); if (!h) return false; xs = h[0]; xrem = h[1]; res = null; draw(); return true; });
    on(el, 'click', '#i-check', b => busy(b, async () => { res = await api('emp.import', { csv: build(), commit: false }); draw(); }));
    on(el, 'click', '#i-go', b => busy(b, async () => {
      const chk = await api('emp.import', { csv: build(), commit: false });
      if (chk.errors.length && !await confirmDlg('Ada baris bermasalah', chk.errors.length + ' baris akan dilewati, ' + chk.valid + ' baris valid diimpor. Lanjutkan?', 'Impor yang valid')) { res = chk; draw(); return; }
      if (!chk.valid) { res = chk; draw(); toast('Tidak ada baris valid untuk diimpor.', 'err'); return; }
      const r = await api('emp.import', { csv: build(), commit: true }); toast((r.inserted || chk.valid) + ' karyawan diimpor.' + (r.sheet && !r.sheet.ok ? ' ' + r.sheet.pesan : ''), r.sheet && !r.sheet.ok ? 'err' : 'ok'); go('emp');
    }));
  }
};

/* ============================ AUDIT LOG & RIWAYAT SINKRONISASI ============================ */
VIEWS.audit = {
  shell: 'd',
  async render(el, p) {
    const st = { q: '', kat: (p && p.kat) || '', page: 1, pageSize: 12 };
    const lp = listPage(el, 'audit.list', st, r => {
      const s = r.stats;
      return dHead('Audit Log & Riwayat Sinkronisasi', 'Rekam jejak aktivitas dan sinkronisasi Google Sheets · Tab <span class="mono">Audit_Log</span>', '<button class="btn sm" id="u-csv">' + ic('download') + 'Ekspor Log CSV</button><button class="btn primary sm" id="u-sync">' + ic('refresh') + 'Sinkronkan Ulang</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Aktivitas Hari Ini', s.hariIni, 'Tercatat', '<span class="chip mint">Terekam</span>') + dStat('Sinkronisasi Terakhir', s.sinkronTerakhir ? esc(s.sinkronTerakhir.slice(11, 16)) : '—', s.sinkronTerakhir ? esc(fmtDate(s.sinkronTerakhir)) : 'Belum pernah', '<span class="chip mint">Berhasil</span>') + dStat('Perubahan Data Sensitif', s.sensitif, 'Gaji, peran, pengaturan', '<span class="chip amber">Terpantau</span>', 'a') + dStat('Gagal / Ditolak', s.gagal, 'Hari ini', s.gagal ? '<span class="chip red">Cek</span>' : '<span class="chip mint">Aman</span>') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari pelaku, modul, atau aksi...') + '<div class="pills">' + [['', 'Semua'], ['sync', 'Sinkronisasi Sheet'], ['approve', 'Persetujuan & Pengajuan'], ['pay', 'Payroll & Pengaturan']].map(k => '<button class="pill ' + (st.kat === k[0] ? 'on' : '') + '" data-k="' + k[0] + '">' + k[1] + '</button>').join('') + '</div></div>' +
        tblWrap([['Waktu'], ['Pelaku'], ['Aksi'], ['Objek'], ['Detail Perubahan'], ['Status']], r.items.map(a => '<tr><td class="mono" style="white-space:nowrap;font-size:12px">' + esc(a.waktu.slice(11, 19)) + '<div class="muted">' + esc(fmtDate(a.waktu)) + '</div></td><td style="font-size:12.5px">' + esc(a.pengguna) + '</td><td><b>' + esc(a.aksi) + '</b></td><td>' + esc(a.objek) + (a.id_objek ? '<div class="muted mono" style="font-size:11px">' + esc(a.id_objek) + '</div>' : '') + '</td><td style="max-width:260px;font-size:12px">' + (a.nilai_lama || a.nilai_baru ? '<span class="muted">' + esc(String(a.nilai_lama || '').slice(0, 70)) + '</span>' + (a.nilai_lama && a.nilai_baru ? ' → ' : '') + esc(String(a.nilai_baru || '').slice(0, 70)) : '—') + '</td><td>' + chipS(a.status) + '</td></tr>').join('') || emptyRow(6, 'Belum ada catatan.'), pagerHtml(r.page, r.pageSize, r.total, 'catatan'));
    });
    await lp.load();
    on(el, 'click', '[data-k]', b => { st.kat = b.dataset.k; st.page = 1; lp.safe(); });
    on(el, 'click', '#u-sync', b => busy(b, async () => { const r = await api('emp.sync'); toast(r.pesan, 'ok'); lp.safe(); }));
    on(el, 'click', '#u-csv', b => busy(b, async () => { const r = await api('audit.list', { kat: st.kat, q: st.q, pageSize: 100, page: 1 }); exportCsv('Audit_Log', ['Waktu', 'Pelaku', 'Aksi', 'Objek', 'ID', 'Lama', 'Baru', 'Status'], r.items.map(a => [a.waktu, a.pengguna, a.aksi, a.objek, a.id_objek, a.nilai_lama, a.nilai_baru, a.status])); }));
  }
};

