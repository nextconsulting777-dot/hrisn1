/* =====================================================================
 * JS_Fitur — Piutang Karyawan, Jenis Cuti, Tarif Lembur, Izin Terlambat & Pulang Cepat, Face Recognition (admin).
 * ===================================================================== */

/* ============================ PIUTANG KARYAWAN ============================ */
const PT_CHIP = s => s === 'Aktif' ? 'amber' : s === 'Lunas' ? 'mint' : '';
VIEWS.piutang = {
  shell: 'd',
  async render(el) {
    const st = { filter: 'aktif', q: '', page: 1 };
    const lp = listPage(el, 'pt.list', st, r => {
      const s = r.stats, c = r.counts;
      const rows = r.items.map(x => {
        const pct = x.pokok ? Math.min(100, Math.round(x.terbayar / x.pokok * 100)) : 0;
        return '<tr><td><span class="mono" style="font-size:12px">' + esc(x.nomor) + '</span><div><b>' + esc(x.nama) + '</b> <span class="muted mono" style="font-size:11px">' + esc(x.nik) + '</span></div></td>' +
          '<td>' + esc(x.jenis) + '<div class="muted" style="font-size:11.5px">' + fmtDate(x.tgl) + '</div></td><td class="mono r">' + rp(x.pokok) + '</td>' +
          '<td style="min-width:130px"><div class="prog"><i style="width:' + pct + '%"></i></div><div class="muted" style="font-size:11.5px;margin-top:3px">' + pct + '% · ' + rp(x.terbayar) + '</div></td>' +
          '<td class="mono r"><b>' + rp(x.saldo) + '</b></td><td class="mono r">' + rp(x.cicilan) + '<div class="muted" style="font-size:11px">' + (x.auto ? 'potong gaji' : 'manual') + ' · ' + x.tenor + 'x</div></td>' +
          '<td><span class="chip ' + PT_CHIP(x.status) + '">' + esc(x.status) + '</span></td>' +
          '<td class="r"><button class="iconbtn" data-det="' + esc(x.id) + '" aria-label="Detail">' + ic('eye', 'sm') + '</button></td></tr>';
      }).join('');
      return dHead('Piutang Karyawan', 'Kasbon dan pinjaman karyawan; cicilan otomatis dipotong dari gaji saat payroll disetujui',
        '<button class="btn sm" data-go="pay">' + ic('wallet') + 'Payroll</button><button class="btn sm" data-go="rpt">' + ic('download') + 'Laporan Gaji</button><button class="btn sm" id="pt-csv">' + ic('sheet') + 'Ekspor CSV</button><button class="btn primary sm" id="pt-new">' + ic('plus', 'sm') + 'Catat Piutang</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Total Sisa Piutang', rp(s.saldo), s.aktif + ' piutang aktif', '<span class="chip amber">Belum lunas</span>', 'a') + dStat('Karyawan Berhutang', s.debitur, 'Piutang berstatus aktif') +
        dStat('Potongan Gaji Bulan Ini', rp(s.cicilanBulan), 'Cicilan otomatis periode berjalan', '', 'g') + dStat('Total Terbayar', rp(s.terbayar), 'Seluruh riwayat') + '</div>' +
        '<div class="toolbar">' + filterChips([['aktif', 'Aktif', c.aktif], ['lunas', 'Lunas', c.lunas], ['batal', 'Batal', c.batal], ['semua', 'Semua', c.semua]], st.filter) + searchBox(st.q, 'Cari nama, NIK, atau nomor...') + '</div>' +
        tblWrap([['Nomor & Karyawan'], ['Jenis'], ['Pokok', 'r'], ['Progres'], ['Sisa', 'r'], ['Cicilan', 'r'], ['Status'], ['', 'r']], rows || emptyRow(8, 'Belum ada piutang.'), pagerHtml(r.page, r.pageSize, r.total, 'piutang'));
    });
    await lp.load();
    const form = async (cur) => {
      const m = await apiRetry('pt.meta', {}); const c0 = cur || {};
      const body = (cur ? '<div class="muted" style="margin-bottom:10px">' + esc(cur.nama) + ' · ' + esc(cur.nomor) + '</div>' : fldHtml('pf-e', 'Karyawan', sel('pf-e', [['', '— Pilih karyawan —']].concat(m.employees.map(e => [e.id, e.nama + ' (' + e.nik + ')'])), ''))) +
        '<div class="fgrid">' + (cur ? '' : fldHtml('pf-j', 'Jenis', sel('pf-j', m.jenis.map(j => [j, j]), 'Kasbon'))) + fldHtml('pf-t', 'Tanggal Pencairan', inp('pf-t', c0.tgl || m.today, 'date', cur ? 'disabled' : '')) + '</div>' +
        '<div class="fgrid">' + fldHtml('pf-p', 'Jumlah Piutang (Rp)', inp('pf-p', c0.pokok || '', 'number', 'min="1000" step="1000"' + (cur && cur.terbayar ? ' disabled' : ''))) + fldHtml('pf-n', 'Tenor (bulan)', inp('pf-n', c0.tenor || 3, 'number', 'min="1" max="60"')) + '</div>' +
        '<div class="fgrid">' + fldHtml('pf-c', 'Cicilan / Bulan (Rp)', inp('pf-c', c0.cicilan || '', 'number', 'min="1" placeholder="otomatis"'), 'Kosongkan untuk dibagi rata sesuai tenor.') + fldHtml('pf-m', 'Mulai Dipotong (periode)', inp('pf-m', c0.mulai || m.mulai, 'month')) + '</div>' +
        '<label class="check" style="margin:4px 0 12px"><input type="checkbox" id="pf-a"' + (cur ? (c0.auto ? ' checked' : '') : ' checked') + '> Potong otomatis dari gaji tiap payroll</label>' +
        fldHtml('pf-k', 'Keterangan', '<textarea class="in" id="pf-k" maxlength="300" placeholder="Tujuan / catatan">' + esc(c0.keterangan || '') + '</textarea>');
      modal({ title: cur ? 'Ubah Piutang' : 'Catat Piutang Karyawan', body, actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async mm => {
        try { await api('pt.save', { id: cur && cur.id, karyawan_id: val('pf-e', mm.el), jenis: val('pf-j', mm.el) || (cur && cur.jenis), pokok: val('pf-p', mm.el) || (cur && cur.pokok), tenor: val('pf-n', mm.el), cicilan: val('pf-c', mm.el), mulai: val('pf-m', mm.el), tgl: val('pf-t', mm.el) || (cur && cur.tgl), auto: $('#pf-a', mm.el).checked, keterangan: val('pf-k', mm.el) }); toast('Piutang tersimpan.', 'ok'); lp.safe(); return true; }
        catch (e) { toast(e.message, 'err'); return false; } } }] });
    };
    const detail = async id => {
      const d = await api('pt.get', { id });
      const body = '<div class="fgrid"><div><div class="muted" style="font-size:11px">Karyawan</div><b>' + esc(d.nama) + '</b></div><div><div class="muted" style="font-size:11px">Status</div><span class="chip ' + PT_CHIP(d.status) + '">' + esc(d.status) + '</span></div>' +
        '<div><div class="muted" style="font-size:11px">Pokok</div><b class="mono">' + rp(d.pokok) + '</b></div><div><div class="muted" style="font-size:11px">Sisa</div><b class="mono">' + rp(d.saldo) + '</b></div>' +
        '<div><div class="muted" style="font-size:11px">Cicilan</div><b class="mono">' + rp(d.cicilan) + '</b> <span class="muted">× ' + d.tenor + ' · ' + (d.auto ? 'potong gaji mulai ' + esc(Util_label(d.mulai)) : 'manual') + '</span></div><div><div class="muted" style="font-size:11px">Pencairan</div><b>' + fmtDate(d.tgl) + '</b> · ' + esc(d.jenis) + '</div></div>' +
        (d.keterangan ? '<div class="muted" style="margin:10px 0;font-size:12.5px">' + esc(d.keterangan) + '</div>' : '') +
        '<h3 class="h-title" style="margin:14px 0 6px">Riwayat Pembayaran</h3>' + (d.riwayat.length ? d.riwayat.map(b => '<div class="sline"><span>' + fmtDate(b.tgl) + ' · <span class="chip ' + (b.sumber === 'Payroll' ? 'blue' : '') + '">' + esc(b.sumber) + '</span>' + (b.catatan ? ' <span class="muted">' + esc(b.catatan) + '</span>' : '') + '</span><span class="mono">' + rp(b.jumlah) + '</span></div>').join('') : '<div class="empty">Belum ada pembayaran.</div>');
      const acts = [{ label: 'Tutup', onClick: () => true }];
      if (d.status === 'Aktif') {
        acts.push({ label: 'Ubah', close: true, onClick: () => { form(d); return true; } });
        if (!d.terbayar) acts.push({ label: 'Batalkan', cls: 'danger', onClick: async () => { if (!await confirmDlg('Batalkan piutang?', 'Piutang ' + esc(d.nomor) + ' ditandai dibatalkan dan tidak lagi dipotong dari gaji.', 'Batalkan', true)) return false; try { await api('pt.cancel', { id }); toast('Piutang dibatalkan.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } });
        acts.push({ label: 'Catat Pembayaran', cls: 'primary', onClick: () => { payForm(d); return true; } });
      }
      modal({ title: d.nomor, sub: 'Detail piutang karyawan', body, wide: true, actions: acts });
    };
    const payForm = d => modal({ title: 'Catat Pembayaran', sub: d.nama + ' · sisa ' + rp(d.saldo), body: '<div class="fgrid">' + fldHtml('py-j', 'Jumlah (Rp)', inp('py-j', Math.min(d.cicilan, d.saldo), 'number', 'min="1" max="' + d.saldo + '"')) + fldHtml('py-t', 'Tanggal', inp('py-t', new Date().toISOString().slice(0, 10), 'date')) + '</div>' + fldHtml('py-c', 'Catatan', inp('py-c', '', 'text', 'maxlength="200" placeholder="Mis. setor tunai"')),
      actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async mm => { try { const r = await api('pt.pay', { id: d.id, jumlah: val('py-j', mm.el), tgl: val('py-t', mm.el), catatan: val('py-c', mm.el) }); toast(r.status === 'Lunas' ? 'Piutang lunas.' : 'Pembayaran dicatat.', 'ok'); lp.safe(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    on(el, 'click', '#pt-new', () => form(null).catch(e => toast(e.message, 'err')));
    on(el, 'click', '[data-det]', b => detail(b.dataset.det).catch(e => toast(e.message, 'err')));
    on(el, 'click', '#pt-csv', b => busy(b, async () => { const r = await api('pt.list', { filter: 'semua', pageSize: 500 }); exportCsv('Piutang_Karyawan', ['Nomor', 'NIK', 'Nama', 'Jenis', 'Tanggal', 'Pokok', 'Terbayar', 'Sisa', 'Cicilan', 'Status'], r.items.map(x => [x.nomor, x.nik, x.nama, x.jenis, x.tgl, x.pokok, x.terbayar, x.saldo, x.cicilan, x.status])); }));
  }
};

/* ============================ JENIS CUTI & IZIN ============================ */
VIEWS.jenisCuti = {
  shell: 'd',
  async render(el) {
    const KAT = { cuti: 'Cuti', izin: 'Izin', sakit: 'Sakit' };
    const draw = async () => {
      const r = await apiRetry('jc.list', {});
      const rows = r.items.map(j => '<tr' + (j.aktif ? '' : ' style="opacity:.6"') + '><td><b>' + esc(j.nama) + '</b></td><td><span class="chip ' + (j.kategori === 'cuti' ? 'mint' : j.kategori === 'sakit' ? 'amber' : 'blue') + '">' + KAT[j.kategori] + '</span></td>' +
        '<td class="mono r">' + (j.kuota_default || '—') + '</td><td>' + (j.potong_saldo ? '<span class="chip mint">Potong saldo</span> ' : '') + (j.wajib_lampiran ? '<span class="chip">Lampiran wajib</span> ' : '') + (j.pakai_jam ? '<span class="chip blue">Per jam</span> ' : '') + (j.potong_gaji ? '<span class="chip amber">Potong gaji</span>' : '') + '</td>' +
        '<td class="mono r">' + j.dipakai + '</td><td>' + (j.aktif ? '<span class="chip mint">Aktif</span>' : '<span class="chip">Nonaktif</span>') + '</td>' +
        '<td class="r"><button class="iconbtn" data-ed="' + esc(j.id) + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button></td></tr>').join('');
      el.innerHTML = dHead('Jenis Cuti & Izin', 'Atur jenis cuti, izin, dan sakit yang dapat diajukan karyawan beserta kuota dan aturannya', '<button class="btn sm" data-go="quota">' + ic('sliders') + 'Kuota Cuti Tahunan</button><button class="btn primary sm" id="jc-new">' + ic('plus', 'sm') + 'Tambah Jenis</button>') +
        tblWrap([['Nama Jenis'], ['Kategori'], ['Kuota (hari)', 'r'], ['Aturan'], ['Dipakai', 'r'], ['Status'], ['', 'r']], rows || emptyRow(7));
      cache = r.items;
    };
    let cache = [];
    const form = cur => {
      const c = cur || { nama: '', kategori: 'cuti', kuota_default: 0, potong_saldo: false, wajib_lampiran: false, pakai_jam: false, aktif: true };
      const chk = (id, t, on_, h) => '<label class="check" style="margin:6px 0"><input type="checkbox" id="' + id + '"' + (on_ ? ' checked' : '') + '><span>' + t + (h ? '<br><span class="muted" style="font-size:11.5px">' + h + '</span>' : '') + '</span></label>';
      modal({ title: cur ? 'Ubah Jenis' : 'Tambah Jenis Cuti / Izin', body: fldHtml('jc-n', 'Nama', inp('jc-n', c.nama, 'text', 'maxlength="60"')) +
        '<div class="fgrid">' + fldHtml('jc-k', 'Kategori', sel('jc-k', [['cuti', 'Cuti'], ['izin', 'Izin'], ['sakit', 'Sakit']], c.kategori)) + fldHtml('jc-q', 'Kuota Bawaan (hari)', inp('jc-q', c.kuota_default, 'number', 'min="0" max="365"')) + '</div>' +
        chk('jc-ps', 'Memotong saldo cuti tahunan', c.potong_saldo, 'Hanya satu jenis (Cuti Tahunan). Diatur lewat Kuota Cuti Tahunan.') + chk('jc-wl', 'Wajib lampiran', c.wajib_lampiran, 'Mis. surat dokter / dokumen pendukung') + chk('jc-pj', 'Berdasarkan jam (bukan hari)', c.pakai_jam, 'Untuk izin datang terlambat / pulang lebih cepat') + chk('jc-pg', 'Potong gaji (hari tidak dibayar)', c.potong_gaji, 'Untuk izin tidak masuk tanpa upah') + chk('jc-ak', 'Aktif', c.aktif),
        actions: [{ label: 'Batal', onClick: () => true }].concat(cur && !cur.dipakai && !cur.potong_saldo ? [{ label: 'Hapus', cls: 'danger', onClick: async () => { if (!await confirmDlg('Hapus jenis?', esc(cur.nama) + ' akan dihapus permanen.', 'Hapus', true)) return false; try { await api('jc.delete', { id: cur.id }); toast('Jenis dihapus.', 'ok'); draw(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] : []).concat([{ label: 'Simpan', cls: 'primary', latar: true, onClick: async mm => {
          try { await api('jc.save', { id: cur && cur.id, nama: val('jc-n', mm.el), kategori: val('jc-k', mm.el), kuota_default: val('jc-q', mm.el), potong_saldo: $('#jc-ps', mm.el).checked, wajib_lampiran: $('#jc-wl', mm.el).checked, pakai_jam: $('#jc-pj', mm.el).checked, potong_gaji: $('#jc-pg', mm.el).checked, aktif: $('#jc-ak', mm.el).checked }); toast('Tersimpan.', 'ok'); draw(); return true; }
          catch (e) { toast(e.message, 'err'); return false; } } }]) });
    };
    el.innerHTML = loadingHtml(5); await draw();
    on(el, 'click', '#jc-new', () => form(null));
    on(el, 'click', '[data-ed]', b => form(cache.find(x => x.id === b.dataset.ed)));
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
  }
};

/* ============================ TARIF LEMBUR & HARI KERJA (per jenis karyawan) ============================ */
VIEWS.tarifLembur = {
  shell: 'd',
  async render(el) {
    const t = await apiRetry('tl.get', {});
    let jl = JSON.parse(JSON.stringify(t.akanDatang || t.saatIni));
    const F = [['kerja_1', 'Hari kerja jam ke-1 (×)'], ['kerja_2', 'Hari kerja jam ke-2+ (×)'], ['libur_8', 'Libur jam 1–8 (×)'], ['libur_9', 'Libur jam ke-9 (×)'], ['libur_10', 'Libur jam ke-10+ (×)']];
    const sim = j => { const uj = 5000000 / (j.pembagi || 173); return { k: (1 * j.kerja_1 + 2 * j.kerja_2) * uj, l: (8 * j.libur_8 + j.libur_9 + j.libur_10) * uj, uj }; };
    const readDom = () => { $$('.jp', el).forEach((c, i) => { const g = k => c.querySelector('[data-k="' + k + '"]').value; jl[i] = { nama: g('nama').trim(), hari_kerja: +g('hari_kerja') || 0, pembagi: +g('pembagi'), kerja_1: +g('kerja_1'), kerja_2: +g('kerja_2'), libur_8: +g('libur_8'), libur_9: +g('libur_9'), libur_10: +g('libur_10') }; }); };
    const draw = () => {
      el.innerHTML = backLink('pay', 'Kembali ke Payroll') + dHead('Tarif Lembur & Hari Kerja', 'Atur per jenis karyawan (mis. Staff, Pekerja Harian Lepas): jumlah hari kerja per bulan dan tarif lembur', '<button class="btn sm" data-go="lembur">' + ic('clock') + 'Pengajuan Lembur</button><button class="btn sm" id="jp-add">' + ic('plus', 'sm') + 'Tambah Jenis</button>') +
        '<div class="banner" style="margin-bottom:14px">' + ic('calendar') + '<span>Hari kerja <b>0 = otomatis</b> dari kalender (' + t.hariKalender + ' hari bulan ini). Isi angka tetap bila perhitungan gaji/absensi memakai hari kerja tetap, mis. Staff 25 hari, Pekerja Harian Lepas 26 hari.</span></div>' +
        '<div class="col" style="gap:14px">' + jl.map((j, i) => { const s = sim(j), n = t.dipakai[j.nama] || 0;
          return '<div class="card jp"><div class="row between" style="margin-bottom:10px;gap:10px;flex-wrap:wrap"><div class="row" style="gap:10px;flex:1;min-width:220px"><div style="flex:1;max-width:320px"><label class="f">Nama Jenis Karyawan</label><input class="in" data-k="nama" value="' + esc(j.nama) + '" maxlength="40"></div>' + (i === 0 ? '<span class="chip mint">Bawaan</span>' : '') + (n ? '<span class="muted" style="font-size:12px">' + n + ' karyawan aktif</span>' : '') + '</div>' + (jl.length > 1 && !n ? '<button class="btn sm danger" data-del="' + i + '">Hapus</button>' : '') + '</div>' +
            '<div class="fgrid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="field"><label class="f">Hari kerja / bulan</label><input class="in" type="number" min="0" max="31" data-k="hari_kerja" value="' + j.hari_kerja + '"></div><div class="field"><label class="f">Pembagi upah/jam</label><input class="in" type="number" min="100" max="250" data-k="pembagi" value="' + j.pembagi + '"></div>' +
            F.map(f => '<div class="field"><label class="f">' + f[1] + '</label><input class="in" type="number" step="0.5" min="1" max="10" data-k="' + f[0] + '" value="' + j[f[0]] + '"></div>').join('') + '</div>' +
            '<div class="muted ex" style="font-size:12px;margin-top:8px">Contoh gaji ' + rp(5000000) + ': upah/jam ' + rp(s.uj) + ' · lembur 3 jam kerja ' + rp(s.k) + ' · 10 jam libur ' + rp(s.l) + '</div></div>'; }).join('') + '</div>' +
        '<div class="card" style="margin-top:14px"><div class="row between" style="gap:12px;flex-wrap:wrap"><div class="field" style="margin:0"><label class="f" for="jp-b">Berlaku mulai periode</label><input class="in" id="jp-b" type="month" value="' + esc(t.berlakuBerikut.slice(0, 7)) + '" min="' + esc(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7)) + '"></div><button class="btn primary" id="jp-save">Simpan Pengaturan</button></div>' +
        (t.akanDatang ? '<div class="muted" style="margin-top:10px;font-size:12px">Pengaturan baru terjadwal mulai ' + esc(fmtDate(t.berlakuBerikut)) + '.</div>' : '') + '</div>';
    };
    draw();
    on(el, 'click', '[data-go]', b => go(b.dataset.go));
    on(el, 'click', '#jp-add', () => { readDom(); jl.push({ nama: '', hari_kerja: 0, pembagi: jl[0].pembagi, kerja_1: jl[0].kerja_1, kerja_2: jl[0].kerja_2, libur_8: jl[0].libur_8, libur_9: jl[0].libur_9, libur_10: jl[0].libur_10 }); draw(); const c = $$('.jp', el); c[c.length - 1].querySelector('[data-k="nama"]').focus(); });
    on(el, 'click', '[data-del]', b => { readDom(); jl.splice(+b.dataset.del, 1); draw(); });
    el.addEventListener('input', e => { if (!e.target.closest('.jp')) return; readDom(); $$('.jp', el).forEach((c, i) => { const s = sim(jl[i]); c.querySelector('.ex').textContent = 'Contoh gaji ' + rp(5000000) + ': upah/jam ' + rp(s.uj) + ' · lembur 3 jam kerja ' + rp(s.k) + ' · 10 jam libur ' + rp(s.l); }); });
    on(el, 'click', '#jp-save', b => { readDom(); const p = { jenis: JSON.parse(JSON.stringify(jl)), berlaku: val('jp-b') }; kirim(() => api('tl.save', p), { btn: b, ok: r => toast('Tersimpan, berlaku mulai ' + fmtDate(r.berlaku_dari) + '.', 'ok') }); });
  }
};

/* ============================ IZIN TERLAMBAT & PULANG CEPAT ============================ */
VIEWS.izinJam = {
  shell: 'd',
  async render(el, p) {
    const st = { tipe: 'cuti', jam: true, status: (p && p.status) || 'semua', filter: (p && p.status) || 'semua', q: '', jenis: '', periode: new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 7), page: 1 };
    const lp = listPage(el, 'lv.all', st, r => {
      const c = r.counts;
      return dHead('Izin Terlambat & Pulang Cepat', 'Izin datang terlambat dan pulang lebih awal periode ' + esc(r.periode) + ' · izin terlambat yang disetujui tidak dipotong di payroll',
        '<input class="in" type="month" data-st="periode" value="' + esc(r.periode) + '" style="width:auto"><button class="btn sm" data-go="jenisCuti">' + ic('sliders') + 'Atur Jenis</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Menunggu Persetujuan', r.stats.menunggu, 'Perlu ditinjau', '<span class="chip amber">Perlu Tinjau</span>', 'a') + dStat('Disetujui Bulan Ini', c.Disetujui, 'Terlambat & pulang cepat') + dStat('Ditolak', c.Ditolak, 'Periode ini') + dStat('Total Pengajuan', c.semua, 'Periode ini') + '</div>' +
        '<div class="toolbar">' + searchBox(st.q, 'Cari nama karyawan atau NIK...') + '<select class="in" data-st="jenis" style="width:auto"><option value="">Semua Jenis</option>' + r.jenisOptions.map(j => '<option value="' + j.id + '"' + (st.jenis === j.id ? ' selected' : '') + '>' + esc(j.nama) + '</option>').join('') + '</select>' +
        filterChips([['semua', 'Semua', c.semua], ['Menunggu', 'Menunggu', c.Menunggu], ['Disetujui', 'Disetujui', c.Disetujui], ['Ditolak', 'Ditolak', c.Ditolak]], st.filter) + '</div>' + approvalTable(r, st, false);
    });
    await lp.load(); bindApproval(el, () => lp.safe());
  }
};

/* ============================ FACE RECOGNITION (ADMIN) ============================ */
VIEWS.faceAdmin = {
  shell: 'd',
  async render(el) {
    const st = { q: '', f: 'semua' };
    const r = await apiRetry('fa.list', {}); const isSuper = S.boot.user.isSuper;
    const draw = () => {
      const q = st.q.toLowerCase(), rows = r.items.filter(x => (st.f === 'semua' || (st.f === 'sudah') === x.terdaftar) && (!q || (x.nama + ' ' + x.nik).toLowerCase().indexOf(q) >= 0));
      ($('#fa-body', el)||NUL).innerHTML = tblWrap([['Karyawan'], ['Status Wajah'], ['Sampel', 'r'], ['Diperbarui'], ['', 'r']], rows.map(x => '<tr><td>' + personCell(x) + '</td><td>' + (x.terdaftar ? '<span class="chip mint">Terdaftar</span>' : '<span class="chip amber">Belum</span>') + '</td><td class="mono r">' + (x.jumlah || '—') + '</td><td class="muted">' + (x.diperbarui ? fmtStamp(x.diperbarui) : '—') + '</td><td class="r">' + (x.terdaftar ? '<button class="btn sm" data-fv="' + esc(x.id) + '">Lihat</button> <button class="btn sm" data-rs="' + esc(x.id) + '">Reset</button>' : '') + '</td></tr>').join('') || emptyRow(5, 'Tidak ada karyawan.'));
    };
    el.innerHTML = dHead('Face Recognition', 'Verifikasi wajah saat absen. Karyawan mendaftarkan wajahnya sendiri dari menu Profil', '') +
      (r.tersedia ? '' : '<div class="banner" style="margin-bottom:14px">' + ic('shield') + '<span>Fitur pengenalan wajah tidak termasuk dalam paket lisensi Anda.</span></div>') +
      '<div class="grid4" style="margin-bottom:16px">' + dStat('Status Verifikasi', r.aktif ? 'Aktif' : 'Nonaktif', r.aktif ? 'Wajib saat absen' : 'Absen tanpa verifikasi wajah', '<span class="chip ' + (r.aktif ? 'mint' : '') + '">' + (r.aktif ? 'Berjalan' : 'Mati') + '</span>') + dStat('Wajah Terdaftar', r.terdaftar + ' / ' + r.total, 'Karyawan aktif', '', 'g') + dStat('Belum Mendaftar', r.total - r.terdaftar, 'Perlu mendaftar di Profil', '', 'a') + dStat('Ketelitian', String(r.batas), 'Makin kecil makin ketat') + '</div>' +
      (isSuper && r.tersedia ? '<div class="card" style="margin-bottom:16px"><div class="row between" style="flex-wrap:wrap;gap:12px"><label class="check"><input type="checkbox" id="fa-on"' + (r.aktif ? ' checked' : '') + '><span><b>Wajib verifikasi wajah saat absen</b><br></span></label>' +
        '<div class="row" style="gap:8px"><select class="in" id="fa-thr" style="width:auto">' + [['0.45', 'Ketat (0.45)'], ['0.5', 'Seimbang (0.5)'], ['0.55', 'Longgar (0.55)']].map(o => '<option value="' + o[0] + '"' + (String(r.batas) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><button class="btn primary sm" id="fa-save">Simpan</button></div></div></div>' : '') +
      '<div class="toolbar">' + searchBox('', 'Cari nama atau NIK...') + '<div class="pills">' + [['semua', 'Semua'], ['sudah', 'Terdaftar'], ['belum', 'Belum']].map(f => '<button class="pill' + (f[0] === 'semua' ? ' on' : '') + '" data-ff="' + f[0] + '">' + f[1] + '</button>').join('') + '</div></div><div id="fa-body"></div>';
    draw();
    el.addEventListener('input', e => { if (e.target.id === 'q') { st.q = e.target.value; draw(); } });
    on(el, 'click', '[data-ff]', b => { st.f = b.dataset.ff; $$('[data-ff]', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    on(el, 'click', '[data-fv]', b => { const x = r.items.find(i => i.id === b.dataset.fv); faceViewDlg(x.id, x.nama); });
    on(el, 'click', '[data-rs]', async b => { const x = r.items.find(i => i.id === b.dataset.rs); if (!await confirmDlg('Reset data wajah?', 'Data wajah ' + esc(x.nama) + ' dihapus; karyawan harus mendaftar ulang.', 'Reset', true)) return; busy(b, async () => { await api('face.reset', { id: x.id }); toast('Data wajah direset.', 'ok'); go('faceAdmin'); }); });
    on(el, 'click', '#fa-save', b => { const p = { aktif: $('#fa-on').checked, batas: +$('#fa-thr').value }; kirim(() => api('fa.save', p), { btn: b, msg: 'Pengaturan wajah disimpan.' }); });
  }
};

/* ============================ TRAINING (ADMIN) ============================ */
const TR_CHIP = s => ({ Dijadwalkan: 'blue', Berlangsung: 'amber', Selesai: 'mint', Dibatalkan: 'red' }[s] || '');
const PS_CHIP = s => ({ Terdaftar: 'blue', Hadir: 'amber', Lulus: 'mint', 'Tidak Lulus': 'red', 'Tidak Hadir': 'red' }[s] || '');
const trRange = (a, b) => fmtDate(a) + (b && b !== a ? ' – ' + fmtDate(b) : '');
VIEWS.training = {
  shell: 'd',
  async render(el) {
    const st = { filter: 'semua', q: '', page: 1 };
    const lp = listPage(el, 'tr.list', st, r => {
      const s = r.stats, c = r.counts;
      const rows = r.items.map(x => '<tr><td><b>' + esc(x.judul) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.kategori) + (x.penyelenggara ? ' · ' + esc(x.penyelenggara) : '') + '</div></td>' +
        '<td>' + esc(trRange(x.mulai, x.selesai)) + '<div class="muted" style="font-size:11.5px">' + esc(x.lokasi || '—') + '</div></td>' +
        '<td class="mono">' + x.peserta + ' orang<div class="muted" style="font-size:11px">' + x.lulus + ' lulus</div></td><td class="mono r">' + (x.biaya ? rp(x.biaya) : 'Gratis') + '</td>' +
        '<td><span class="chip ' + TR_CHIP(x.status) + '">' + esc(x.status) + '</span></td><td class="r"><button class="iconbtn" data-det="' + esc(x.id) + '" aria-label="Detail">' + ic('eye', 'sm') + '</button></td></tr>').join('');
      return dHead('Training & Pelatihan', 'Jadwalkan training, daftarkan peserta, catat kehadiran, nilai, dan sertifikat. Karyawan melihat training miliknya di tampilan karyawan.',
        '<button class="btn primary sm" id="tr-new">' + ic('plus') + 'Training Baru</button>') +
        '<div class="grid4" style="margin-bottom:16px">' + dStat('Total Training', s.total, 'Seluruh jadwal') + dStat('Akan / Sedang Berjalan', s.aktif, 'Dijadwalkan & berlangsung') + dStat('Total Peserta', s.peserta, s.lulus + ' dinyatakan lulus', '', 'g') + dStat('Perkiraan Biaya', rp(s.biaya), 'Biaya × peserta') + '</div>' +
        '<div class="toolbar">' + filterChips([['semua', 'Semua', c.semua], ['dijadwalkan', 'Dijadwalkan', c.dijadwalkan], ['berlangsung', 'Berlangsung', c.berlangsung], ['selesai', 'Selesai', c.selesai], ['dibatalkan', 'Dibatalkan', c.dibatalkan]], st.filter) + searchBox(st.q, 'Cari judul, penyelenggara, kategori...') + '</div>' +
        tblWrap([['Training'], ['Jadwal'], ['Peserta'], ['Biaya', 'r'], ['Status'], ['', 'r']], rows || emptyRow(6, 'Belum ada training.'), pagerHtml(r.page, r.pageSize, r.total, 'training'));
    });
    await lp.load();
    const form = async cur => {
      const m = await apiRetry('tr.meta', {}); const c0 = cur || {}; const chosen = {}; ((cur && cur.peserta_list) || []).forEach(x => { chosen[x.karyawan_id] = 1; });
      const body = fldHtml('tf-j', 'Judul Training', inp('tf-j', c0.judul || '', 'text', 'maxlength="160"')) +
        '<div class="fgrid">' + fldHtml('tf-k', 'Kategori', sel('tf-k', m.kategori.map(k => [k, k]), c0.kategori || 'Teknis')) + fldHtml('tf-p', 'Penyelenggara', inp('tf-p', c0.penyelenggara || '', 'text', 'maxlength="120"')) + '</div>' +
        '<div class="fgrid">' + fldHtml('tf-m', 'Mulai', inp('tf-m', c0.mulai || m.today, 'date')) + fldHtml('tf-s', 'Selesai', inp('tf-s', c0.selesai || c0.mulai || m.today, 'date')) + '</div>' +
        '<div class="fgrid">' + fldHtml('tf-l', 'Lokasi', inp('tf-l', c0.lokasi || '', 'text', 'maxlength="120"')) + fldHtml('tf-b', 'Biaya per Peserta (Rp)', inp('tf-b', c0.biaya || 0, 'number', 'min="0" step="1000"')) + '</div>' +
        fldHtml('tf-d', 'Keterangan', '<textarea class="in" id="tf-d" maxlength="400">' + esc(c0.keterangan || '') + '</textarea>') +
        '<div class="field"><label class="f">Peserta <span class="muted" id="tf-cnt"></span></label><input class="in" id="tf-q" placeholder="Cari karyawan..." style="margin-bottom:6px"><div id="tf-list" style="max-height:200px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">' +
        m.employees.map(e => '<label class="check" data-n="' + esc((e.nama + ' ' + e.nik).toLowerCase()) + '" style="display:flex;padding:5px 0"><input type="checkbox" data-pe="' + esc(e.id) + '"' + (chosen[e.id] ? ' checked' : '') + '> ' + esc(e.nama) + ' <span class="muted mono" style="font-size:11px;margin-left:6px">' + esc(e.nik) + '</span></label>').join('') + '</div></div>' +
        (cur ? '<label class="check" style="margin-top:8px"><input type="checkbox" id="tf-x"' + (c0.status === 'Dibatalkan' ? ' checked' : '') + '> Training dibatalkan</label>' : '');
      const mm = modal({ title: cur ? 'Ubah Training' : 'Training Baru', body, wide: true, actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', latar: true, onClick: async m2 => {
        try {
          const pes = $$('[data-pe]', m2.el).filter(c => c.checked).map(c => c.dataset.pe);
          await api('tr.save', { id: cur && cur.id, judul: val('tf-j', m2.el), kategori: val('tf-k', m2.el), penyelenggara: val('tf-p', m2.el), mulai: val('tf-m', m2.el), selesai: val('tf-s', m2.el), lokasi: val('tf-l', m2.el), biaya: val('tf-b', m2.el), keterangan: val('tf-d', m2.el), peserta: pes, batal: cur ? !!($('#tf-x', m2.el) || {}).checked : undefined });
          toast('Training disimpan.', 'ok'); lp.load(); return true;
        } catch (e) { toast(e.message, 'err'); return false; } } }] });
      const root = (mm && mm.el) || document, cnt = () => { const n = $$('[data-pe]', root).filter(c => c.checked).length; const t = $('#tf-cnt', root); if (t) t.textContent = '· ' + n + ' dipilih'; };
      cnt(); root.addEventListener('change', e => { if (e.target.matches('[data-pe]')) cnt(); });
      root.addEventListener('input', e => { if (e.target.id === 'tf-q') { const q = e.target.value.toLowerCase(); $$('#tf-list [data-n]', root).forEach(l => { l.style.display = l.dataset.n.indexOf(q) >= 0 ? 'flex' : 'none'; }); } });
    };
    const pesertaForm = (t, x) => modal({ title: x.nama, sub: t.judul, body: '<div class="fgrid">' + fldHtml('pp-s', 'Status', sel('pp-s', ['Terdaftar', 'Hadir', 'Lulus', 'Tidak Lulus', 'Tidak Hadir'].map(k => [k, k]), x.status)) + fldHtml('pp-n', 'Nilai (0–100)', inp('pp-n', x.nilai || '', 'number', 'min="0" max="100"')) + '</div>' +
      fldHtml('pp-c', 'Nomor / Tautan Sertifikat', inp('pp-c', x.sertifikat || '', 'text', 'maxlength="200" placeholder="mis. SERT/2026/014 atau https://..."')) + fldHtml('pp-t', 'Catatan', inp('pp-t', x.catatan || '', 'text', 'maxlength="200"')),
      actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async mm => { try { await api('tr.peserta', { id: x.id, status: val('pp-s', mm.el), nilai: val('pp-n', mm.el), sertifikat: val('pp-c', mm.el), catatan: val('pp-t', mm.el) }); toast('Peserta diperbarui.', 'ok'); lp.load(); detail(t.id); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
    const detail = async id => {
      const d = await api('tr.get', { id });
      const body = '<div class="fgrid"><div><div class="muted" style="font-size:11px">Kategori</div><b>' + esc(d.kategori) + '</b></div><div><div class="muted" style="font-size:11px">Status</div><span class="chip ' + TR_CHIP(d.status) + '">' + esc(d.status) + '</span></div>' +
        '<div><div class="muted" style="font-size:11px">Jadwal</div><b>' + esc(trRange(d.mulai, d.selesai)) + '</b></div><div><div class="muted" style="font-size:11px">Lokasi</div><b>' + esc(d.lokasi || '—') + '</b></div>' +
        '<div><div class="muted" style="font-size:11px">Penyelenggara</div><b>' + esc(d.penyelenggara || '—') + '</b></div><div><div class="muted" style="font-size:11px">Biaya / peserta</div><b class="mono">' + (d.biaya ? rp(d.biaya) : 'Gratis') + '</b></div></div>' +
        (d.keterangan ? '<div class="muted" style="margin:10px 0;font-size:12.5px">' + esc(d.keterangan) + '</div>' : '') +
        '<h3 class="h-title" style="margin:14px 0 6px">Peserta (' + d.peserta_list.length + ')</h3>' + (d.peserta_list.length ? d.peserta_list.map(x => '<div class="sline"><span><b>' + esc(x.nama) + '</b> <span class="muted mono" style="font-size:11px">' + esc(x.nik) + '</span>' + (x.sertifikat ? '<div class="muted" style="font-size:11.5px">Sertifikat: ' + esc(x.sertifikat) + '</div>' : '') + '</span><span class="row" style="gap:8px"><span class="chip ' + PS_CHIP(x.status) + '">' + esc(x.status) + '</span>' + (x.nilai ? '<b class="mono">' + x.nilai + '</b>' : '') + '<button class="iconbtn" data-pp="' + esc(x.id) + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button></span></div>').join('') : '<div class="muted">Belum ada peserta. Klik Ubah untuk menambahkan.</div>');
      const mm = modal({ title: d.judul, sub: 'Detail training', body, wide: true, actions: [{ label: 'Tutup', onClick: () => true },
        { label: 'Hapus', cls: 'danger', onClick: async () => { if (!await confirmDlg('Hapus training?', 'Training "' + esc(d.judul) + '" beserta daftar pesertanya akan dihapus.', 'Hapus', true)) return false; try { await api('tr.delete', { id }); toast('Training dihapus.', 'ok'); lp.load(); return true; } catch (e) { toast(e.message, 'err'); return false; } } },
        { label: 'Ubah', cls: 'primary', close: true, onClick: () => { form(d); return true; } }] });
      const root = (mm && mm.el) || document; root.addEventListener('click', e => { const b = e.target.closest('[data-pp]'); if (b) { const x = d.peserta_list.find(q => q.id === b.dataset.pp); if (x) pesertaForm(d, x); } });
    };
    on(el, 'click', '#tr-new', () => form(null).catch(e => toast(e.message, 'err')));
    on(el, 'click', '[data-det]', b => detail(b.dataset.det).catch(e => toast(e.message, 'err')));
  }
};

/* ============================ KPI SAYA & TRAINING SAYA (KARYAWAN) ============================ */
const KP_COL = (s, t) => !s ? 'var(--muted)' : s >= 90 ? 'var(--teal)' : s >= t - 10 ? 'var(--brand)' : s >= 70 ? 'var(--amber)' : 'var(--red)';
const kpiLabel = p => p.replace('-', ' ');
/* ============================ FORMULIR KPI DIGITAL (KARYAWAN · ATASAN · HR) ============================ */
const KN_ST = { Draft: ['', 'Draft'], Diajukan: ['amber', 'Menunggu atasan'], Revisi: ['red', 'Perlu revisi'], Disetujui: ['mint', 'Disetujui'], 'Belum dibuat': ['', 'Belum dibuat'] };
const knChip = s => { const m = KN_ST[s] || ['', s]; return '<span class="chip ' + m[0] + '">' + esc(m[1]) + '</span>'; };
const KN_COL = k => k === 'ISTIMEWA' ? 'var(--teal)' : k === 'BAIK' ? 'var(--brand)' : k === 'CUKUP' ? 'var(--amber)' : k === 'KURANG' ? 'var(--red)' : 'var(--muted)';
const knF = (v, d) => v == null || v === '' || !isFinite(v) ? '—' : (+v).toLocaleString('id-ID', { maximumFractionDigits: d == null ? 1 : d });
const knPct = v => v == null ? '—' : knF(v * 100, 1) + '%';
const knKrit = v => v == null ? '' : v >= 90 ? 'ISTIMEWA' : v >= 80 ? 'BAIK' : v >= 65 ? 'CUKUP' : 'KURANG';
/** Konversi capaian → nilai (sama persis dengan rumus Excel & server). */
function knNilai(h) {
  if (h == null || !isFinite(h)) return null; if (h > 1.1) return 100;
  let C, K, Fv, H;
  if (h <= 0.6999) { C = 0; K = 64.99; Fv = 0.6999; H = 0; } else if (h <= 0.8999) { C = 0.6999; K = 14.99; Fv = 0.8999 - 0.6999; H = 65; } else if (h <= 1) { C = 0.8999; K = 9.99; Fv = 1 - 0.8999; H = 80; } else { C = 1; K = 10; Fv = 1.1 - 1; H = 90; }
  return (h - C) * K / Fv + H;
}
/** Hitung ulang semua angka turunan di objek formulir (dipakai untuk pratinjau langsung saat mengetik). */
function knCompute(F) {
  let tb = 0, sa = 0, any = false;
  F.indikator.forEach(i => {
    const v = F.months.map(m => i.aktual[m.key]).filter(x => x !== undefined && x !== null && x !== '' && isFinite(x)).map(Number);
    i.terisi = v.length; i.hasil = v.length ? (i.jenis === 'Jumlah' ? v.reduce((a, b) => a + b, 0) : v.reduce((a, b) => a + b, 0) / v.length) : null;
    const t = +i.target; i.capaian = i.hasil != null && t > 0 ? (i.tipe === 'G' ? i.hasil / t : Math.max(0, (t - i.hasil) / t + 1)) : null;
    i.nilai = i.capaian == null ? null : knNilai(i.capaian); i.bxn = i.nilai == null ? null : i.nilai * (+i.bobot / 100);
    tb += +i.bobot || 0; if (i.bxn != null) { any = true; sa += i.bxn; }
  });
  F.totalBobot = Math.round(tb * 100) / 100; F.A = any ? sa : null;
  const ks = F.kompetensi.filter(k => k.nilai !== '' && k.nilai != null && isFinite(k.nilai));
  F.B = ks.length ? F.kompetensi.reduce((s, k) => s + (k.nilai !== '' && k.nilai != null && isFinite(k.nilai) ? (+k.bobot / 100) * +k.nilai : 0), 0) : null;
  F.final = F.A != null && F.B != null ? F.A * F.bobot_a / 100 + F.B * F.bobot_b / 100 : null; F.kriteria = knKrit(F.final);
  return F;
}
const knBarCol = n => n == null ? 'var(--line)' : n >= 90 ? 'var(--teal)' : n >= 80 ? 'var(--brand)' : n >= 65 ? 'var(--amber)' : 'var(--red)';
const knUnit = i => i.jenis === 'Presentase' ? '%' : '';
const knTipeLbl = t => t === 'G' ? 'Gas · makin tinggi makin baik' : 'Break · makin rendah makin baik';
function knSpark(i, ms) {
  const vals = ms.map(m => i.aktual[m.key]), nums = vals.filter(v => v !== undefined && v !== null && v !== '' && isFinite(v)).map(Number);
  if (!nums.length) return '<div class="kn-empty">Belum ada data bulanan</div>';
  const t = +i.target, line = i.jenis !== 'Jumlah', mx = Math.max.apply(null, nums.concat(line ? [t] : [0])) * 1.15 || 1, W = 240, H = 46, bw = W / 12;
  const bars = vals.map((v, k) => { if (v === undefined || v === null || v === '' || !isFinite(v)) return ''; const h = Math.max(2, v / mx * (H - 6)); return '<rect x="' + (k * bw + 3) + '" y="' + (H - h) + '" width="' + (bw - 6) + '" height="' + h + '" rx="3" fill="var(--brand)" opacity=".85"/>'; }).join('');
  const ty = H - t / mx * (H - 6);
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="kn-spark" preserveAspectRatio="none">' + bars + (line ? '<line x1="0" x2="' + W + '" y1="' + ty + '" y2="' + ty + '" stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="4 3"/>' : '') + '</svg>';
}
function knIndCard(F, i, ix) {
  const edit = F.can.editAkt;
  const tiles = F.months.map(m => {
    const v = i.aktual[m.key], ver = F.verif.indexOf(m.key) >= 0, jw = (F.jendela || {})[m.key] || { state: 'belum' }, open = jw.state === 'buka' || jw.state === 'dibuka';
    const canType = edit && !ver && open, cls = (ver ? ' ver' : '') + (jw.state === 'belum' ? ' fut' : '') + (open && !ver ? ' act' : '') + (jw.state === 'tutup' && !ver ? ' lock' : '');
    return '<label class="kn-m' + cls + '"><span>' + esc(m.label) + ' \'' + esc(m.yy) + (ver ? ' ' + ic('check', 'sm') : (jw.state === 'tutup' ? ' ' + ic('lock', 'sm') : '')) + '</span>' +
      (canType ? '<input inputmode="decimal" data-akt="' + esc(i.id) + '" data-m="' + esc(m.key) + '" value="' + (v === undefined || v === null ? '' : esc(v)) + '" placeholder="–" autocomplete="off">' : '<b>' + (v === undefined || v === null ? '–' : knF(v, 2)) + '</b>') + '</label>';
  }).join('');
  const bar = i.capaian == null ? 0 : Math.min(i.capaian, 1.2) / 1.2 * 100;
  return '<div class="card kn-ind" data-ind="' + esc(i.id) + '"><div class="kn-ih"><span class="kn-no">' + (ix + 1) + '</span><div class="grow"><b class="kn-nm">' + esc(i.nama) + '</b>' +
    '<div class="kn-tags"><span class="chip ' + (i.tipe === 'G' ? 'mint' : 'amber') + '">' + (i.tipe === 'G' ? '▲ Gas' : '▼ Break') + '</span><span class="chip">' + esc(i.jenis) + '</span><span class="chip peach">Bobot ' + knF(i.bobot, 2) + '%</span></div></div></div>' +
    '<div class="kn-st"><div><small>Target</small><b>' + knF(i.target, 2) + knUnit(i) + '</b></div><div><small>' + (i.jenis === 'Jumlah' ? 'Total' : 'Rata-rata') + '</small><b data-t="hasil:' + esc(i.id) + '">' + knF(i.hasil, 2) + '</b></div><div><small>Capaian</small><b data-t="cap:' + esc(i.id) + '">' + knPct(i.capaian) + '</b></div><div><small>Nilai</small><b data-t="nilai:' + esc(i.id) + '">' + knF(i.nilai, 1) + '</b></div><div><small>Bobot × Nilai</small><b data-t="bxn:' + esc(i.id) + '">' + knF(i.bxn, 2) + '</b></div></div>' +
    '<div class="kn-bar"><i data-b="' + esc(i.id) + '" style="width:' + bar + '%;background:' + knBarCol(i.nilai) + '"></i><u title="Target 100%"></u></div>' +
    '<div class="kn-spk" data-spk="' + esc(i.id) + '">' + knSpark(i, F.months) + '</div>' +
    '<details class="kn-det"' + (edit || i.terisi ? ' open' : '') + '><summary>Data bulanan <span class="muted">· ' + esc(knTipeLbl(i.tipe)) + '</span></summary><div class="kn-mg">' + tiles + '</div></details></div>';
}
function knKompCard(F) {
  const ed = F.can.nilai;
  return '<div class="kn-kg">' + F.kompetensi.map((k, ix) => '<div class="card kn-k"><div class="row between" style="gap:8px"><b>' + esc(k.aspek) + '</b><span class="chip peach">Bobot ' + knF(k.bobot, 0) + '%</span></div><div class="muted" style="font-size:12px;margin:4px 0 10px">' + esc(k.deskripsi) + '</div>' +
    (ed ? '<div class="kn-sc"><input type="range" min="0" max="100" step="1" data-kr="' + ix + '" value="' + (k.nilai === '' || k.nilai == null ? 0 : k.nilai) + '"><input class="in" inputmode="numeric" data-kn="' + ix + '" value="' + (k.nilai === '' || k.nilai == null ? '' : esc(k.nilai)) + '" placeholder="0–100"></div>' :
      '<div class="kn-sv">' + (k.nilai === '' || k.nilai == null ? '<span class="muted">Menunggu penilaian atasan</span>' : '<b>' + knF(k.nilai, 0) + '</b><small>/ 100</small>') + '</div>') + '</div>').join('') + '</div>';
}
function knHero(F) {
  const fin = F.final, pct = fin == null ? (F.A == null ? 0 : Math.min(100, F.A)) : Math.min(100, fin);
  return '<div class="kn-hero"><div class="kn-hl"><div class="row" style="gap:12px;align-items:center"><span class="kn-av">' + esc(initialsOf(F.nama)) + '</span><div><b style="font-size:16px">' + esc(F.nama) + '</b><div style="opacity:.8;font-size:12px">' + esc(F.jabatan) + (F.departemen ? ' · ' + esc(F.departemen) : '') + '</div></div></div>' +
    '<div class="kn-meta"><span>' + ic('calendar', 'sm') + ' Periode ' + esc(F.periode) + '</span><span>' + ic('users', 'sm') + ' Atasan: ' + esc(F.atasan || '—') + '</span></div><div style="margin-top:10px">' + knChip(F.status) + '</div></div>' +
    '<div class="kn-hr">' + ringSvg(pct, 108, '<span data-t="final">' + (fin != null ? knF(fin, 1) : (F.A != null ? knF(F.A, 1) : '—')) + '</span>', fin == null ? 'nilai sementara' : 'nilai akhir') + '<span class="kn-krit" data-t="krit" style="color:' + KN_COL(F.kriteria) + '">' + esc(F.kriteria || (F.A != null ? 'Belum lengkap' : 'Belum ada nilai')) + '</span></div></div>' +
    '<div class="kn-sum"><div><small>A · Pencapaian Kinerja × ' + F.bobot_a + '%</small><b data-t="A">' + knF(F.A, 2) + '</b></div><div><small>B · Kompetensi × ' + F.bobot_b + '%</small><b data-t="B">' + knF(F.B, 2) + '</b></div><div><small>Data bulanan terisi</small><b>' + F.progres.terisi + '%</b></div></div>';
}
function knRekap(F) {
  return '<div class="card"><div class="sline"><span>A · Pencapaian Kinerja <span class="muted">× ' + F.bobot_a + '%</span></span><b data-t="A2">' + knF(F.A, 2) + '</b></div><div class="sline"><span>B · Penilaian Kompetensi <span class="muted">× ' + F.bobot_b + '%</span></span><b data-t="B2">' + knF(F.B, 2) + '</b></div>' +
    '<div class="sline tot"><span>NILAI AKHIR</span><b data-t="final2" style="color:' + KN_COL(F.kriteria) + '">' + knF(F.final, 2) + (F.kriteria ? ' · ' + esc(F.kriteria) : '') + '</b></div>' +
    '<details class="kn-det" style="margin-top:8px"><summary>Panduan penilaian</summary><div class="kn-guide"><div><b>Gas</b>: Aktual ÷ Target</div><div><b>Break</b>: (Target − Aktual) ÷ Target + 1</div>' +
    '<table class="kn-gt"><tr><th>Keterangan</th><th>% Capaian</th><th>Nilai</th></tr><tr><td>Sangat baik / melebihi target</td><td>&gt; 100%</td><td>90 – 100</td></tr><tr><td>Baik / mencapai target</td><td>90% – 100%</td><td>80 – 89,99</td></tr><tr><td>Cukup / mendekati target</td><td>70% – 89,99%</td><td>65 – 79,99</td></tr><tr><td>Kurang / jauh dari target</td><td>&lt; 70%</td><td>&lt; 65</td></tr></table>' +
    '<div class="muted" style="font-size:12px;margin-top:6px">Kriteria nilai akhir: Istimewa ≥ 90 · Baik 80–89,99 · Cukup 65–79,99 · Kurang &lt; 65</div></div></details></div>';
}
function knLog(F) {
  const w = x => x ? esc(String(x).slice(8, 10) + ' ' + BLN[+String(x).slice(5, 7) - 1] + ' ' + String(x).slice(0, 4) + ' ' + String(x).slice(11, 16)) : '';
  return F.log.length ? '<div class="kn-tl">' + F.log.map(l => '<div class="kn-tli"><i></i><div><b>' + esc(l.aksi) + '</b> <span class="muted">· ' + esc(l.oleh) + ' · ' + w(l.waktu) + '</span>' + (l.catatan ? '<div class="kn-cat">' + esc(l.catatan) + '</div>' : '') + '</div></div>').join('') + '</div>' : '<div class="muted" style="font-size:12.5px">Belum ada aktivitas.</div>';
}
function knVerif(F) {
  return '<div class="card"><div class="kn-vg">' + F.months.map(m => {
    const n = F.indikator.filter(i => i.aktual[m.key] !== undefined && i.aktual[m.key] !== null).length, v = F.verif.indexOf(m.key) >= 0;
    return '<button class="kn-vb' + (v ? ' on' : '') + '" data-ver="' + esc(m.key) + '" data-on="' + (v ? 0 : 1) + '"' + (!v && !n ? ' disabled' : '') + '><b>' + esc(m.label) + '</b><small>' + (v ? 'Terverifikasi' : n + '/' + F.indikator.length + ' terisi') + '</small>' + (v ? ic('check', 'sm') : '') + '</button>';
  }).join('') + '</div></div>';
}
function knFormHtml(F) {
  const bw = F.totalBobot, bok = Math.round(bw * 100) === 10000;
  const act = [];
  if (F.can.submit) act.push('<button class="btn primary" id="kn-submit">' + ic('send', 'sm') + ' Ajukan ke Atasan</button>');
  if (F.can.review) act.push('<button class="btn primary" id="kn-ok">' + ic('check', 'sm') + ' Setujui</button><button class="btn" id="kn-rev">Minta Revisi</button>');
  if (F.can.reopen) act.push('<button class="btn" id="kn-reopen">Buka untuk Revisi</button>');
  if (F.can.remove) act.push('<button class="btn danger" id="kn-del">Hapus Draft</button>');
  let banner = '';
  if (F.status === 'Revisi' && F.catatan) banner = '<div class="kn-ban red">' + ic('alert') + '<div><b>Atasan meminta revisi</b><div>' + esc(F.catatan) + '</div></div></div>';
  else if (F.status === 'Diajukan' && F.peran.indexOf('owner') >= 0) banner = '<div class="kn-ban amber">' + ic('clock') + '<div><b>Menunggu persetujuan atasan</b><div>Formulir terkunci sementara. Anda akan diberi tahu bila atasan meminta revisi.</div></div></div>';
  else if (F.status === 'Diajukan' && F.can.review) banner = '<div class="kn-ban amber">' + ic('clock') + '<div><b>Menunggu keputusan Anda</b><div>Tinjau indikator &amp; target, nilai kompetensi bila perlu, lalu setujui atau minta revisi.</div></div></div>';
  else if (F.status === 'Draft' && F.can.editInd) banner = '<div class="kn-ban blue">' + ic('edit') + '<div><b>Draft formulir</b><div>Susun indikator (total bobot 100%), lalu ajukan ke atasan. Data bulanan dapat diisi setelah disetujui.</div></div></div>';
  else if (F.status === 'Disetujui' && F.can.editAkt) banner = '<div class="kn-ban mint">' + ic('check') + '<div><b>Disetujui' + (F.disetujui_oleh ? ' oleh ' + esc(F.disetujui_oleh) : '') + '</b><div>Data aktual bulan lalu diisi tanggal 1–' + F.batasHari + ' setiap bulan. Perubahan tersimpan otomatis.</div></div></div>';
  return knHero(F) + banner + (act.length ? '<div class="kn-act">' + act.join('') + '</div>' : '') +
    knWindow(F) + '<div class="kn-sec"><h3>Nilai KPI per Bulan</h3></div>' + knBulanStrip(F) +
    '<div class="kn-sec"><h3>A · Pencapaian Kinerja</h3>' + (F.can.editInd ? '<button class="btn sm" id="kn-ed">' + ic('edit', 'sm') + ' Atur indikator</button>' : '') + '</div>' +
    '<div class="kn-bw ' + (bok ? 'ok' : 'bad') + '">' + ic(bok ? 'check' : 'alert', 'sm') + ' Total bobot <b>' + knF(bw, 2) + '%</b> ' + (bok ? '· sesuai' : '· harus tepat 100%') + '</div>' +
    (F.indikator.length ? F.indikator.map((i, ix) => knIndCard(F, i, ix)).join('') : '<div class="card empty">Belum ada indikator.' + (F.can.editInd ? '<div style="margin-top:10px"><button class="btn primary" id="kn-ed2">+ Tambah indikator</button></div>' : '') + '</div>') +
    '<div class="kn-sec"><h3>B · Penilaian Kompetensi</h3>' + (F.can.nilai ? '<button class="btn sm primary" id="kn-saveK">Simpan penilaian</button>' : '') + '</div>' + knKompCard(F) +
    (F.can.verif ? '<div class="kn-sec"><h3>Verifikasi Data Bulanan</h3></div>' + knVerif(F) : '') +
    '<div class="kn-sec"><h3>C · Rekapitulasi</h3></div>' + knRekap(F) +
    '<div class="kn-sec"><h3>Riwayat &amp; Pengesahan</h3></div><div class="card">' +
    '<div class="kn-sig"><div><small>Dibuat oleh</small><b>' + esc(F.nama) + '</b><span class="muted">' + esc(F.jabatan) + '</span></div><div><small>Disetujui oleh</small><b>' + esc(F.disetujui_oleh || '—') + '</b><span class="muted">' + (F.disetujui_pada ? esc(F.disetujui_pada.slice(0, 10)) : 'Belum disetujui') + '</span></div></div>' + knLog(F) + '</div>';
}

const knTgl = s => s ? String(s).slice(8, 10) + ' ' + BLN[+String(s).slice(5, 7) - 1] + ' ' + String(s).slice(0, 4) : '';
const knBlnFull = k => BLN_FULL[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4);
const knSisa = s => Math.max(0, Math.ceil((new Date(s + 'T23:59:59') - new Date()) / 864e5));
/** Blok informasi jendela pengisian + permintaan buka periode. */
function knWindow(F) {
  if (F.status !== 'Disetujui') return '';
  const J = F.jendela || {}, ks = F.months.map(m => m.key), open = ks.filter(k => J[k] && (J[k].state === 'buka' || J[k].state === 'dibuka'));
  const cand = knCandidates(F), reqs = (F.permintaan || []).slice(0, 4);
  const lines = open.map(k => '<div class="kn-ban mint" style="margin:0">' + ic('calendar') + '<div><b>Pengisian KPI ' + esc(knBlnFull(k)) + ' sedang dibuka</b><div>Batas ' + esc(knTgl(J[k].sampai)) + ' · sisa ' + knSisa(J[k].sampai) + ' hari' + (J[k].state === 'dibuka' ? ' (dibuka khusus oleh HR)' : '') + '</div></div></div>').join('');
  const none = !open.length ? '<div class="kn-ban blue" style="margin:0">' + ic('lock') + '<div><b>Belum ada periode pengisian yang dibuka</b><div>KPI sebulan diisi tanggal 1–' + F.batasHari + ' bulan berikutnya. Periode yang terlewat otomatis tertutup.</div></div></div>' : '';
  const rq = reqs.length ? '<div class="kn-rq">' + reqs.map(r => '<span class="chip ' + (r.status === 'Dibuka' ? 'mint' : r.status === 'Ditolak' ? 'red' : 'amber') + '">' + esc(knBlnFull(r.bulan)) + ': ' + (r.status === 'Diminta' ? 'menunggu HR' : r.status === 'Dibuka' ? 'dibuka s/d ' + esc(knTgl(r.sampai)) : 'ditolak') + '</span>').join('') + '</div>' : '';
  const btn = (F.can.minta && cand.length ? '<button class="btn sm" id="kn-minta">Minta pembukaan periode</button>' : '') + (F.can.buka ? '<button class="btn sm primary" id="kn-bukaf">Buka periode</button>' : '');
  return '<div class="kn-win">' + lines + none + rq + (btn ? '<div class="kn-act" style="margin-top:2px">' + btn + '</div>' : '') + '</div>';
}
function knCandidates(F) {
  const J = F.jendela || {}, pending = {}; (F.permintaan || []).forEach(r => { if (r.status === 'Diminta') pending[r.bulan] = 1; });
  return F.months.map(m => m.key).filter(k => J[k] && J[k].state === 'tutup' && F.verif.indexOf(k) < 0 && !pending[k]);
}
function knBulanStrip(F) {
  const B = F.bulanSkor || {}, J = F.jendela || {};
  return '<div class="kn-bs">' + F.months.map(m => { const s = B[m.key], st = (J[m.key] || {}).state; return '<div class="kn-bc' + (s ? '' : ' none') + '"><small>' + esc(m.label) + '</small><b' + (s ? ' style="color:' + KN_COL(s.kriteria) + '"' : '') + '>' + (s ? knF(s.skor, 1) : (st === 'belum' ? '·' : '–')) + '</b></div>'; }).join('') + '</div>';
}
function knMintaModal(F, done) {
  const c = knCandidates(F);
  modal({ title: 'Minta pembukaan periode',
    body: fldHtml('km-b', 'Bulan KPI', sel('km-b', c.map(k => [k, knBlnFull(k)]), c[0])) + fldHtml('km-a', 'Alasan', '<textarea class="in" id="km-a" rows="3" maxlength="300" placeholder="mis. Data cabang terlambat direkap"></textarea>'),
    actions: [{ label: 'Batal' }, { label: 'Kirim permintaan', cls: 'primary', onClick: async mm => { try { const r = await api('kn.minta', { id: F.id, bulan: val('km-b', mm.el), alasan: val('km-a', mm.el) }); toast('Permintaan dikirim ke HR.'); mm.close(); done(r); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
}
function knBukaModal(o, done) {
  const keys = o.keys || [];
  modal({ title: o.req ? 'Buka periode untuk ' + o.req.nama : 'Buka periode pengisian', sub: o.req ? knBlnFull(o.req.bulan) + ' · ' + o.req.alasan : 'Pilih bulan yang sudah ditutup dan lama pembukaannya.',
    body: (o.req ? '' : fldHtml('kb-b', 'Bulan KPI', sel('kb-b', keys.map(k => [k, knBlnFull(k)]), keys[0]))) + fldHtml('kb-h', 'Dibuka selama (hari)', inp('kb-h', 3, 'number', 'min="1" max="30"')) + fldHtml('kb-c', 'Catatan (opsional)', inp('kb-c', '', 'text', 'maxlength="200"')),
    actions: [{ label: 'Batal' }, { label: 'Buka periode', cls: 'primary', onClick: async mm => {
      try { const pl = { hari: +val('kb-h', mm.el) || 3, catatan: val('kb-c', mm.el) }; if (o.req) pl.req_id = o.req.id; else { pl.id = o.id; pl.bulan = val('kb-b', mm.el); } const r = await api('kn.buka', pl); toast('Periode dibuka sampai ' + knTgl(r.sampai) + '.'); mm.close(); done(r); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
}

/** Kartu "KPI Bulan Lalu" untuk dashboard HR / Super Admin. */
function knDashCard(d) {
  if (!(d.kpiBulanLalu && d.kpiBulanLalu.perusahaan)) return '';
  return (() => { const k = d.kpiBulanLalu, c = k.perusahaan; return '<div class="card kn-dash"><div class="row" style="gap:16px;align-items:center">' + ringSvg(Math.min(100, c.rata || 0), 92, c.rata != null ? dfmt(c.rata) : '-', 'rata-rata') + '<div><h3 class="h-title">KPI Bulan Lalu · ' + esc(k.label) + '</h3><div class="muted" style="font-size:12.5px">Rata-rata skor KPI karyawan' + (c.kriteria ? ' · <b style="color:' + KN_COL(c.kriteria) + '">' + esc(c.kriteria) + '</b>' : '') + '</div>' + (k.jendela === 'buka' ? '<div class="chip mint" style="margin-top:6px">Pengisian dibuka s/d ' + esc(knTgl(k.sampai)) + '</div>' : '<div class="chip" style="margin-top:6px">Pengisian ditutup</div>') + '</div></div>' +
        '<div class="ds"><div class="tile"><div class="lb">Sudah mengisi</div><div class="nm">' + c.terisi + '<small class="muted" style="font-size:13px"> / ' + c.dari + '</small></div></div><div class="tile"><div class="lb">Skor ≥ 90</div><div class="nm" style="color:var(--teal)">' + c.tinggi + '</div></div><div class="tile"><div class="lb">Skor &lt; 65</div><div class="nm" style="color:' + (c.rendah ? 'var(--red)' : 'inherit') + '">' + c.rendah + '</div></div></div>' +
        '<button class="btn" data-go="kpiAdm">' + (k.permintaan ? k.permintaan + ' permintaan buka · ' : '') + 'Lihat Penilaian KPI</button></div>'; })();
}

/** Modal atur indikator (karyawan). */
function knIndModal(F, done) {
  let rows = F.indikator.map(i => ({ id: i.id, nama: i.nama, tipe: i.tipe, jenis: i.jenis, bobot: i.bobot, target: i.target }));
  if (!rows.length) rows.push({ nama: '', tipe: 'G', jenis: 'Presentase', bobot: 100, target: 100 });
  const rowHtml = (r, k) => '<div class="kn-er" data-r="' + k + '"><div class="row between"><b style="font-size:12px" class="muted">Indikator ' + (k + 1) + '</b><button class="btn sm" data-rm="' + k + '" type="button">Hapus</button></div>' +
    '<input class="in" data-f="nama" placeholder="Nama indikator, mis. Pengiriman tepat waktu (%)" maxlength="160" value="' + esc(r.nama) + '">' +
    '<div class="kn-eg"><label>Tipe<select class="in" data-f="tipe"><option value="G"' + (r.tipe === 'G' ? ' selected' : '') + '>Gas · makin tinggi makin baik</option><option value="B"' + (r.tipe === 'B' ? ' selected' : '') + '>Break · makin rendah makin baik</option></select></label>' +
    '<label>Jenis<select class="in" data-f="jenis">' + ['Presentase', 'Rate', 'Jumlah'].map(j => '<option' + (r.jenis === j ? ' selected' : '') + '>' + j + '</option>').join('') + '</select></label>' +
    '<label>Bobot (%)<input class="in" data-f="bobot" inputmode="decimal" value="' + esc(r.bobot) + '"></label><label>Target<input class="in" data-f="target" inputmode="decimal" value="' + esc(r.target) + '"></label></div></div>';
  const m = modal({ title: 'Atur Indikator KPI', wide: true, sticky: true,
    body: '<div id="kne-list"></div><div class="row between" style="margin-top:10px"><button class="btn sm" id="kne-add" type="button">+ Tambah indikator</button><span id="kne-tot" class="kn-bw"></span></div>',
    actions: [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async mm => {
      collect(); try { const r = await api('kn.ind', { id: F.id, items: rows }); toast('Indikator tersimpan.'); mm.close(); done(r); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
  const root = m.el, list = $('#kne-list', root);
  function collect() { $$('.kn-er', root).forEach(d => { const k = +d.dataset.r, r = rows[k]; $$('[data-f]', d).forEach(x => { r[x.dataset.f] = (x.dataset.f === 'bobot' || x.dataset.f === 'target') ? x.value.replace(',', '.') : x.value; }); }); }
  function tot() { collect(); const t = rows.reduce((s, r) => s + (+String(r.bobot).replace(',', '.') || 0), 0), ok = Math.round(t * 100) === 10000; const e = $('#kne-tot', root); e.className = 'kn-bw ' + (ok ? 'ok' : 'bad'); e.innerHTML = 'Total bobot <b>' + knF(t, 2) + '%</b>' + (ok ? ' ✓' : ''); }
  function draw() { list.innerHTML = rows.map(rowHtml).join(''); tot(); }
  draw();
  list.addEventListener('input', tot);
  on(root, 'click', '[data-rm]', b => { collect(); if (rows.length <= 1) return toast('Minimal satu indikator.', 'err'); rows.splice(+b.dataset.rm, 1); draw(); });
  on(root, 'click', '#kne-add', () => { collect(); if (rows.length >= 12) return toast('Maksimal 12 indikator.', 'err'); rows.push({ nama: '', tipe: 'G', jenis: 'Presentase', bobot: 0, target: 100 }); draw(); const l = $$('.kn-er', root); l[l.length - 1].scrollIntoView({ block: 'nearest' }); });
}

/** Render halaman formulir (dipakai shell karyawan 'm' dan HR 'd'). */
async function knFormView(el, p, dsk) {
  el.classList.add('kn-wide'); const back = () => go(p.from === 'adm' || dsk ? 'kpiAdm' : 'kpiSaya', p.from === 'adm' || dsk ? {} : { tab: p.from === 'tim' ? 'tim' : 'saya' });
  let F = await api('kn.get', { id: p.id }); { const d = new Date(); F.today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  const prep = () => { knCompute(F); };
  let pend = {}, timer = null, saving = false, st = '';
  const head = () => dsk ? '<div class="pg-head"><div><button class="btn sm" data-back>' + ic('back', 'sm') + ' Kembali</button><h1 style="margin-top:10px">Formulir KPI ' + F.tahun + '</h1><div class="sub">' + esc(F.nama) + ' · ' + esc(F.periode) + '</div></div><div class="row" style="gap:8px"><span id="kn-save" class="muted" style="font-size:12px"></span></div></div>' :
    mHeader('Formulir KPI ' + F.tahun, F.periode, { back: true, badge: '<span id="kn-save" class="muted" style="font-size:11.5px"></span>' });
  const paint = () => { prep(); el.innerHTML = head() + '<div class="' + (dsk ? '' : 'm-body') + ' kn-wrap">' + knFormHtml(F) + '</div>'; const b = $('[data-back]', el); if (b) b.onclick = back; };
  const setT = (k, v) => $$('[data-t="' + k + '"]', el).forEach(n => { n.textContent = v; });
  const live = () => {
    knCompute(F);
    F.indikator.forEach(i => { setT('hasil:' + i.id, knF(i.hasil, 2)); setT('cap:' + i.id, knPct(i.capaian)); setT('nilai:' + i.id, knF(i.nilai, 1)); setT('bxn:' + i.id, knF(i.bxn, 2));
      const b = $('[data-b="' + i.id + '"]', el); if (b) { b.style.width = (i.capaian == null ? 0 : Math.min(i.capaian, 1.2) / 1.2 * 100) + '%'; b.style.background = knBarCol(i.nilai); }
      const s = $('[data-spk="' + i.id + '"]', el); if (s) s.innerHTML = knSpark(i, F.months); });
    setT('A', knF(F.A, 2)); setT('B', knF(F.B, 2)); setT('A2', knF(F.A, 2)); setT('B2', knF(F.B, 2)); setT('final', F.final != null ? knF(F.final, 1) : (F.A != null ? knF(F.A, 1) : '—'));
    const f2 = $('[data-t="final2"]', el); if (f2) { f2.textContent = knF(F.final, 2) + (F.kriteria ? ' · ' + F.kriteria : ''); f2.style.color = KN_COL(F.kriteria); }
    const k = $('[data-t="krit"]', el); if (k) { k.textContent = F.kriteria || (F.A != null ? 'Belum lengkap' : 'Belum ada nilai'); k.style.color = KN_COL(F.kriteria); }
  };
  const say = t => { const s = $('#kn-save', el); if (s) s.textContent = t; };
  const flush = async () => {
    clearTimeout(timer); if (saving || !Object.keys(pend).length) return; saving = true;
    const cells = Object.keys(pend).map(k => { const [ind, bulan] = k.split('|'); return { ind, bulan, nilai: pend[k] }; }); pend = {}; say('Menyimpan…');
    try { await api('kn.akt', { id: F.id, cells }); say('Tersimpan ✓'); setTimeout(() => say(''), 1800); }
    catch (e) { toast(e.message, 'err'); say('Gagal menyimpan'); try { F = await api('kn.get', { id: F.id }); paint(); } catch (x) { /* abaikan */ } }
    saving = false; if (Object.keys(pend).length) flush();
  };
  setCleanup(() => { clearTimeout(timer); if (Object.keys(pend).length) flush(); });
  paint();
  const reload = async r => { F = r || await api('kn.get', { id: F.id }); paint(); };
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.akt) {
      const raw = t.value.replace(',', '.').trim(), i = F.indikator.find(x => x.id === t.dataset.akt); if (!i) return;
      if (raw === '') delete i.aktual[t.dataset.m]; else if (isFinite(raw) && +raw >= 0) i.aktual[t.dataset.m] = +raw; else return;
      pend[i.id + '|' + t.dataset.m] = raw === '' ? '' : +raw; live(); say('Mengetik…'); clearTimeout(timer); timer = setTimeout(flush, 900);
    } else if (t.dataset && (t.dataset.kr !== undefined || t.dataset.kn !== undefined)) {
      const ix = +(t.dataset.kr !== undefined ? t.dataset.kr : t.dataset.kn); let v = t.value === '' ? '' : Math.max(0, Math.min(100, +t.value.replace(',', '.')));
      F.kompetensi[ix].nilai = v; const o = t.dataset.kr !== undefined ? $('[data-kn="' + ix + '"]', el) : $('[data-kr="' + ix + '"]', el); if (o && o !== t) o.value = v; live();
    }
  });
  el.addEventListener('focusout', e => { if (e.target.dataset && e.target.dataset.akt) flush(); });
  on(el, 'click', '#kn-ed,#kn-ed2', () => knIndModal(F, r => reload(r)));
  on(el, 'click', '#kn-minta', () => knMintaModal(F, r => reload(r)));
  on(el, 'click', '#kn-bukaf', async () => { const J = F.jendela || {}, keys = F.months.map(m => m.key).filter(k => J[k] && J[k].state === 'tutup'); if (!keys.length) return toast('Tidak ada bulan tertutup yang perlu dibuka.', 'err'); knBukaModal({ id: F.id, keys }, () => reload()); });
  on(el, 'click', '#kn-submit', async () => {
    if (!await confirmDlg('Ajukan formulir KPI?', 'Setelah diajukan, indikator terkunci sampai atasan menyetujui atau meminta revisi.', 'Ajukan')) return;
    try { F = await api('kn.submit', { id: F.id }); toast('Formulir diajukan ke atasan.'); paint(); } catch (e) { toast(e.message, 'err'); }
  });
  on(el, 'click', '#kn-ok', async () => {
    const c = await promptDlg('Setujui formulir KPI', 'Catatan untuk karyawan (opsional)', 'Setujui', 'mis. Target realistis, lanjutkan.', false); if (c === null) return;
    try { F = await api('kn.review', { id: F.id, aksi: 'setuju', catatan: c }); toast('Formulir disetujui.'); paint(); } catch (e) { toast(e.message, 'err'); }
  });
  on(el, 'click', '#kn-rev,#kn-reopen', async () => {
    const c = await promptDlg('Minta revisi', 'Apa yang perlu diperbaiki karyawan?', 'Kirim', 'mis. Naikkan target omzet dan lengkapi indikator.', true); if (!c) return;
    try { F = await api('kn.review', { id: F.id, aksi: 'revisi', catatan: c }); toast('Dikembalikan ke karyawan untuk revisi.'); paint(); } catch (e) { toast(e.message, 'err'); }
  });
  on(el, 'click', '#kn-del', async () => { if (!await confirmDlg('Hapus draft?', 'Formulir draft ini akan dihapus permanen.', 'Hapus', true)) return; try { await api('kn.delete', { id: F.id }); toast('Draft dihapus.'); back(); } catch (e) { toast(e.message, 'err'); } });
  on(el, 'click', '#kn-saveK', async b => {
    try { F = await api('kn.nilai', { id: F.id, nilai: F.kompetensi.map(k => k.nilai) }); toast('Penilaian kompetensi tersimpan.'); paint(); } catch (e) { toast(e.message, 'err'); }
  });
  on(el, 'click', '[data-ver]', async b => { try { F = await api('kn.verif', { id: F.id, bulan: b.dataset.ver, on: b.dataset.on === '1' }); paint(); } catch (e) { toast(e.message, 'err'); } });
}

/** Daftar tim (atasan / HR). */
function knTimHtml(r, filter, q, dsk) {
  const c = r.counts, pill = (k, lb, n) => '<button class="pill ' + (filter === k ? 'on' : '') + '" data-flt="' + k + '">' + lb + ' (' + n + ')</button>';
  const rows = r.items.map(i => '<button class="kn-row" ' + (i.form_id ? 'data-open="' + esc(i.form_id) + '"' : 'disabled') + '><span class="kn-av sm">' + esc(initialsOf(i.nama)) + '</span><div class="grow" style="min-width:0"><b>' + esc(i.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(i.jabatan) + (i.departemen ? ' · ' + esc(i.departemen) : '') + '</div>' +
    (i.form_id ? '<div class="kn-mini"><i style="width:' + Math.min(100, i.isi) + '%"></i></div><div class="muted" style="font-size:11px">' + i.nIndikator + ' indikator · data terisi ' + i.isi + '%</div>' : '') + '</div>' +
    '<div class="kn-rt">' + knChip(i.status) + (i.final != null ? '<b style="color:' + KN_COL(i.kriteria) + '">' + knF(i.final, 1) + '</b><small>' + esc(i.kriteria) + '</small>' : (i.A != null ? '<b>' + knF(i.A, 1) + '</b><small>pencapaian</small>' : '')) + '</div></button>').join('');
  return '<div class="kn-ts"><div class="tile"><div class="lb">Menunggu persetujuan</div><div class="nm" style="color:' + (c.menunggu ? 'var(--amber)' : 'inherit') + '">' + c.menunggu + '</div></div><div class="tile"><div class="lb">Disetujui</div><div class="nm">' + c.disetujui + '</div></div><div class="tile"><div class="lb">Belum membuat</div><div class="nm">' + (c.belum + c.draft) + '</div></div><div class="tile"><div class="lb">Rata-rata nilai akhir</div><div class="nm">' + (r.rata == null ? '—' : knF(r.rata, 1)) + '</div></div></div>' +
    '<div class="kn-fl"><input class="in" id="kn-q" placeholder="Cari nama / NIK…" value="' + esc(q || '') + '"><div class="pills" style="margin:0">' + pill('semua', 'Semua', c.semua) + pill('menunggu', 'Menunggu', c.menunggu) + pill('revisi', 'Revisi', c.revisi) + pill('disetujui', 'Disetujui', c.disetujui) + pill('draft', 'Draft', c.draft) + pill('belum', 'Belum', c.belum) + '</div></div>' +
    '<div class="card kn-list">' + (rows || '<div class="empty">Tidak ada data.</div>') + '</div>';
}
VIEWS.kpiSaya = {
  shell: 'm',
  async render(el, p) {
    const u = S.boot.user; let tab = (p && p.tab) || 'saya';
    const tabs = () => u.canApprove ? '<div class="pills" style="margin:0 0 12px"><button class="pill ' + (tab === 'saya' ? 'on' : '') + '" data-tab="saya">KPI Saya</button><button class="pill ' + (tab === 'tim' ? 'on' : '') + '" data-tab="tim">KPI Tim</button></div>' : '';
    const mine = async () => {
      const r = await api('kn.mine'), cur = r.forms.find(f => f.tahun === r.tahunAktif), old = r.forms.filter(f => f !== cur);
      const hero = cur ? '<button class="card kn-cur" data-open="' + esc(cur.id) + '"><div class="row between"><b>Periode ' + esc(cur.periode) + '</b>' + knChip(cur.status) + '</div><div class="row" style="gap:16px;align-items:center;margin-top:12px">' + ringSvg(Math.min(100, cur.final != null ? cur.final : (cur.A || 0)), 88, cur.final != null ? knF(cur.final, 1) : (cur.A != null ? knF(cur.A, 1) : '—'), cur.final != null ? 'nilai akhir' : 'sementara') + '<div class="grow col" style="gap:6px;font-size:12.5px"><div>' + cur.nIndikator + ' indikator · bobot ' + knF(cur.totalBobot, 0) + '%</div><div class="kn-mini"><i style="width:' + cur.isi + '%"></i></div><div class="muted" style="font-size:11.5px">Data bulanan terisi ' + cur.isi + '%</div>' + (cur.kriteria ? '<b style="color:' + KN_COL(cur.kriteria) + '">' + esc(cur.kriteria) + '</b>' : '') + '</div></div>' + (cur.status === 'Revisi' ? '<div class="kn-ban red" style="margin:12px 0 0">' + ic('alert') + '<div><b>Perlu revisi</b><div>' + esc(cur.catatan) + '</div></div></div>' : '') + '<div class="kn-go">Buka formulir ' + ic('chevr') + '</div></button>' :
        '<div class="card kn-new"><div class="kn-nic">' + ic('target') + '</div><b style="font-size:16px">Mulai KPI periode ' + esc(r.periodeAktif) + '</b><button class="btn primary" id="kn-new">+ Buat Formulir KPI</button></div>';
      return hero + (old.length ? '<div class="card"><div class="h-title" style="margin-bottom:6px">Riwayat KPI</div>' + old.map(f => '<button class="mrow kn-old" data-open="' + esc(f.id) + '"><div class="grow"><b style="font-size:13px">Periode ' + esc(f.periode) + '</b><div class="muted" style="font-size:11.5px">' + f.nIndikator + ' indikator</div></div>' + knChip(f.status) + '<div style="text-align:right;min-width:64px"><b style="color:' + KN_COL(f.kriteria) + '">' + (f.final != null ? knF(f.final, 1) : '—') + '</b><div class="muted" style="font-size:10.5px">' + esc(f.kriteria) + '</div></div></button>').join('') + '</div>' : '');
    };
    const draw = async () => {
      const body = tab === 'tim' ? '<div id="kn-tl"><div class="skel" style="height:200px"></div></div>' : await mine();
      el.innerHTML = mHeader(tab === 'tim' ? 'KPI Tim' : 'KPI Saya', tab === 'tim' ? 'Setujui & pantau KPI anggota tim' : 'Formulir penilaian kinerja', { back: true }) + '<div class="m-body">' + tabs() + body + '</div>';
      bindBack(el, 'home'); if (tab === 'tim') await knTimBind2(el, 'tim');
    };
    await draw();
    on(el, 'click', '[data-tab]', b => { tab = b.dataset.tab; draw().catch(e => toast(e.message, 'err')); });
    on(el, 'click', '[data-open]', b => { if (tab === 'saya') go('kpiForm', { id: b.dataset.open, from: 'saya' }); });
    on(el, 'click', '#kn-new', async b => { try { const r = await busy(b, () => api('kn.create', {})); toast(r.disalin ? 'Formulir dibuat · ' + r.disalin + ' indikator disalin dari tahun lalu.' : 'Formulir dibuat.'); go('kpiForm', { id: r.id, from: 'saya' }); } catch (e) { toast(e.message, 'err'); } });
  }
};
let KN_TIM_ST = { filter: 'semua', q: '', tahun: '' };
async function knTimBind2(el, from) {
  const render = async () => {
    const r = await api('kn.tim', { tahun: KN_TIM_ST.tahun, filter: KN_TIM_ST.filter, q: KN_TIM_ST.q }); KN_TIM_ST.tahun = r.tahun;
    const h = $('#kn-tl', el); if (!h) return; const hadFocus = document.activeElement && document.activeElement.id === 'kn-q';
    h.innerHTML = '<div class="pills" style="margin:0 0 6px">' + r.tahuns.slice(0, 5).map(y => '<button class="pill ' + (y === r.tahun ? 'on' : '') + '" data-yr="' + y + '">Periode ' + y + '</button>').join('') + '</div><div class="muted" style="font-size:12px;margin-bottom:10px">' + esc(r.periode) + '</div>' + knTimHtml(r, KN_TIM_ST.filter, KN_TIM_ST.q);
    const q = $('#kn-q', h); if (q && hadFocus) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  };
  if (!el.__knBound) {
    el.__knBound = true; let t0;
    on(el, 'input', '#kn-q', e => { KN_TIM_ST.q = e.value; clearTimeout(t0); t0 = setTimeout(() => el.__knRender().catch(x => toast(x.message, 'err')), 350); });
    on(el, 'click', '[data-flt]', b => { KN_TIM_ST.filter = b.dataset.flt; el.__knRender().catch(e => toast(e.message, 'err')); });
    on(el, 'click', '[data-yr]', b => { KN_TIM_ST.tahun = +b.dataset.yr; el.__knRender().catch(e => toast(e.message, 'err')); });
    on(el, 'click', '.kn-row[data-open]', b => go(el.__knFrom === 'adm' ? 'kpiFormD' : 'kpiForm', { id: b.dataset.open, from: el.__knFrom }));
  }
  el.__knRender = render; el.__knFrom = from; await render();
}
VIEWS.kpiForm = { shell: 'm', async render(el, p) { await knFormView(el, p || {}, false); } };
VIEWS.kpiFormD = { shell: 'd', async render(el, p) { await knFormView(el, p || {}, true); } };
VIEWS.kpiAdm = {
  shell: 'd',
  async render(el) {
    KN_TIM_ST = { filter: 'semua', q: '', tahun: '' };
    el.innerHTML = dHead('Penilaian KPI', 'Formulir KPI seluruh karyawan — pantau pengajuan, persetujuan, dan nilai akhir') + '<div id="kn-rq"></div><div id="kn-tl"><div class="skel" style="height:240px"></div></div>';
    const loadRq = async () => {
      const r = await api('kn.permintaan'), h = $('#kn-rq', el); if (!h) return;
      h.innerHTML = (r.menunggu.length || r.riwayat.length) ? '<div class="card kn-rqc"><div class="row between"><h3 class="h-title">Permintaan Pembukaan Periode' + (r.menunggu.length ? ' <span class="chip amber">' + r.menunggu.length + ' menunggu</span>' : '') + '</h3><span class="muted" style="font-size:12px">Batas isi otomatis: tanggal ' + r.batasHari + ' bulan berikutnya</span></div>' +
        (r.menunggu.length ? r.menunggu.map(x => '<div class="kn-rr"><div class="grow"><b>' + esc(x.nama) + '</b> <span class="muted" style="font-size:12px">· ' + esc(x.label) + '</span><div class="muted" style="font-size:12px">' + esc(x.alasan) + '</div></div><button class="btn sm primary" data-bk="' + esc(x.id) + '">Buka</button><button class="btn sm" data-tl="' + esc(x.id) + '">Tolak</button></div>').join('') : '<div class="muted" style="font-size:12.5px;margin-top:8px">Tidak ada permintaan menunggu.</div>') +
        (r.riwayat.length ? '<div class="muted" style="font-size:11.5px;margin:10px 0 4px">Terakhir diproses</div>' + r.riwayat.map(x => '<div class="kn-rh">' + esc(x.nama) + ' · ' + esc(x.label) + ' <span class="chip ' + (x.status === 'Dibuka' ? 'mint' : 'red') + '">' + (x.status === 'Dibuka' ? 'dibuka s/d ' + esc(knTgl(x.sampai)) : 'ditolak') + '</span></div>').join('') : '') + '</div>' : '';
      el.__rq = r;
    };
    on(el, 'click', '[data-bk]', b => { const x = el.__rq.menunggu.find(y => y.id === b.dataset.bk); knBukaModal({ req: x }, () => loadRq().catch(e => toast(e.message, 'err'))); });
    on(el, 'click', '[data-tl]', async b => { const x = el.__rq.menunggu.find(y => y.id === b.dataset.tl); const c = await promptDlg('Tolak permintaan', 'Alasan penolakan untuk ' + x.nama, 'Tolak', 'opsional', false); if (c === null) return; try { await api('kn.buka', { req_id: x.id, aksi: 'tolak', catatan: c }); toast('Permintaan ditolak.'); await loadRq(); } catch (e) { toast(e.message, 'err'); } });
    await loadRq(); await knTimBind2(el, 'adm');
  }
};
VIEWS.trainSaya = {
  shell: 'm',
  async render(el, p) {
    const u = S.boot.user; let tab = (p && p.tab) || 'saya', open = {};
    const line = i => '<div class="mrow"><div class="grow"><b style="font-size:13px">' + esc(i.judul) + '</b><div class="muted" style="font-size:11.5px">' + esc(trRange(i.mulai, i.selesai)) + ' · ' + esc(i.status) + (i.sertifikat ? ' · ' + esc(i.sertifikat) : '') + '</div></div><span class="chip ' + PS_CHIP(i.peserta_status) + '">' + esc(i.peserta_status) + (i.nilai ? ' · ' + i.nilai : '') + '</span></div>';
    const card = i => '<div class="card"><div class="wt" style="margin-bottom:4px"><div class="h-title" style="font-size:15px">' + esc(i.judul) + '</div><span class="chip ' + TR_CHIP(i.status) + '">' + esc(i.status) + '</span></div>' +
      '<div class="muted" style="font-size:12px">' + esc(i.kategori) + (i.penyelenggara ? ' · ' + esc(i.penyelenggara) : '') + '</div>' +
      '<div class="row" style="gap:8px;margin:8px 0 2px;font-size:12.5px">' + ic('calendar', 'sm') + esc(trRange(i.mulai, i.selesai)) + '</div>' + (i.lokasi ? '<div class="row" style="gap:8px;font-size:12.5px">' + ic('pin', 'sm') + esc(i.lokasi) + '</div>' : '') +
      '<div class="status-row" style="margin-top:10px"><span class="chip ' + PS_CHIP(i.peserta_status) + '">' + esc(i.peserta_status) + '</span>' + (i.nilai ? '<span>Nilai <b class="mono">' + i.nilai + '</b></span>' : '') + '</div>' +
      (i.sertifikat ? '<div class="reqbox" style="margin:10px 0 0"><div class="t">' + ic('badge', 'sm') + ' Sertifikat: ' + (/^https?:\/\//.test(i.sertifikat) ? '<a href="' + esc(i.sertifikat) + '" target="_blank" rel="noopener" class="link">Buka sertifikat</a>' : esc(i.sertifikat)) + '</div></div>' : '') + '</div>';
    const tiles = (a, b, c2) => '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px"><div class="tile"><div class="lb">' + a[0] + '</div><div class="nm">' + a[1] + '</div></div><div class="tile"><div class="lb">' + b[0] + '</div><div class="nm">' + b[1] + '</div></div><div class="tile"><div class="lb">' + c2[0] + '</div><div class="nm">' + c2[1] + '</div></div></div>';
    const tabs = () => u.canApprove ? '<div class="pills" style="margin:0 0 4px"><button class="pill ' + (tab === 'saya' ? 'on' : '') + '" data-tab="saya">Training Saya</button><button class="pill ' + (tab === 'tim' ? 'on' : '') + '" data-tab="tim">Training Tim</button></div>' : '';
    const mine = async () => { const r = await api('mytr.list'), s = r.ringkas; return tiles(['Total', s.total], ['Lulus', s.selesai], ['Akan datang', s.akan]) + (r.items.length ? r.items.map(card).join('') : '<div class="card empty">' + ic('badge', 'lg') + '<div style="margin-top:8px">Belum ada training yang diikuti.</div></div>'); };
    const tim = async () => { const r = await api('mytr.tim'), s = r.ringkas;
      return tiles(['Anggota', s.anggota], ['Lulus', s.lulus], ['Akan datang', s.akan]) + (r.members.length ? '<div class="card">' + r.members.map(m => '<div data-mem="' + esc(m.id) + '" style="border-top:1px solid var(--line2);padding:10px 0"><button class="listrow" data-tg="' + esc(m.id) + '" style="width:100%;border:0;background:none;padding:0;text-align:left"><span class="grow"><b style="display:block">' + esc(m.nama) + '</b><span class="muted" style="font-size:12px">' + esc(m.jabatan) + ' · ' + m.total + ' training · ' + m.lulus + ' lulus' + (m.akan ? ' · ' + m.akan + ' akan datang' : '') + '</span></span>' + ic(open[m.id] ? 'chevd' : 'chevr') + '</button>' + (open[m.id] ? (m.items.length ? m.items.map(line).join('') : '<div class="muted" style="font-size:12.5px;padding:8px 0">Belum mengikuti training.</div>') : '') + '</div>').join('') + '</div>' : '<div class="card empty">Anda belum memiliki anggota tim.</div>'); };
    const draw = async () => {
      const body = tab === 'tim' ? await tim() : await mine();
      el.innerHTML = mHeader(tab === 'tim' ? 'Training Tim' : 'Training Saya', tab === 'tim' ? 'Pelatihan anggota tim' : 'Pelatihan & sertifikat', { back: true }) + '<div class="m-body">' + tabs() + body + '</div>';
      bindBack(el, 'home');
    };
    await draw();
    on(el, 'click', '[data-tab]', b => { tab = b.dataset.tab; draw().catch(e => toast(e.message, 'err')); });
    on(el, 'click', '[data-tg]', b => { open[b.dataset.tg] = !open[b.dataset.tg]; draw().catch(e => toast(e.message, 'err')); });
  }
};

/* ============================ INSTRUKSI & KOORDINASI HARIAN ============================ */
const INS_CHIP = p => p === 'Penting' ? 'red' : '';
const INS_SAS = { tim: 'Seluruh tim', pilih: 'Orang tertentu', semua: 'Semua karyawan' };
const insWaktu = w => w ? esc(String(w).slice(8, 10) + ' ' + BLN[+String(w).slice(5, 7) - 1] + ' ' + String(w).slice(11, 16)) : '';
const insThread = (list) => list.length ? '<div class="ins-th">' + list.map(b => '<div class="ins-b"><b>' + esc(b.nama) + '</b> <span class="muted" style="font-size:11px">' + insWaktu(b.waktu) + '</span><div>' + esc(b.isi) + '</div></div>').join('') + '</div>' : '';
async function insCompose(cur, done) {
  const m = await apiRetry('ins.meta', {}); const c0 = cur || {}, chosen = {};
  ((cur && cur.sasaran === 'pilih' && cur.penerima_list) || []).forEach(x => { chosen[x.karyawan_id] = 1; });
  const body = fldHtml('ic-j', 'Judul', inp('ic-j', c0.judul || '', 'text', 'maxlength="120" placeholder="mis. Target & koordinasi hari ini"')) +
    '<div class="fgrid">' + fldHtml('ic-t', 'Untuk Tanggal', inp('ic-t', c0.tanggal || m.today, 'date')) + fldHtml('ic-p', 'Prioritas', sel('ic-p', m.prio.map(x => [x, x]), c0.prioritas || 'Biasa')) + '</div>' +
    fldHtml('ic-s', 'Kirim ke', sel('ic-s', [['tim', INS_SAS.tim + ' (bawahan Anda)'], ['pilih', INS_SAS.pilih]].concat(m.admin ? [['semua', INS_SAS.semua]] : []), c0.sasaran || 'tim')) +
    '<div id="ic-pl" class="field" style="display:none"><label class="f">Penerima <span class="muted" id="ic-cnt"></span></label><div style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">' +
    m.team.map(e => '<label class="check" style="display:flex;padding:5px 0"><input type="checkbox" data-ip="' + esc(e.id) + '"' + (chosen[e.id] ? ' checked' : '') + '> ' + esc(e.nama) + ' <span class="muted mono" style="font-size:11px;margin-left:6px">' + esc(e.nik) + '</span></label>').join('') + '</div></div>' +
    fldHtml('ic-i', 'Isi Instruksi / Koordinasi', '<textarea class="in" id="ic-i" maxlength="1500" rows="6" placeholder="Tulis instruksi, prioritas kerja, atau hal yang perlu dikoordinasikan hari ini...">' + esc(c0.isi || '') + '</textarea>');
  const mm = modal({ title: cur ? 'Ubah Instruksi' : 'Instruksi Baru', body, actions: [{ label: 'Batal', onClick: () => true }, { label: cur ? 'Simpan' : 'Kirim', cls: 'primary', latar: true, onClick: async m2 => {
    try { await api('ins.save', { id: cur && cur.id, judul: val('ic-j', m2.el), tanggal: val('ic-t', m2.el), prioritas: val('ic-p', m2.el), sasaran: val('ic-s', m2.el), isi: val('ic-i', m2.el), penerima: $$('[data-ip]', m2.el).filter(x => x.checked).map(x => x.dataset.ip) }); toast(cur ? 'Instruksi diperbarui.' : 'Instruksi terkirim.', 'ok'); if (done) done(); return true; }
    catch (e) { toast(e.message, 'err'); return false; } } }] });
  const root = (mm && mm.el) || document, sync = () => { const v = val('ic-s', root); $('#ic-pl', root).style.display = v === 'pilih' ? '' : 'none'; const n = $$('[data-ip]', root).filter(x => x.checked).length; $('#ic-cnt', root).textContent = '· ' + n + ' dipilih'; };
  root.addEventListener('change', sync); sync();
}
async function insDetail(id, done) {
  const d = await api('ins.get', { id });
  const seen = d.penerima_list.filter(x => x.dibaca).length;
  const body = '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><span class="chip ' + INS_CHIP(d.prioritas) + '">' + esc(d.prioritas) + '</span><span class="chip blue">' + esc(INS_SAS[d.sasaran] || d.sasaran) + '</span><span class="muted" style="font-size:12px">' + esc(fmtDate(d.tanggal)) + ' · oleh ' + esc(d.pengirim) + '</span></div>' +
    '<div style="white-space:pre-wrap;font-size:13.5px">' + esc(d.isi) + '</div>' +
    '<h3 class="h-title" style="margin:16px 0 6px">Status penerima · ' + seen + ' dari ' + d.penerima_list.length + ' sudah memahami</h3>' +
    (d.penerima_list.length ? d.penerima_list.map(x => '<div class="sline"><span><b>' + esc(x.nama) + '</b> <span class="muted" style="font-size:11.5px">' + esc(x.jabatan) + '</span></span><span class="chip ' + (x.dibaca ? 'mint' : 'amber') + '">' + (x.dibaca ? 'Dipahami ' + insWaktu(x.waktu) : 'Belum') + '</span></div>').join('') : '<div class="muted">Tidak ada penerima (tim belum punya bawahan).</div>') +
    '<h3 class="h-title" style="margin:16px 0 6px">Balasan & koordinasi</h3><div id="id-th">' + (insThread(d.balasan) || '<div class="muted" style="font-size:12.5px">Belum ada balasan.</div>') + '</div>' +
    '<div class="row" style="gap:8px;margin-top:10px"><input class="in grow" id="id-r" maxlength="500" placeholder="Tulis balasan..."><button class="btn primary" id="id-s">Kirim</button></div>';
  const acts = [{ label: 'Tutup', onClick: () => { if (done) done(); return true; } }];
  acts.push({ label: 'Hapus', cls: 'danger', onClick: async () => { if (!await confirmDlg('Hapus instruksi?', 'Instruksi "' + esc(d.judul) + '" beserta balasannya akan dihapus.', 'Hapus', true)) return false; try { await api('ins.delete', { id }); toast('Instruksi dihapus.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } });
  acts.push({ label: 'Ubah', cls: 'primary', close: true, onClick: () => { insCompose(d, done); return true; } });
  const mm = modal({ title: d.judul, sub: 'Instruksi harian', body, wide: true, actions: acts });
  const root = (mm && mm.el) || document;
  $('#id-s', root).onclick = async () => { const t = val('id-r', root); if (!t) return; try { const r = await api('myins.reply', { id, isi: t }); ($('#id-th', root)||NUL).innerHTML = insThread(r.balasan); $('#id-r', root).value = ''; } catch (e) { toast(e.message, 'err'); } };
}
VIEWS.instruksiAdm = {
  shell: 'd',
  async render(el) {
    const draw = async () => {
      const r = await apiRetry('ins.list', { semua: true });
      const rows = r.items.map(x => '<tr><td>' + esc(fmtDate(x.tanggal)) + (x.tanggal === r.today ? ' <span class="chip mint">Hari ini</span>' : '') + '</td><td><b>' + esc(x.judul) + '</b> <span class="chip ' + INS_CHIP(x.prioritas) + '">' + esc(x.prioritas) + '</span><div class="muted" style="font-size:11.5px;max-width:420px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.isi) + '</div></td>' +
        '<td>' + esc(INS_SAS[x.sasaran]) + '<div class="muted" style="font-size:11.5px">oleh ' + esc(x.pengirim) + '</div></td><td class="mono">' + x.dibaca + ' / ' + x.penerima + '</td><td class="mono">' + x.balasan + '</td><td class="r"><button class="iconbtn" data-det="' + esc(x.id) + '" aria-label="Detail">' + ic('eye', 'sm') + '</button></td></tr>').join('');
      el.innerHTML = dHead('Instruksi Harian', 'Kirim instruksi dan koordinasi harian ke tim atau seluruh karyawan, lihat siapa yang sudah memahami, dan balas pesan mereka.', '<button class="btn primary sm" id="in-new">' + ic('plus') + 'Instruksi Baru</button>') +
        tblWrap([['Tanggal'], ['Instruksi'], ['Sasaran'], ['Dipahami'], ['Balasan'], ['', 'r']], rows || emptyRow(6, 'Belum ada instruksi.'), '');
    };
    await draw();
    on(el, 'click', '#in-new', () => insCompose(null, draw).catch(e => toast(e.message, 'err')));
    on(el, 'click', '[data-det]', b => insDetail(b.dataset.det, draw).catch(e => toast(e.message, 'err')));
  }
};
const setInsUnread = n => { if (S.insUnread === n) return; S.insUnread = n; const nav = $('#nav'); if (nav && S.ed) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); } };
VIEWS.instruksi = {
  shell: 'm',
  async render(el, p) {
    const u = S.boot.user; let tab = (p && p.tab) || 'terima', data = null;
    const card = i => { const pri = i.prioritas === 'Penting'; return '<div class="insn' + (pri ? ' pri' : '') + '" data-id="' + esc(i.id) + '"><div class="ins-top"><span class="ins-av lg">' + esc(initialsOf(i.pengirim)) + '</span><div class="grow"><b>Instruksi dari ' + esc(i.jabatan || 'Atasan') + '</b><small>' + esc(i.pengirim) + '</small></div><span class="chip ' + (i.hariIni ? 'mint' : '') + '">' + (i.hariIni ? 'Hari ini' : esc(fmtDate(i.tanggal))) + '</span></div>' +
      (pri ? '<div class="ins-flag">' + ic('alert', 'sm') + 'Penting · mohon segera dibaca</div>' : '') +
      '<div class="ins-judul">' + esc(i.judul) + '</div><div class="ins-isi" style="white-space:pre-wrap">' + esc(i.isi) + '</div>' + insThread(i.balasan) +
      '<div class="ins-reply"><input class="in" data-r="' + esc(i.id) + '" maxlength="500" placeholder="Balas / koordinasi..."><button class="ins-send" data-send="' + esc(i.id) + '" aria-label="Kirim">' + ic('send', 'sm') + '</button></div>' +
      (i.dibaca ? '<div class="ins-ok">' + ic('check', 'sm') + 'Sudah Anda pahami</div>' : '<button class="btn primary block" style="margin-top:10px" data-ok="' + esc(i.id) + '">' + ic('check', 'sm') + 'Saya sudah memahami</button>') + '</div>'; };
    const draw = async () => {
      if (tab === 'terima') { data = await api('myins.list'); setInsUnread(data.belum); } else data = await api('ins.list', {});
      const tabs = u.canApprove ? '<div class="pills" style="margin:0 0 4px"><button class="pill ' + (tab === 'terima' ? 'on' : '') + '" data-tab="terima">Diterima' + (S.insUnread ? ' (' + S.insUnread + ')' : '') + '</button><button class="pill ' + (tab === 'kirim' ? 'on' : '') + '" data-tab="kirim">Terkirim</button></div>' : '';
      let list;
      if (tab === 'terima') list = data.items.length ? data.items.map(card).join('') : '<div class="card empty">' + ic('send', 'lg') + '<div style="margin-top:8px">Belum ada instruksi dari atasan.</div></div>';
      else list = data.items.length ? data.items.map(x => '<button class="insn' + (x.prioritas === 'Penting' ? ' pri' : '') + '" data-det="' + esc(x.id) + '" ><div class="wt" style="margin-bottom:2px"><span class="muted" style="font-size:12px">' + esc(fmtDate(x.tanggal)) + ' · ' + esc(INS_SAS[x.sasaran]) + '</span><span class="chip ' + (x.penerima && x.dibaca >= x.penerima ? 'mint' : 'amber') + '">' + x.dibaca + '/' + x.penerima + ' paham</span></div><b>' + esc(x.judul) + '</b><div class="muted" style="font-size:12px;margin-top:2px">' + x.balasan + ' balasan</div></button>').join('') : '<div class="card empty">Belum ada instruksi terkirim.</div>';
      el.innerHTML = mHeader('Instruksi & Koordinasi', 'Pesan harian dari pimpinan Anda', { back: true, right: u.canApprove ? '<button class="btn primary sm" id="in-new">' + ic('plus', 'sm') + 'Kirim</button>' : '' }) + '<div class="m-body">' + tabs + list + '</div>';
      bindBack(el, 'home');
    };
    await draw();
    on(el, 'click', '[data-tab]', b => { tab = b.dataset.tab; draw().catch(e => toast(e.message, 'err')); });
    on(el, 'click', '#in-new', () => insCompose(null, () => { tab = 'kirim'; draw(); }).catch(e => toast(e.message, 'err')));
    on(el, 'click', '[data-det]', b => insDetail(b.dataset.det, () => draw()).catch(e => toast(e.message, 'err')));
    on(el, 'click', '[data-ok]', b => busy(b, async () => { await api('myins.read', { id: b.dataset.ok }); toast('Terima kasih, ditandai dipahami.', 'ok'); await draw(); }));
    const send = async id => { const i = $('[data-r="' + id + '"]', el), t = i && i.value.trim(); if (!t) return; try { await api('myins.reply', { id, isi: t }); await draw(); toast('Balasan terkirim.', 'ok'); } catch (e) { toast(e.message, 'err'); } };
    on(el, 'click', '[data-send]', b => send(b.dataset.send));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.r) send(e.target.dataset.r); });
  }
};

/* =================== PENGINGAT ABSEN =================== */
const dAdd = (s, n) => { const x = new Date(s + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

/* =================== BERITA ACARA KEHADIRAN (fitur mengikuti lisensi) =================== */
const BA_CHIP = { 'Menunggu Atasan': 'amber', 'Ditandatangani Atasan': 'blue', 'Menunggu HRD': 'amber', 'Disetujui HRD': 'mint', 'Ditolak Atasan': 'red', 'Ditolak HRD': 'red', 'Dibatalkan': '' };
const baChip = s => '<span class="chip ' + (BA_CHIP[s] || '') + '">' + esc(s) + '</span>';
const baNote = x => x.ba ? '<div class="muted" style="font-size:11px;margin-top:3px">' + (x.ba.status === 'Menunggu Atasan' ? 'BA menunggu TTD atasan' : 'BA sudah ditandatangani atasan') + '</div>' : '';
function baDetailHtml(b) {
  const r = (l, v) => '<div class="al-row"><span class="muted">' + l + '</span><span style="text-align:right">' + v + '</span></div>';
  return r('Karyawan', '<b>' + esc(b.nama) + '</b> · ' + esc(b.nik) + (b.jabatan ? ' · ' + esc(b.jabatan) : '')) + r('Tanggal kerja', esc(fmtDateLong(b.tanggal))) + r('Jam masuk / pulang', esc(b.jam_masuk) + ' / ' + esc(b.jam_pulang || '-')) + r('Lokasi kerja', esc(b.lokasi)) + r('Penyebab tidak absen', esc(b.alasan)) +
    '<div class="al-row" style="display:block"><div class="muted" style="margin-bottom:3px">Uraian</div>' + esc(b.uraian) + '</div>' + r('Dibuat oleh', esc(b.dibuat_oleh) + ' · ' + esc(b.dibuat_at)) + r('Atasan', esc(b.atasan || '-')) + r('Status', baChip(b.status)) +
    (b.catatan_atasan ? r('Catatan atasan', esc(b.catatan_atasan)) : '') + (b.catatan_hrd ? r('Catatan HRD', esc(b.catatan_hrd)) : '');
}
const baPdfBtn = id => ({ label: 'Unduh PDF', onClick: async () => { try { const r = await api('ba.pdf', { id }); download(r.name, r.mime, r.data); } catch (e) { toast(e.message, 'err'); } return false; } });
const baTtdImg = b => b.ttd ? '<div class="al-row" style="display:block"><div class="muted" style="margin-bottom:4px">Tanda tangan atasan (' + esc(b.atasan) + ', ' + esc(b.ttd_at) + ')</div><img alt="Tanda tangan atasan" src="' + esc(b.ttd) + '" style="height:70px;background:#fff;border-radius:8px;border:1px solid var(--line)"></div>' : '';

async function baDetailDlg(id) {
  const b = await api('ba.get', { id });
  modal({ title: 'Berita acara', sub: b.nomor, wide: true, body: baDetailHtml(b) + baTtdImg(b), actions: [baPdfBtn(id), { label: 'Tutup', cls: 'primary', onClick: () => true }] });
}
/** Peninjauan oleh HRD (dari Monitoring Absensi): terima = dicatat Hadir, tolak = tetap menunggu keputusan alpa. */
async function baReviewDlg(id, done) {
  const b = await api('ba.get', { id }), can = b.status === 'Ditandatangani Atasan' || b.status === 'Menunggu HRD';
  const note = b.status === 'Menunggu Atasan' ? '<div class="al-sub" style="margin:8px 0">Berita acara ini belum ditandatangani atasan, sehingga belum dapat diputuskan.</div>' : (b.status === 'Menunggu HRD' ? '<div class="al-sub" style="margin:8px 0">Karyawan tidak memiliki atasan langsung. Putusan sepenuhnya di tangan HRD.</div>' : '');
  modal({ title: 'Tinjau berita acara', sub: b.nomor, wide: true,
    body: baDetailHtml(b) + baTtdImg(b) + note + (can ? fldHtml('br-c', 'Catatan HRD (wajib bila menolak)', inp('br-c', '', 'text', 'maxlength="200"')) + '<div class="al-sub" style="margin-top:6px">Bila diterima, kehadiran dicatat sesuai jam pada berita acara dan menggantikan status alpa/belum konfirmasi pada tanggal tersebut.</div>' : ''),
    actions: can ? [baPdfBtn(id), { label: 'Tolak', cls: 'danger', onClick: async m => { const c = val('br-c', m.el); if (c.length < 5) { toast('Isi alasan penolakan pada kolom catatan.', 'err'); return false; } try { await api('ba.decide', { id, keputusan: 'tolak', catatan: c }); toast('Berita acara ditolak.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } },
      { label: 'Terima & Catat Hadir', cls: 'primary', onClick: async m => { try { const r = await api('ba.decide', { id, keputusan: 'terima', catatan: val('br-c', m.el) }); toast('Kehadiran dicatat (' + r.absen + ').', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }]
      : [baPdfBtn(id), { label: 'Tutup', cls: 'primary', onClick: () => true }] });
}
/** Atasan memverifikasi dan menandatangani (atau menolak). */
async function baSignDlg(id, done) {
  const b = await api('ba.get', { id });
  let pad = null;
  const m = modal({ title: 'Verifikasi berita acara', sub: b.nomor, wide: true,
    body: baDetailHtml(b) + '<label class="check" style="margin:12px 0 8px;display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="bs-ok" style="margin-top:3px"><span>Saya menyatakan bahwa ' + esc(b.nama) + ' benar hadir bekerja pada tanggal tersebut sesuai keterangan di atas.</span></label>' +
      '<label class="f">Tanda tangan *</label><div style="border:1.5px dashed var(--line);border-radius:12px;background:#fff;touch-action:none"><canvas id="ttd-cv" style="width:100%;height:auto;aspect-ratio:' + TTD_W + '/' + TTD_H + ';display:block;cursor:crosshair"></canvas></div><div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="bs-clr">Hapus Tanda Tangan</button></div>' +
      fldHtml('bs-c', 'Catatan (wajib bila menolak)', inp('bs-c', '', 'text', 'maxlength="200"')),
    actions: [{ label: 'Batal', onClick: () => true },
      { label: 'Tolak', cls: 'danger', onClick: async mm => { const c = val('bs-c', mm.el); if (c.length < 5) { toast('Isi alasan penolakan pada kolom catatan.', 'err'); return false; } try { await api('ba.sign', { id, keputusan: 'tolak', catatan: c }); toast('Berita acara ditolak.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } },
      { label: 'Tanda Tangani', cls: 'primary', onClick: async mm => {
        if (!$('#bs-ok', mm.el).checked) { toast('Centang pernyataan terlebih dahulu.', 'err'); return false; }
        const g = pad.value(); if (!g) { toast('Bubuhkan tanda tangan pada kotak.', 'err'); return false; }
        try { await api('ba.sign', { id, keputusan: 'setuju', ttd: g, catatan: val('bs-c', mm.el) }); toast('Berita acara ditandatangani dan diteruskan ke HRD.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
  pad = ttdPad(m.el); $('#bs-clr', m.el).onclick = () => pad.clear();
}
function baCreateDlg(d, done) {
  const o = d.opsi, multi = d.isAtasan || d.isAdmin;
  if (!multi && !d.tanggalOpsi.length) return toast('Tidak ada tanggal yang perlu dibuatkan berita acara. Berita acara hanya untuk hari kerja tanpa data absen dalam ' + o.maxHari + ' hari terakhir.', 'err');
  const tgl = multi ? inp('ba-t', d.tanggalOpsi[0] || dAdd(o.hariIni, -1), 'date', 'min="' + dAdd(o.hariIni, -o.maxHari) + '" max="' + o.hariIni + '"') : sel('ba-t', d.tanggalOpsi.map(t => [t, fmtDateLong(t)]), d.tanggalOpsi[0]);
  modal({ title: 'Buat berita acara kehadiran', wide: true,
    body: (multi ? fldHtml('ba-k', 'Untuk karyawan', sel('ba-k', [['', 'Diri saya sendiri']].concat(d.karyawanOpsi.map(k => [k.id, k.nama + ' (' + k.nik + ')'])), '')) : '') +
      '<div class="fgrid">' + fldHtml('ba-t', 'Tanggal kerja', tgl) + fldHtml('ba-l', 'Lokasi kerja', sel('ba-l', o.lokasi.map(x => [x, x]), o.lokasi[0])) + fldHtml('ba-jm', 'Jam masuk', inp('ba-jm', o.jamMasuk, 'time')) + fldHtml('ba-jp', 'Jam pulang', inp('ba-jp', o.jamPulang, 'time')) + '</div>' +
      fldHtml('ba-a', 'Penyebab tidak absen', sel('ba-a', o.alasan.map(x => [x, x]), o.alasan[0])) +
      '<label class="f">Uraian kejadian *</label><textarea class="in" id="ba-u" rows="3" maxlength="500" placeholder="Jelaskan kronologinya, misalnya: lupa absen karena langsung rapat pagi di ruang meeting."></textarea>',
    actions: [{ label: 'Batal', onClick: () => true }, { label: 'Kirim ke Atasan', cls: 'primary', onClick: async m => {
      try {
        const r = await api('ba.create', { karyawan_id: multi ? val('ba-k', m.el) : '', tanggal: val('ba-t', m.el), jam_masuk: val('ba-jm', m.el), jam_pulang: val('ba-jp', m.el), lokasi: val('ba-l', m.el), alasan: val('ba-a', m.el), uraian: $('#ba-u', m.el).value });
        toast(r.status === 'Menunggu Atasan' ? 'Berita acara dikirim ke atasan untuk ditandatangani.' : 'Berita acara dikirim ke HRD (tanpa atasan langsung).', 'ok'); if (done) done(); return true;
      } catch (e) { toast(e.message, 'err'); return false; } } }] });
}
async function baRender(el, p, mode) {
  let d = await apiRetry('ba.mine');
  const tabs = [['saya', 'Saya']].concat(d.isAtasan ? [['tim', 'Tim' + (d.perluTtd ? ' (' + d.perluTtd + ')' : '')]] : []).concat(d.isAdmin ? [['semua', 'Semua']] : []);
  let tab = (p && p.tab) || (d.perluTtd ? 'tim' : 'saya'); if (!tabs.some(t => t[0] === tab)) tab = 'saya';
  const item = (b, who) => '<div class="ba-it"><div class="ba-top"><div><b>' + esc(b.nomor) + '</b> ' + baChip(b.status) + '</div><div style="white-space:nowrap">' +
    icoBtn('eye', 'data-bdet="' + b.id + '"', 'Lihat detail') + icoBtn('file', 'data-bpdf="' + b.id + '"', 'Unduh PDF') + (b.bisaTtd ? icoBtn('edit', 'data-bsign="' + b.id + '"', 'Verifikasi dan tanda tangani', 'primary') : '') + (b.bisaBatal ? icoBtn('x', 'data-bcancel="' + b.id + '"', 'Batalkan') : '') + '</div></div>' +
    '<div class="ba-mid">' + (who ? '<b>' + esc(b.nama) + '</b> · ' : '') + esc(fmtDateLong(b.tanggal)) + ' · ' + esc(b.jam_masuk) + (b.jam_pulang ? ' – ' + esc(b.jam_pulang) : '') + '</div><div class="al-sub">' + esc(b.alasan) + ' · ' + esc(b.lokasi) + (b.status === 'Menunggu Atasan' && b.atasan ? ' · menunggu ' + esc(b.atasan) : '') + '</div></div>';
  const draw = () => {
    const list = tab === 'saya' ? d.saya : tab === 'tim' ? d.tim : d.semua, who = tab !== 'saya';
    const body = '<div class="seg" id="ba-tabs">' + tabs.map(t => '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div><div style="margin-top:12px">' + (list.map(b => item(b, who)).join('') || '<div class="muted" style="padding:14px 4px;font-size:13px">Belum ada berita acara.</div>') + '</div>';
    if (mode === 'd') el.innerHTML = dHead('Berita Acara Kehadiran', 'Bukti kehadiran bila karyawan lupa atau tidak bisa absen. Diverifikasi atasan (TTD), lalu diputuskan HRD di Monitoring Absensi.', icoBtn('plus', 'id="ba-new"', 'Buat berita acara', 'primary')) + '<div class="card" style="padding:16px 18px">' + body + '</div>';
    else { el.innerHTML = mHeader('Berita Acara', 'Bukti kehadiran bila lupa absen', { back: true }) + '<div class="m-body"><button class="btn primary block" id="ba-new" style="margin-bottom:12px">' + ic('plus', 'sm') + 'Buat Berita Acara</button>' + body + '</div>'; bindBack(el, 'home'); }
  };
  const reload = async () => { d = await api('ba.mine'); draw(); };
  draw();
  on(el, 'click', '[data-tab]', b => { tab = b.dataset.tab; draw(); });
  on(el, 'click', '#ba-new', () => baCreateDlg(d, reload));
  on(el, 'click', '[data-bdet]', b => busy(b, () => baDetailDlg(b.dataset.bdet)));
  on(el, 'click', '[data-bpdf]', b => busy(b, async () => { try { const r = await api('ba.pdf', { id: b.dataset.bpdf }); download(r.name, r.mime, r.data); } catch (e) { toast(e.message, 'err'); } }));
  on(el, 'click', '[data-bsign]', b => busy(b, () => baSignDlg(b.dataset.bsign, reload)));
  on(el, 'click', '[data-bcancel]', async b => { if (await confirmDlg('Batalkan berita acara?', 'Berita acara ini tidak akan diproses lebih lanjut.', 'Batalkan')) busy(b, async () => { try { await api('ba.cancel', { id: b.dataset.bcancel }); toast('Berita acara dibatalkan.', 'ok'); reload(); } catch (e) { toast(e.message, 'err'); } }); });
}
VIEWS.ba = { shell: 'm', async render(el, p) { await baRender(el, p, 'm'); } };
VIEWS.baAdm = { shell: 'd', async render(el, p) { await baRender(el, p, 'd'); } };


/* ---------- pengingat absen (hanya bila hari ini jadwal masuk dan belum absen) ---------- */
const REM = { timer: null, el: null, hideUntil: 0 };
function remHide() { if (REM.el) { REM.el.remove(); REM.el = null; } }
async function remCheck() {
  const u = S.boot && S.boot.user;
  if (!S.token || !u || u.isVendor) return remHide();
  if (Date.now() < REM.hideUntil || S.view === 'absen') return remHide();
  let t; try { t = await api('att.today'); } catch (e) { return; }
  const hm = s => { const a = String(s || '').split(':'); return (+a[0]) * 60 + (+a[1] || 0); };
  const now = hm(t.jam), jm = hm(t.jamMasuk), jp = hm(t.jamPulang || '17:00');
  if (!(t.state === 'belum' && !t.libur && !t.akhirPekan && now >= jm - 15 && now < jp)) return remHide();
  const text = now < jm ? 'Jadwal masuk hari ini pukul ' + t.jamMasuk + '. Jangan lupa absen masuk.' : 'Anda belum absen masuk hari ini (jadwal masuk ' + t.jamMasuk + '). Segera absen.';
  if (!REM.el) { REM.el = document.createElement('div'); REM.el.className = 'rem-bar'; document.body.appendChild(REM.el); on(REM.el, 'click', '[data-rgo]', () => { remHide(); go('absen'); }); on(REM.el, 'click', '[data-rx]', () => { REM.hideUntil = Date.now() + 30 * 60 * 1000; remHide(); }); }
  REM.el.innerHTML = '<span>' + esc(text) + '</span><span class="rem-act"><button class="btn primary sm" data-rgo>Absen Sekarang</button><button class="btn sm" data-rx>Tutup</button></span>';
}
function remLoop() { remCheck().finally(() => { REM.timer = setTimeout(remLoop, REM.el ? 90000 : 300000); }); }
function remInit() {
  if (REM.timer) return;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) remCheck(); });
  REM.timer = setTimeout(remLoop, 5000);
}

/* ---------- Memo di bagian atas beranda (semua peran). Silang = hilang dari beranda saja. ---------- */
const memoList = () => (S.boot && S.boot.pengumuman && S.boot.pengumuman.beranda) || [];
const memoIsi = () => memoList().map(a => '<div class="memo-top" data-memo="' + esc(a.id) + '"><span class="mt-ic">' + ic('megaphone', 'sm') + '</span><button type="button" class="mt-body" data-memo-open><b>' + esc(a.judul) + '</b><span>' + esc(a.isi) + '</span></button><button type="button" class="mt-x" data-memo-x aria-label="Tutup memo" title="Tutup">&times;</button></div>').join('');
function memoWrap() { return '<div class="memo-wrap">' + memoIsi() + '</div>'; }
function memoPaint() { $$('.ann-wrap').forEach(w => { w.innerHTML = annIsi(); }); $$('.memo-wrap').forEach(w => { const h = memoIsi(); if (w.innerHTML !== h) w.innerHTML = h; }); }
function memoBaca(id) { const an = S.boot && S.boot.pengumuman; if (!an) return; an.beranda = (an.beranda || []).filter(a => a.id !== id); an.terbaru = (an.terbaru || []).filter(a => a.id !== id); bootSave(); memoPaint(); }
function memoRefresh() {
  if (!S.boot) return;
  rawApi('ann.list').then(r => {
    if (!S.boot || !r || !r.items) return;
    const batas = new Date(Date.now() - 30 * 86400000 + 7 * 3600000).toISOString().slice(0, 10);
    S.boot.pengumuman = { belumDibaca: r.belumDibaca, terbaru: r.items.filter(a => !a.dibaca && !a.ditutup).slice(0, 3), beranda: r.items.filter(a => !a.ditutup && !a.dibaca && a.tgl >= batas).slice(0, 3) };
    bootSave(); memoPaint();
  }).catch(() => {});
}
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-hann]'); if (!b) return;
  const an = S.boot && S.boot.pengumuman, it = an && an.terbaru.find(a => a.id === b.dataset.hann); if (!it) return;
  annDetail(it); it.dibaca = true; an.belumDibaca = Math.max(0, an.belumDibaca - 1); memoBaca(it.id);
  api('ann.read', { id: it.id }).catch(() => {});
});
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-memo-x],[data-memo-open]'); if (!t) return;
  const card = t.closest('[data-memo]'), an = S.boot && S.boot.pengumuman, it = memoList().find(a => a.id === card.dataset.memo); if (!it) return;
  if (t.hasAttribute('data-memo-x')) {
    badgeBuangMemo();
    const lama = an.beranda.slice(); an.beranda = lama.filter(a => a.id !== it.id); bootSave(); memoPaint();
    kirim(() => api('ann.tutup', { id: it.id }), { gagal: () => { an.beranda = lama; bootSave(); memoPaint(); } });
    return;
  }
  // dibuka: hilang dari beranda, tetap ada di Pengumuman
  an.beranda = an.beranda.filter(a => a.id !== it.id); bootSave(); memoPaint();
  annDetail(it);
  if (!it.dibaca) { it.dibaca = true; an.belumDibaca = Math.max(0, an.belumDibaca - 1); bootSave(); api('ann.read', { id: it.id }).catch(() => {}); }
});
VIEWS.tindakan = tindView('d');
VIEWS.tindakanM = tindView('m');
const _dashMemo = VIEWS.dash.render;
VIEWS.dash.render = async function (el, p) {
  await _dashMemo.call(this, el, p);
  if (S.view === 'dash' && !$('.memo-wrap', el)) { const at = $('#abs-alert', el) || $('.pg-head', el); if (at) at.insertAdjacentHTML(at.id ? 'beforebegin' : 'afterend', memoWrap()); else el.insertAdjacentHTML('afterbegin', memoWrap()); }
};
/* Detail karyawan diambil saat kursor/jari menyentuh baris, jadi saat diklik sudah siap. */
document.addEventListener('pointerdown', ev => {
  if (S.view !== 'emp' && S.view !== 'dash') return;
  const t = ev.target.closest && ev.target.closest('[data-row],[data-d],[data-emp]'); if (!t) return;
  const id = t.dataset.row || t.dataset.d || t.dataset.emp; if (id) prefetch('emp.get', { id });
}, { passive: true });

/* ---------- Dashboard: profil tenaga kerja (HR & Super Admin) ---------- */
const DM_WARNA = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];
function dmKosong(g) { return g.kosong.length ? '<button type="button" class="dm-kosong" data-dm="' + g.key + ':-1">' + g.kosong.length + ' belum diisi</button>' : ''; }
function dmBar(g) {
  const max = Math.max.apply(null, g.items.map(x => x.idx.length).concat(1));
  return g.items.length ? '<div class="dm-bars">' + g.items.map((x, i) => '<button type="button" class="dm-row" data-dm="' + g.key + ':' + i + '" title="' + esc(x.l) + ': ' + x.idx.length + ' orang"><span class="l">' + esc(x.l) + '</span><span class="t"><i style="width:' + (x.idx.length / max * 100) + '%"></i></span><b>' + x.idx.length + '</b></button>').join('') + '</div>' : '<div class="dm-none">Belum ada data.</div>';
}
function dmCol(g) {
  const max = Math.max.apply(null, g.items.map(x => x.idx.length).concat(1));
  return g.items.length ? '<div class="dm-cols">' + g.items.map((x, i) => '<button type="button" class="dm-c" data-dm="' + g.key + ':' + i + '" title="' + esc(x.l) + ': ' + x.idx.length + ' orang"><b>' + x.idx.length + '</b><span class="t"><i style="height:' + (x.idx.length / max * 100) + '%"></i></span><small>' + esc(x.l) + '</small></button>').join('') + '</div>' : '<div class="dm-none">Belum ada data.</div>';
}
function dmDonut(g) {
  const tot = g.items.reduce((s, x) => s + x.idx.length, 0); if (!tot) return '<div class="dm-none">Belum ada data.</div>';
  const R = 44, K = 2 * Math.PI * R; let off = 0;
  const arcs = g.items.map((x, i) => { const len = x.idx.length / tot * K, sela = g.items.length > 1 ? 2 : 0;
    const c = '<circle cx="60" cy="60" r="' + R + '" fill="none" stroke="' + DM_WARNA[i % 5] + '" stroke-width="16" stroke-dasharray="' + Math.max(0.5, len - sela) + ' ' + (K - Math.max(0.5, len - sela)) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 60 60)" data-dm="' + g.key + ':' + i + '"><title>' + esc(x.l) + ': ' + x.idx.length + ' orang</title></circle>'; off += len; return c; }).join('');
  return '<div class="dm-donut"><svg viewBox="0 0 120 120" role="img" aria-label="' + esc(g.title) + '">' + arcs + '<text x="60" y="65" text-anchor="middle">' + tot + '</text></svg><div class="dm-legend">' +
    g.items.map((x, i) => '<button type="button" data-dm="' + g.key + ':' + i + '"><i style="background:' + DM_WARNA[i % 5] + '"></i><span>' + esc(x.l) + '</span><b>' + x.idx.length + '</b><small>' + Math.round(x.idx.length / tot * 100) + '%</small></button>').join('') + '</div></div>';
}
function dmTren(t) {
  const max = Math.max.apply(null, t.map(x => Math.max(x.masuk, x.keluar)).concat(1));
  const bar = (n, w, lb) => '<i style="height:' + (n / max * 100) + '%;background:' + w + '" title="' + lb + ': ' + n + '">' + (n ? '<em>' + n + '</em>' : '') + '</i>';
  return '<div class="dm-key"><span><i style="background:' + DM_WARNA[0] + '"></i>Masuk</span><span><i style="background:' + DM_WARNA[1] + '"></i>Keluar</span></div><div class="dm-trend">' +
    t.map(x => { const nb = BLN_FULL[+x.bulan.slice(5, 7) - 1]; return '<div><span class="t">' + bar(x.masuk, DM_WARNA[0], 'Masuk ' + nb) + bar(x.keluar, DM_WARNA[1], 'Keluar ' + nb) + '</span><small>' + nb.slice(0, 3) + '</small></div>'; }).join('') + '</div>';
}
function demografiEl(d) {
  const G = {}; [['dept', 'Karyawan per Departemen'], ['jk', 'Jenis Kelamin'], ['status', 'Status Karyawan'], ['umurG', 'Sebaran Umur'], ['masaG', 'Masa Kerja'], ['didik', 'Pendidikan Terakhir'], ['kab', 'Wilayah: Kabupaten/Kota'], ['kec', 'Wilayah: Kecamatan'], ['prov', 'Wilayah: Provinsi'], ['nikah', 'Status Pernikahan'], ['agama', 'Agama'], ['jabatan', 'Jabatan']]
    .forEach(a => { G[a[0]] = Object.assign({ key: a[0], title: a[1] }, d[a[0]]); });
  const box = document.createElement('div'); box.id = 'demo';
  const card = (g, body, cls) => '<div class="card dm-card ' + (cls || '') + '"><div class="dm-h"><h3>' + esc(g.title) + '</h3>' + dmKosong(g) + '</div>' + body + '</div>';
  const kpi = (cls, icon, label, angka, ket) => '<div class="dm-kpi ' + cls + '"><span>' + ic(icon) + '</span><div><small>' + label + '</small><b>' + angka + '</b><small>' + ket + '</small></div></div>';
  const wil = ['kab', 'kec', 'prov'].filter(k => G[k].items.length);
  box.innerHTML = '<div class="sect" style="margin-top:22px">Profil Tenaga Kerja</div>' +
    '<div class="dm-kpis">' + kpi('k1', 'users', 'Total Karyawan', d.total, d.pria + ' pria · ' + d.wanita + ' wanita') + kpi('k2', 'user', 'Rata-rata Umur', d.umur == null ? '-' : dfmt(d.umur) + ' th', 'karyawan aktif') +
    kpi('k3', 'clock', 'Rata-rata Masa Kerja', d.masa == null ? '-' : dfmt(d.masa) + ' th', d.baruTahun + ' masuk tahun ini') + (d.kontrakHabis == null ? kpi('k4', 'building', 'Departemen', G.dept.items.length, 'berisi karyawan') : kpi('k4', 'file', 'Kontrak Segera Habis', d.kontrakHabis, 'perlu ditinjau')) + '</div>' +
    '<div class="dm-grid">' + card(G.dept, dmBar(G.dept), 'w2') + card(G.jk, dmDonut(G.jk)) +
    card({ title: 'Karyawan Masuk & Keluar (12 bulan)', kosong: [] }, dmTren(d.tren), 'w2') + card(G.status, dmDonut(G.status)) +
    card(G.umurG, dmCol(G.umurG)) + card(G.masaG, dmCol(G.masaG)) + card(G.didik, dmCol(G.didik)) +
    '<div class="card dm-card"><div class="dm-h"><h3>Wilayah Tempat Tinggal</h3><span class="dm-ko"></span></div>' + (wil.length ? '<div class="segc dm-seg">' + wil.map((k, i) => '<button type="button" data-wil="' + k + '" class="' + (i ? '' : 'on') + '">' + { kab: 'Kab/Kota', kec: 'Kecamatan', prov: 'Provinsi' }[k] + '</button>').join('') + '</div><div class="dm-wil"></div>' : '<div class="dm-none">Belum ada data alamat (kabupaten/kecamatan/provinsi). Karyawan bisa mengisinya dari profil.</div>') + '</div>' +
    card(G.nikah, dmDonut(G.nikah)) + card(G.agama, dmBar(G.agama)) +
    card(G.jabatan, dmBar(G.jabatan)) +
    '<div class="card dm-card w2"><div class="dm-h"><h3>Karyawan Terbaru</h3><button class="linkbtn" type="button" data-dmgo="emp">Semua karyawan</button></div>' + d.baru.map(x => '<button type="button" class="dm-person" data-emp="' + esc(x.id) + '"><span class="avatar sm">' + esc(x.initials) + '</span><span class="grow"><b>' + esc(x.nama) + '</b><small>' + esc([x.jabatan, x.dept].filter(Boolean).join(' · ')) + '</small></span><span class="dm-tgl">' + esc(x.tgl ? fmtDate(x.tgl) : '-') + '</span><span class="chip">' + esc(x.status || '-') + '</span></button>').join('') + '</div></div>';
  const gambarWil = k => { const w = $('.dm-wil', box); if (!w) return; w.innerHTML = dmBar(G[k]); $('.dm-ko', box).innerHTML = dmKosong(G[k]); };
  if (wil.length) gambarWil(wil[0]);
  box.addEventListener('click', ev => {
    const w = ev.target.closest('[data-wil]'); if (w) { $$('[data-wil]', box).forEach(b => b.classList.toggle('on', b === w)); gambarWil(w.dataset.wil); return; }
    if (ev.target.closest('[data-dmgo]')) { go('emp'); return; }
    const p = ev.target.closest('.dm-person'); if (p) { ev.stopPropagation(); go('empDetail', { id: p.dataset.emp }); return; }
    const s = ev.target.closest('[data-dm]'); if (!s) return;
    const a = s.dataset.dm.split(':'), g = G[a[0]], it = +a[1] < 0 ? { l: 'Belum diisi', idx: g.kosong } : g.items[+a[1]];
    const m = modal({ title: g.title + ': ' + it.l, sub: it.idx.length + ' karyawan', wide: true, noFocus: true,
      body: '<div>' + it.idx.map(i => d.orang[i]).map(o => '<button type="button" class="dm-person" data-orang="' + esc(o[0]) + '"><span class="grow"><b>' + esc(o[1]) + '</b><small>' + esc([o[2], o[3]].filter(Boolean).join(' · ')) + '</small></span>' + ic('chevr', 'sm') + '</button>').join('') + '</div>',
      actions: [{ label: 'Tutup', cls: 'primary', onClick: () => true }] });
    $$('[data-orang]', m.el).forEach(b => { b.onclick = () => { $('#modal-root').innerHTML = ''; go('empDetail', { id: b.dataset.orang }); }; });
  });
  return box;
}
const _dashDemo = VIEWS.dash.render;
VIEWS.dash.render = async function (el, p) {
  const minta = apiRetry('dash.demografi').catch(() => null);
  await _dashDemo.call(this, el, p);
  const d = await minta;
  if (d && d.orang && S.view === 'dash' && el.isConnected && !$('#demo', el)) el.appendChild(demografiEl(d));
};
