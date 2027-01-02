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

/* Modal kecil berisi form. fields: [{id,label,type,value,opts:[[v,t]],rp,full,ph}] */
function formHtml(fields) {
  return '<div class="grid2 pform">' + fields.map(f => {
    const id = 'f-' + f.id, v = f.value == null ? '' : f.value;
    const c = f.type === 'select' ? '<select class="in" id="' + id + '">' + f.opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>'
      : f.type === 'check' ? '<label class="check"><input type="checkbox" id="' + id + '"' + (v ? ' checked' : '') + '> ' + esc(f.ph || 'Ya') + '</label>'
      : '<input class="in' + (f.rp ? ' mono' : '') + '" id="' + id + '" type="' + (f.type || 'text') + '"' + (f.rp ? ' data-rp inputmode="numeric"' : '') + ' value="' + esc(f.rp && v !== '' ? rpFmt(v) : v) + '" placeholder="' + esc(f.ph || '') + '">';
    return '<div class="field' + (f.full ? ' span2' : '') + '"' + (f.full ? ' style="grid-column:1/-1"' : '') + '><label class="f" for="' + id + '">' + esc(f.label) + '</label>' + c + '</div>';
  }).join('') + '</div>';
}
const fv = (root, id) => { const e = $('#f-' + id, root); return !e ? '' : e.type === 'checkbox' ? e.checked : e.hasAttribute('data-rp') ? rpNum(e.value) : e.value.trim(); };
const tbl = (head, rows, num, empty) => '<div class="tbl-wrap"><table class="t"><thead><tr>' + head.map((h, i) => '<th' + ((num || []).includes(i) ? ' class="r"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' +
  (rows.length ? rows.map(r => '<tr>' + r.map((x, i) => '<td' + ((num || []).includes(i) ? ' class="r mono"' : '') + '>' + x + '</td>').join('') + '</tr>').join('') : '<tr><td class="empty" colspan="' + head.length + '">' + (empty || 'Tidak ada data.') + '</td></tr>') + '</tbody></table></div>';
const who = x => '<b>' + esc(x.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.nik) + (x.jabatan ? ' · ' + esc(x.jabatan) : '') + '</div>';
const pickRows = (list, sub) => list.map(x => ({ id: x.id, nama: x.nama, sub: x.nik + (sub ? ' · ' + sub(x) : '') }));
/* Saringan cabang / departemen / level / jadwal. */
const FILT = [['cabang', 'Semua cabang'], ['departemen', 'Semua departemen'], ['level', 'Semua level'], ['jadwal', 'Semua jadwal']];
const filtHtml = items => '<div class="pfilt">' + FILT.map(f => { const v = [...new Set(items.map(x => x[f[0]]).filter(Boolean))].sort(); return v.length > 1 ? '<select class="in" data-filt="' + f[0] + '"><option value="">' + f[1] + '</option>' + v.map(x => '<option>' + esc(x) + '</option>').join('') + '</select>' : ''; }).join('') + '</div>';
/* pickList + saringan: hanya karyawan yang tampil yang tercentang setelah saringan berubah. */
function pickFiltered(box, items, toRow, on0, onChange) {
  box.innerHTML = filtHtml(items) + '<div data-pl2></div>';
  const api2 = { sel: new Set(on0) };
  const draw = () => {
    const f = {}; $$('[data-filt]', box).forEach(s => { if (s.value) f[s.dataset.filt] = s.value; });
    const list = items.filter(x => Object.keys(f).every(k => x[k] === f[k])), host = $('[data-pl2]', box), fresh = host.cloneNode(false); host.replaceWith(fresh);
    api2.sel = pickList(fresh, list.map(toRow), list.map(x => x.id).filter(id => Object.keys(f).length ? !items.find(y => y.id === id).off : api2.sel.has(id)), onChange);
  };
  $$('[data-filt]', box).forEach(s => s.onchange = draw);
  draw();
  return api2;
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const PAY_MENU = [
  ['Gaji', [['jalan', 'wallet', 'Jalankan Payroll'], ['bayar', 'send', 'Pembayaran'], ['slip', 'slip', 'Slip Gaji'], ['thr', 'gift', 'THR & Bonus'], ['komponen', 'sliders', 'Ubah Komponen'], ['impor', 'upload', 'Impor Payroll'], ['mantan', 'user', 'Mantan Karyawan'], ['laporan', 'sheet', 'Laporan'], ['riwayat', 'history', 'Riwayat & Transfer']]],
  ['Pajak & BPJS', [['rekap', 'file', 'Rekap Pajak & BPJS'], ['pajak', 'target', 'Kalkulator Pajak'], ['ulang', 'refresh', 'Hitung Ulang Pajak'], ['dtp', 'shield', 'PPh 21 DTP'], ['npp', 'building', 'Transaksi NPP'], ['tarif', 'log', 'Tarif BPJS & PTKP']]],
  ['Pengaturan', [['atur', 'sliders', 'Pengaturan Payroll'], ['profil', 'badge', 'Gaji per Karyawan'], ['tarifLembur', 'clock', 'Tarif Lembur']]]
];
const PAY_TITLE = {}; PAY_MENU.forEach(g => g[1].forEach(x => { PAY_TITLE[x[0]] = x[2]; }));
Object.assign(PAY_TITLE, { slip: 'Slip Gaji Karyawan', laporan: 'Laporan Rekap Gaji', template: 'Setting Template Laporan Gaji', rekap: 'Rekap Pajak & BPJS', riwayat: 'Riwayat Payroll & Transfer', detail: '' });
const LAP = [
  ['Gaji', [['rekap', 'Rekap Gaji'], ['detail', 'Detail Gaji'], ['departemen', 'Ringkasan per Organisasi'], ['komponen', 'Rekap Komponen'], ['harian', 'Tunjangan & Potongan Harian'], ['banding', 'Perbandingan Bulan Lalu'], ['thr', 'Laporan THR'], ['tahunan', 'Detail Gaji Tahunan']]],
  ['Pajak', [['pph', 'PPh 21 Bulanan'], ['a1', 'Ringkasan 1721-A1']]],
  ['BPJS', [['bpjskes', 'BPJS Kesehatan'], ['bpjstk', 'BPJS Ketenagakerjaan']]],
  ['SDM', [['sdm', 'Data Payroll Karyawan']]],
  ['Kehadiran', [['hadir', 'Kehadiran Periode Payroll']]],
  ['Lembur', [['lembur', 'Lembur']]],
  ['Reimbursement', [['reimburse', 'Reimbursement']]],
  ['Pinjaman', [['piutang', 'Potongan Pinjaman']]]
];

/* Kolom Rekap Gaji (urutan sama dengan server) untuk template laporan. */
const REK = [['nik', 'No. Induk'], ['nama', 'Nama Karyawan'], ['departemen', 'Departemen'], ['bruto', 'Gaji Bruto'], ['bpjs', 'Potongan BPJS'], ['pph', 'PPh 21'], ['lain', 'Potongan Lain'], ['neto', 'Gaji Neto'], ['rekening', 'Nomor Rekening']];
/** Saring kolom (template) dan baris (pencarian); total dihitung ulang dari baris yang tampil. */
function repView(d, tpl, jenis, q) {
  let idx = d.head.map((_, i) => i);
  if (jenis === 'rekap') idx = idx.filter(i => REK[i] && tpl.kolom.indexOf(REK[i][0]) >= 0);
  const rows = q ? d.rows.filter(r => r.join(' ').toLowerCase().includes(q)) : d.rows;
  let total = d.total && rows.length ? d.total.slice() : null;
  if (total && q) total = total.map((x, i) => typeof x === 'number' ? Math.round(rows.reduce((a, r) => a + (Number(r[i]) || 0), 0) * 10) / 10 : x);
  if (total && total.length) total[idx[0]] = 'TOTAL';
  return { judul: d.judul, idx, head: idx.map(i => d.head[i]), rows: rows.map(r => idx.map(i => r[i])), total: total ? idx.map(i => total[i]) : null, uang: idx.map((i, n) => d.uang.indexOf(i) >= 0 ? n : -1).filter(n => n >= 0) };
}
function repCell(x, i, uang) { return x === '' || x == null ? '' : uang.indexOf(i) >= 0 && typeof x === 'number' ? rp(x) : /^\d{4}-\d\d-\d\d$/.test(x) ? esc(fmtDate(x)) : esc(x); }
/** HR memperbaiki status kehadiran per tanggal (mis. bulan pertama memakai aplikasi), lalu gaji dihitung ulang. */
async function koreksiHadir(periode, id, selesai) {
  const d = await api('att.koreksiGet', { periode, karyawan_id: id });
  const kunci = d.status === 'Disetujui' || d.status === 'Dikunci';
  const OPS = [['', 'Belum ada data'], ['hadir', 'Hadir'], ['dinas', 'Dinas luar'], ['sakit', 'Sakit'], ['cuti', 'Cuti'], ['izin', 'Izin (dibayar)'], ['izin_potong', 'Izin (potong gaji)'], ['alpa', 'Alpa']];
  const row = x => '<tr><td data-l="Tanggal">' + esc(fmtDate(x.tanggal)) + (x.sebelum ? ' <span class="chip">Sebelum aplikasi</span>' : '') + '</td><td data-l="Status">' + (x.gps ? '<span class="chip mint">Absen GPS ' + esc(x.jam) + '</span>' : x.depan || kunci ? '<span class="muted">' + esc((OPS.find(o => o[0] === x.status) || OPS[0])[1]) + '</span>' : '<select class="in" data-kd="' + x.tanggal + '" data-awal="' + x.status + '">' + OPS.filter(o => o[0] || !x.status).map(o => '<option value="' + o[0] + '"' + (o[0] === x.status ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>') + '</td></tr>';
  const md = modal({ title: 'Koreksi kehadiran · ' + d.nama, wide: true, noFocus: true,
    body: (kunci ? '<div class="pv-note amber">' + ic('lock', 'sm') + '<span>Payroll periode ini sudah ' + esc(d.status.toLowerCase()) + '. Buka kembali periode untuk mengubah.</span></div>' : '<div style="margin-bottom:10px"><button type="button" class="btn sm" data-semua>Tandai semua Alpa / kosong sebagai Hadir</button></div>') +
      '<div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Tanggal</th><th>Status</th></tr></thead><tbody>' + d.days.map(row).join('') + '</tbody></table></div>' +
      (kunci ? '' : '<div class="field" style="margin-top:12px"><label class="f">Alasan koreksi</label><input class="in" data-als maxlength="200" placeholder="Mis. aplikasi baru dipakai pertengahan bulan"></div>'),
    actions: kunci ? [{ label: 'Tutup', cls: 'primary' }] : [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async mm => {
      const ubah = $$('[data-kd]', mm.el).filter(s => s.value && s.value !== s.dataset.awal).map(s => ({ tanggal: s.dataset.kd, status: s.value }));
      const alasan = $('[data-als]', mm.el).value.trim();
      if (!ubah.length) { toast('Tidak ada perubahan.'); return false; }
      if (alasan.length < 3) { toast('Isi alasan koreksi.', 'err'); return false; }
      try {
        const r = await api('att.koreksiSave', { periode, karyawan_id: id, ubah, alasan });
        if (r.status === 'Dihitung') await api('pay.recalc', { periode });
        toast(r.n + ' hari diperbarui' + (r.status === 'Dihitung' ? ', gaji dihitung ulang.' : '.'), 'ok'); selesai(); return true;
      } catch (e) { toast(e.message, 'err'); return false; }
    } }] });
  const sm = $('[data-semua]', md.el); if (sm) sm.onclick = () => $$('[data-kd]', md.el).forEach(s => { if (s.value === '' || s.value === 'alpa') s.value = 'hadir'; });
}
function repTable(x, wrap, cls) {
  const num = i => x.rows.length && typeof x.rows[0][i] === 'number';
  const judulBaris = Math.max(0, x.head.findIndex(h => /^nama/i.test(h)));
  const tr = (r, tag) => '<tr>' + r.map((v, i) => { const cls = [num(i) ? 'r mono' : '', tag === 'td' && i === judulBaris ? 'rsp-title' : ''].join(' ').trim(); return '<' + tag + (cls ? ' class="' + cls + '"' : '') + (i !== judulBaris && v !== '' && (tag === 'td' || typeof v === 'number') ? ' data-l="' + esc(x.head[i]) + '"' : '') + '>' + repCell(v, i, x.uang) + '</' + tag + '>'; }).join('') + '</tr>';
  return '<div class="' + wrap + '"><table class="' + cls + '"><thead><tr>' + x.head.map((h, i) => '<th' + (num(i) ? ' class="r"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    (x.rows.length ? x.rows.map(r => tr(r, 'td')).join('') : '<tr><td class="empty" colspan="' + Math.max(1, x.head.length) + '">Tidak ada data.</td></tr>') + '</tbody>' + (x.total ? '<tfoot>' + tr(x.total, 'th') + '</tfoot>' : '') + '</table></div>';
}
function repSign(tpl) { return '<div class="pv-sign">' + ['Dibuat oleh,', 'Diperiksa oleh,', 'Disetujui oleh,'].map((l, i) => '<div><span>' + l + '</span><b>' + esc(tpl.signers[i].nama || ' ') + '</b><small>' + esc(tpl.signers[i].jabatan || ' ') + '</small></div>').join('') + '</div>'; }
/** Cetak dokumen lewat bingkai tersembunyi; di dialog cetak pilih "Simpan sebagai PDF". */
function printDoc(html) {
  $$('iframe.pv-print').forEach(f => f.remove());
  const f = document.createElement('iframe'); f.className = 'pv-print'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const d = f.contentDocument; d.open(); d.write(html); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Pencetakan tidak tersedia di perangkat ini.', 'err'); } }, 250);
}
function cetakLaporan(x, t, label, ttd) {
  const tpl = t.tpl, size = { A4: 'A4', f4: '215mm 330mm', letter: 'letter' }[tpl.ukuran] || 'A4';
  const sz = tpl.ukuran === 'f4' ? (tpl.orientasi === 'portrait' ? '215mm 330mm' : '330mm 215mm') : size + ' ' + tpl.orientasi;
  printDoc('<!doctype html><title>' + esc((x.judul + ' ' + label).replace(/[^A-Za-z0-9 ]+/g, ' ')) + '</title><style>@page{size:' + sz + ';margin:12mm}body{font-family:Arial,sans-serif;color:#111;font-size:' + (x.head.length > 9 ? 8 : 10) + 'px;margin:0}' +
    'h1{font-size:15px;margin:0}.kop{display:flex;gap:10px;align-items:center;border-bottom:2px solid #312e81;padding-bottom:8px;margin-bottom:10px}.kop img{height:36px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:4px 5px;text-align:left}th{background:#eef2ff}.r{text-align:right;white-space:nowrap}thead{display:table-header-group}tr{page-break-inside:avoid}' +
    '.pv-sign{display:flex;justify-content:space-between;margin-top:26px;page-break-inside:avoid}.pv-sign div{width:28%;display:flex;flex-direction:column}.pv-sign b{margin-top:52px;border-top:1px solid #111;padding-top:4px}</style>' +
    (tpl.kop ? '<div class="kop">' + (t.logo ? '<img src="' + esc(t.logo) + '" alt="">' : '') + '<div><h1>' + esc(t.perusahaan) + '</h1><div>' + esc(x.judul) + ' · ' + esc(label) + '</div></div></div>' : '<h1>' + esc(x.judul) + ' · ' + esc(label) + '</h1><br>') +
    repTable(x, 'w', 't') + (ttd && tpl.ttd ? repSign(tpl) : ''));
}
/* Pratinjau slip di layar dan cetak struk 80 mm. */
const SLIP_PRINT = 'body{font-family:Arial,sans-serif;font-size:10px;color:#000;margin:0}.sl-head,.sl-co{display:block;text-align:center}.sl-co img{height:28px}.sl-rhs{display:inline-block;border:1px solid #000;font-weight:bold;letter-spacing:2px;padding:1px 6px;margin:4px 0}.sl-ttl{text-align:center;border-bottom:1px dashed #000;padding-bottom:4px}.sl-ttl b,.sl-ttl span,.sl-co b,.sl-co span{display:block}.sl-info div,.sl-row{display:flex;justify-content:space-between;gap:6px}.sl-info{border-bottom:1px dashed #000;padding:4px 0}.sl-cols h4{margin:6px 0 2px;font-size:10px}.sl-row.t{border-top:1px dashed #000;font-weight:bold}.sl-thp{display:flex;justify-content:space-between;font-weight:bold;font-size:12px;border-top:2px solid #000;border-bottom:2px solid #000;padding:5px 0;margin-top:6px}.sl-ft{font-size:8px;text-align:center;margin-top:6px}.sl-ft span{display:block}';
function slipPreview(d, struk) {
  const k = d.karyawan, logo = brandLogo();
  const row = (a, b, c) => '<div class="sl-row' + (c ? ' ' + c : '') + '"><span>' + esc(a) + '</span><b>' + rp(b) + '</b></div>';
  const inf = (a, b) => '<div><span>' + a + '</span><b>' + esc(b) + '</b></div>';
  return '<div class="slip-doc' + (struk ? ' struk' : '') + '"><div class="sl-head"><div class="sl-co">' + (logo ? '<img src="' + esc(logo) + '" alt="">' : '') + '<div><b>' + esc(d.perusahaan) + '</b>' + (d.alamat ? '<span>' + esc(d.alamat) + '</span>' : '') + '</div></div><div class="sl-ttl"><span class="sl-rhs">RAHASIA</span><b>SLIP GAJI KARYAWAN</b><span>Periode: ' + esc(d.label) + '</span></div></div>' +
    '<div class="sl-info">' + inf('Nama Karyawan', k.nama) + inf('Status PTKP', k.ptkp) + inf('No. Induk', k.nik) + inf('Hari Hadir', k.hm + ' / ' + k.hs + ' hari') + inf('Departemen', k.departemen || k.jabatan || '-') + inf('Rekening', ((k.bank || '') + ' ' + k.rekening).trim()) + '</div>' +
    '<div class="sl-cols"><div><h4>Penerimaan</h4>' + d.pendapatan.map(x => row(x.n, x.v)).join('') + row('Total Bruto', d.totalBruto, 't') + '</div><div><h4>Potongan</h4>' + d.potongan.map(x => row(x.n, x.v)).join('') + row('Total Potongan', d.totalPotongan, 't') + '</div></div>' +
    '<div class="sl-thp"><span>Gaji Bersih Diterima (Take Home Pay)</span><b>' + rp(d.neto) + '</b></div>' +
    '<div class="sl-ft"><span>Dokumen ini diterbitkan secara elektronik oleh Next One HRIS.</span><span>Status: ' + (d.status === 'DIKUNCI' ? 'Terbit' : 'Pratinjau (belum diterbitkan)') + '</span></div></div>';
}

VIEWS.pay = {
  shell: 'd',
  async render(el, p) {
    if (!S.boot.user.canSalary) { el.innerHTML = '<div class="empty">Anda tidak memiliki akses ke data gaji.</div>'; return; }
    const st = { periode: (p && p.periode) || '', tab: (p && p.tab) || 'home', q: '', dept: '', warn: false, page: 1, lap: '', cabang: '' };
    const PS = 10, isSuper = S.boot.user.isSuper; let timer = null, alive = true, last = null, ver = 0;
    setCleanup(() => { alive = false; clearTimeout(timer); });
    el.innerHTML = loadingHtml(6);
    const ro = () => S.boot.lisensi && !S.boot.lisensi.writable;
    const boxEl = () => $('#p-body', el);
    const perSelect = () => '<select class="in" id="p-per" style="width:auto">' + last.periods.map(x => '<option value="' + x.periode + '"' + (x.periode === last.periode ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select>';
    const PER = ['home', 'jalan', 'bayar', 'slip', 'thr', 'mantan', 'laporan', 'ulang', 'rekap'];
    const BACK = { detail: ['jalan', 'Kembali ke Payroll'], template: ['laporan', 'Kembali ke Laporan Rekap Gaji'] };
    const frame = () => {
      const r = last, tab = st.tab, home_ = tab === 'home', back = BACK[tab] || ['home', 'Kembali ke Payroll'];
      const badge = PER.includes(tab) && tab !== 'rekap' ? '<span class="chip ' + stCls() + '">' + stLabel() + '</span>' : tab === 'rekap' ? '<span class="chip amber">' + esc(r.label) + '</span>' : '';
      const sub_ = home_ ? 'Periode ' + fmtRange(r.start, r.end) + (r.tgl_bayar ? ' · Jadwal bayar ' + fmtDate(r.tgl_bayar) : '') : '';
      el.innerHTML = '<div class="pv pv-' + tab + '">' + (home_ ? '' : '<button type="button" class="pv-back" data-go="' + back[0] + '">' + ic('back', 'sm') + back[1] + '</button>') +
        '<div class="pv-head"><div class="pv-title" id="p-title"><div><h1>' + esc(home_ ? 'Payroll ' + r.label : PAY_TITLE[tab]) + ' <span id="p-badge">' + badge + '</span></h1>' + (sub_ ? '<div class="pv-sub">' + esc(sub_) + '</div>' : '') + '</div></div>' +
        '<div class="pv-right">' + (PER.includes(tab) ? perSelect() : '') + '<span id="p-act"></span></div></div><div id="p-body"></div></div>';
      draw();
    };
    const PAGES = () => ({ home, jalan, detail, bayar, slip, thr, komponen, impor, mantan, laporan, template, rekap, riwayat, pajak, ulang, dtp, npp, tarif, atur, profil });
    const draw = () => { ver++; clearTimeout(timer); const a = $('#p-act', el); if (a) a.innerHTML = ''; PAGES()[st.tab](ver); };
    const reload = async () => { const r = await apiRetry('pay.get', { periode: st.periode }); if (!alive) return; last = r; st.periode = r.periode; frame(); };
    const safe = () => reload().catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    const fail = v => e => { if (alive && v === ver && e.code !== 'LOGIN') boxEl().innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; };
    const goto = tab => { if (tab === 'tarifLembur') return go('tarifLembur'); st.tab = tab; st.page = 1; st.q = ''; frame(); window.scrollTo(0, 0); };
    /* Ambil data lalu gambar, hanya bila halaman masih sama. */
    const load = async (v, name, body) => { boxEl().innerHTML = loadingHtml(4); const d = await api(name, body || {}).catch(fail(v)); return d && v === ver && alive ? d : null; };
    const buka = () => last.status === 'Draft' || last.status === 'Dihitung';

    /* ---------- beranda payroll ---------- */
    const perluBayar = () => last.items.filter(i => i.neto > 0).length;
    const lunas = () => perluBayar() > 0 && last.dibayar >= perluBayar();
    const stLabel = () => lunas() ? 'DIBAYAR' : last.status === 'Dikunci' ? 'SLIP TERBIT' : last.status === 'Draft' ? 'DRAF' : last.status === 'Berlanjut' ? 'DIPROSES' : last.status.toUpperCase();
    const stCls = () => lunas() || last.status === 'Dikunci' ? 'mint' : last.status === 'Draft' ? '' : 'amber';
    function home() {
      const r = last, sx = r.stats, s = r.status, paid = lunas(), perlu = perluBayar(), dis = ro() ? ' disabled' : '';
      const step = [['Hitung', s === 'Dihitung' || s === 'Disetujui' || s === 'Dikunci'], ['Setujui', s === 'Disetujui' || s === 'Dikunci'], ['Terbitkan slip', s === 'Dikunci'], ['Bayar', paid]];
      const now = step.findIndex(x => !x[1]);
      const aksi = (attr, icon, label, off) => '<button type="button" class="btn primary" ' + attr + (off ? ' disabled' : '') + '>' + ic(icon, 'sm') + label + '</button>';
      const btn = s === 'Draft' ? aksi('id="p-run"' + dis, 'wallet', 'Jalankan Payroll')
        : s === 'Berlanjut' ? aksi('data-go="jalan"', 'refresh', 'Lihat proses')
        : s === 'Dihitung' ? (isSuper ? aksi('id="p-submit"' + dis, 'checkc', 'Setujui Payroll') : aksi('id="p-submit"' + dis, 'send', r.diajukan_at ? 'Menunggu persetujuan' : 'Ajukan Persetujuan', !!r.diajukan_at))
        : s === 'Disetujui' ? aksi('id="p-lock"' + dis, 'slip', 'Terbitkan Slip')
        : !paid ? aksi('data-go="bayar"', 'send', 'Proses Pembayaran') : aksi('data-go="riwayat"', 'history', 'Lihat Riwayat');
      const stat = (lb, icon, nm, sub) => '<div class="card pv-stat"><div class="lb"><span>' + lb + '</span>' + ic(icon) + '</div><div class="nm">' + nm + '</div>' + (sub || '') + '</div>';
      const tanpa = r.items.filter(x => x.tanpaAbsen).length, belum = r.belum || [], lewat = !paid && r.items.length && r.tgl_bayar && todayStr() > r.tgl_bayar;
      /* peringatan bisa disembunyikan / dihapus (kunci = periode + jenis, tersimpan per akun) */
      const notes = [];
      if (belum.length) notes.push(['belum', 'amber', belum.length + ' karyawan belum dihitung', 'Periksa sebelum menyetujui.', 'id="p-belum"', 'Lihat']);
      if (tanpa) notes.push(['tanpa', 'amber', tanpa + ' karyawan tanpa absensi', 'Gaji terpotong penuh. Periksa absensi atau tandai \u201cTidak dipotong\u201d.', 'data-go="profil"', 'Atur']);
      if (lewat) notes.push(['lewat', 'red', 'Tanggal bayar sudah lewat', fmtDate(r.tgl_bayar) + ' \u00b7 ' + (perlu - r.dibayar) + ' gaji belum tercatat dibayar.', 'data-go="bayar"', 'Bayar']);
      notes.forEach(n => { n[0] = 'pay:' + r.periode + ':' + n[0]; });
      const tampil = notes.filter(n => !prefHilang(n[0])), sembunyi = notes.filter(n => prefHilang(n[0])), lipat = prefGet().lipat;
      const notesHtml = (tampil.length ? '<div class="card pv-warn' + (lipat ? ' lipat' : '') + '"><button type="button" class="pv-wh" data-pvlipat aria-expanded="' + !lipat + '">' + ic('alert', 'sm') + '<b>Perlu diperiksa</b><span class="chip amber">' + tampil.length + '</span><i>' + ic('chevd', 'sm') + '</i></button><div class="pv-wl">' +
        tampil.map(n => '<div class="pv-wr ' + n[1] + '"><i></i><div><b>' + esc(n[2]) + '</b><small>' + esc(n[3]) + '</small></div><button type="button" class="btn sm" ' + n[4] + '>' + n[5] + '</button><button type="button" class="pv-x" data-pvx="' + esc(n[0]) + '" aria-label="Sembunyikan atau hapus" title="Sembunyikan atau hapus">' + ic('x', 'sm') + '</button></div>').join('') + '</div></div>' : '') +
        (sembunyi.length ? '<div class="pv-restore"><button type="button" class="linkbtn" data-pvshow>Pulihkan ' + sembunyi.length + ' peringatan</button></div>' : '');
      boxEl().innerHTML = '<div class="pv-stats">' + stat('Karyawan dihitung', 'users', sx.karyawan + ' <small>/ ' + sx.aktif + '</small>', belum.length ? '<div class="pv-flag">' + belum.length + ' belum dihitung</div>' : '') +
        stat('Total Diterima', 'wallet', rp(sx.neto)) + stat('Sudah dibayar', 'send', r.dibayar + ' <small>/ ' + perlu + '</small>') + '</div>' +
        '<div class="card pv-steps"><ol>' + step.map((x, i) => '<li class="' + (x[1] ? 'done' : i === now ? 'now' : '') + '"><i>' + (x[1] ? ic('check', 'sm') : i + 1) + '</i><span>' + (i + 1) + '. ' + x[0] + '</span></li>').join('') + '</ol>' + btn + '</div>' +
        (s === 'Dihitung' && r.diajukan_at ? '<div class="pv-note">' + ic('clock', 'sm') + '<span>Diajukan ' + esc(fmtStamp(r.diajukan_at)) + ' · menunggu Super Admin</span></div>' : '') +
        notesHtml +
        PAY_MENU.map(g => '<h3 class="pv-sec">' + g[0] + '</h3><div class="pv-menu">' + g[1].map(x => '<button type="button" class="pay-tile" data-go="' + x[0] + '"><span>' + ic(x[1]) + '</span><b>' + x[2] + '</b>' + ic('chevr', 'sm') + '</button>').join('') + '</div>').join('');
      $$('[data-pvx]', el).forEach(x => { x.onclick = () => hilangkanDlg(x.dataset.pvx, home); });
      const pl = $('[data-pvlipat]', el); if (pl) pl.onclick = () => { const c = pl.closest('.pv-warn'), t = c.classList.toggle('lipat'); pl.setAttribute('aria-expanded', !t); prefSet({ lipat: t }); };
      const ps = $('[data-pvshow]', el); if (ps) ps.onclick = () => { prefSet({ pulih: sembunyi.map(n => n[0]) }); home(); };
      const bb = $('#p-belum', el);
      if (bb) bb.onclick = () => modal({ title: belum.length + ' karyawan belum dihitung', wide: true, noFocus: true, body: tbl(['Karyawan', 'Departemen', 'Alasan'], belum.map(x => [who(x), esc(x.departemen || '-'), esc(x.alasan)])), actions: [{ label: 'Tutup', cls: 'primary' }] });
    }

    /* ---------- detail gaji karyawan ---------- */
    async function detail(v) {
      const d = await load(v, 'pay.detail', { periode: st.periode, karyawan_id: st.emp }); if (!d) return;
      const open = d.status === 'Draft' || d.status === 'Dihitung';
      const ini = d.nama.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
      $('#p-title', el).innerHTML = '<span class="avatar">' + esc(ini) + '</span><div><h1>' + esc(d.nama) + ' <span class="chip ' + stCls() + '">' + stLabel() + '</span></h1><div class="pv-sub">' + esc(d.nik + ' · ' + d.jabatan + (d.departemen ? ' ' + d.departemen : '') + ' · Periode ' + d.label) + '</div></div>';
      $('#p-act', el).innerHTML = payIco(open ? 'sliders' : 'eye', open ? 'Ubah komponen' : 'Lihat komponen', 'data-kom="' + esc(d.id) + '"') + payIco('slip', 'Slip gaji', 'data-slipgo="' + esc(d.id) + '"');
      const baris = x => {
        const m = /^(.*) \(([^()]*(?:hari|jam|prorata)[^()]*)\)$/.exec(x.n), h = m && /^(\d+) hari$/.exec(m[2]);
        const sub = !m ? '' : h && +h[1] && x.v % +h[1] === 0 ? h[1] + ' hari × ' + rp(x.v / +h[1]) : m[2];
        return '<div class="pv-line"><div><b>' + esc(m ? m[1] : x.n) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div><em>' + rp(x.v) + '</em></div>';
      };
      const sisi = (cls, icon, judul, list, lbl, total) => '<div class="card pv-side"><h3 class="' + cls + '"><i>' + ic(icon, 'sm') + '</i>' + judul + '</h3>' + (list.map(baris).join('') || '<div class="empty">Tidak ada.</div>') + '<div class="pv-line tot"><div><b>' + lbl + '</b></div><em>' + rp(total) + '</em></div></div>';
      const info = (lb, val) => '<div><span>' + lb + '</span><b>' + val + '</b></div>';
      const kartu = (lb, icon, val, cls) => '<div class="card pv-stat ' + (cls || '') + '"><div class="lb"><span>' + lb + '</span>' + ic(icon) + '</div><div class="nm">' + rp(val) + '</div></div>';
      boxEl().innerHTML = '<div class="pv-stats">' + kartu('Total Pendapatan (Bruto)', 'upload', d.bruto) + kartu('Total Potongan', 'slip', d.totalPotongan) + kartu('Gaji Bersih (Neto)', 'wallet', d.neto, 'net') + '</div>' +
        '<div class="card pv-info">' + info('Kehadiran', '<button type="button" class="linkbtn" data-hdr="' + esc(d.id) + '">' + d.hm + ' / ' + d.hs + ' hari · Koreksi</button>') + info('Total Lembur', d.lemJam > 0 ? '<button type="button" class="linkbtn" data-lm="' + esc(d.id) + '">' + String(d.lemJam).replace('.', ',') + ' jam</button>' : '0 jam') + info('Status PTKP', esc(d.ptkp)) + info('Metode PPh 21', (d.metode === 'grossup' ? 'Gross up' : 'Gross') + (d.ter ? ' (TER ' + d.ter.kategori + ')' : '')) + '</div>' +
        '<div class="pv-2">' + sisi('in_', 'plus', 'Pendapatan', d.pendapatan, 'Total Pendapatan (Bruto)', d.bruto) + sisi('out_', 'x', 'Potongan', d.potongan, 'Total Potongan', d.totalPotongan) + '</div>' +
        '<div class="pv-2"><div class="card pv-mini"><i>' + ic('building') + '</i><div><b>Rekening Tujuan Pembayaran</b><span>' + (d.rekening ? esc(d.bank + ' · ' + d.rekening + ' a.n. ' + d.nama) : 'Belum diisi di Data Karyawan') + '</span></div><span class="chip ' + (d.dibayar ? 'mint' : d.rekening ? '' : 'amber') + '">' + (d.dibayar ? 'Dibayar' : d.rekening ? 'Tersimpan' : 'Kosong') + '</span></div>' +
        '<div class="card pv-mini"><i>' + ic('history') + '</i><div><b>Riwayat Perhitungan</b>' + (d.riwayat.map(x => '<span>' + (x.waktu ? esc(x.waktu.length > 10 ? fmtStamp(x.waktu) : fmtDate(x.waktu)) + ' · ' : '') + esc(x.teks) + '</span>').join('') || '<span>-</span>') + '</div></div></div>' +
        '<div class="pv-mbar"><div><span>Gaji Bersih</span><b>' + rp(d.neto) + '</b></div><button type="button" class="btn primary sm" data-kom="' + esc(d.id) + '">' + (open ? 'Ubah Komponen' : 'Lihat Komponen') + '</button></div>';
    }

    /* ---------- jalankan payroll ---------- */
    const filtered = () => last.items.filter(i => (!st.q || (i.nama + ' ' + i.nik).toLowerCase().includes(st.q.toLowerCase())) && (!st.dept || i.dept_id === st.dept) && (!st.warn || i.warn));
    const prosesTable = () => {
      const r = last, s = r.status, rows = filtered(), pages = rows.slice((st.page - 1) * PS, st.page * PS);
      const uang = v => v ? rp(v) : '<span class="muted">-</span>';
      const two = (a, av, b, bv, c, cv) => [[a, av], [b, bv], [c, cv]].filter(x => x[1]).map(x => '<div class="sub2"><span>' + x[0] + '</span>' + rp(x[1]) + '</div>').join('') || '<span class="muted">-</span>';
      $('#p-tbl', el).innerHTML = '<div class="tbl-wrap"><table class="t pay-t"><thead><tr><th>Karyawan</th><th class="r">Gaji Pokok</th><th class="r">Tunjangan</th><th class="r" title="Hadir / hari kerja">Hadir</th><th class="r">Lembur Disetujui</th><th class="r">Pendapatan Tambahan</th><th class="r">BPJS &amp; PPh 21</th><th class="r">Potongan</th><th class="r">Total Diterima</th><th></th></tr></thead><tbody>' +
        (pages.length ? pages.map(i => { const k = i.rinci; return '<tr><td><button type="button" class="pv-name" data-det="' + esc(i.karyawan_id) + '">' + esc(i.nama) + '</button><div class="muted" style="font-size:11.5px">' + esc(i.nik) + (i.status_kerja ? ' · ' + esc(i.status_kerja) : '') + '</div></td>' +
          '<td class="r mono">' + rp(k.pokok) + '</td><td class="r mono">' + uang(k.tunjangan) + '</td>' +
          '<td class="r mono" style="white-space:nowrap"><button type="button" class="linkbtn" title="Koreksi kehadiran" data-hdr="' + esc(i.karyawan_id) + '">' + i.hm + ' / ' + i.hs + '</button></td>' +
          '<td class="r mono" style="white-space:nowrap">' + (i.lemJam > 0 || i.lemRp > 0 ? '<button type="button" class="linkbtn" data-lm="' + esc(i.karyawan_id) + '">' + i.lemJam + ' jam</button>' : '<span class="muted">-</span>') + '</td>' +
          '<td class="r mono">' + two('Lembur', i.lemRp, 'Bonus', k.bonus, 'One time', k.sekali) + '</td>' +
          '<td class="r mono">' + two('BPJS', i.bpjs, 'PPh 21', i.pph21, '', 0) + '</td>' +
          '<td class="r mono">' + two('Potongan', k.potReg, 'One time', k.potSekali, 'Pinjaman', k.pinjaman) + '</td>' +
          '<td class="r mono" style="white-space:nowrap"><b>' + rp(i.neto) + '</b>' + (i.warn ? '<div><span class="tag-warn">' + ic('alert') + (i.selisih > 0 ? '+' : '') + Math.round(i.selisih) + '%</span></div>' : '') + '</td>' +
          '<td class="r">' + payIco(s === 'Dihitung' ? 'edit' : 'eye', s === 'Dihitung' ? 'Ubah' : 'Lihat', 'data-kom="' + esc(i.karyawan_id) + '"') + '</td></tr>'; }).join('')
          : '<tr><td colspan="10" class="empty">' + (r.items.length ? 'Tidak ada yang cocok.' : s === 'Draft' ? 'Payroll periode ini belum dijalankan.' : 'Belum ada data.') + '</td></tr>') + '</tbody></table></div>' + pagerHtml(st.page, PS, rows.length, 'karyawan');
    };
    function jalan() {
      const r = last, s = r.status, locked = s === 'Dikunci', run = s === 'Berlanjut', sx = r.stats;
      const utama = [], lain = [];
      if (s === 'Draft') utama.push('<button class="btn primary sm" id="p-run"' + (ro() ? ' disabled' : '') + '>' + ic('wallet', 'sm') + 'Jalankan Payroll</button>');
      else if (s === 'Dihitung') utama.push('<button class="btn sm" id="p-run"' + (ro() ? ' disabled' : '') + '>' + ic('refresh', 'sm') + 'Hitung Ulang</button>');
      if (s === 'Disetujui') utama.push(payBtn('p-lock', 'lock', 'Kunci & Terbitkan Slip', 'primary'));
      if ((locked || s === 'Disetujui') && isSuper) utama.push(payBtn('p-open', '', 'Buka Kunci'));
      if (buka()) lain.push(payBtn('p-imp', 'upload', 'Impor komponen'));
      lain.push(payBtn('p-exp', 'download', 'Ekspor komponen'));
      if (r.items.length) lain.push(payBtn('p-xls', 'sheet', 'Excel'));
      if (s === 'Dihitung') lain.push(payBtn('p-reset', 'trash', 'Reset periode', 'danger'));
      const prog = run ? '<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:8px"><b>Menghitung payroll…</b><span class="mono" id="p-pn">' + r.progress + ' / ' + r.total + '</span></div><div class="prog"><i style="width:' + (r.total ? Math.round(r.progress / r.total * 100) : 0) + '%"></i></div></div>' : '';
      const foot = s === 'Dihitung' ? '<div class="pay-foot"><div><span class="muted">Total diterima ' + sx.karyawan + ' karyawan</span><b class="mono">' + rp(sx.neto) + '</b></div>' +
        '<button type="button" class="btn primary" id="p-submit"' + (ro() || (!isSuper && r.diajukan_at) ? ' disabled' : '') + '>' + ic('checkc', 'sm') + (!isSuper && r.diajukan_at ? 'Sudah diajukan' : 'Simpan & Jalankan Payroll') + '</button></div>' : '';
      const krg = r.items.filter(i => i.kurang);
      const warn = krg.length ? '<div class="card pay-note amber">' + ic('alert', 'sm') + '<span><b>' + krg.length + ' karyawan</b>: penghasilan bulan sebelumnya tahun ini belum lengkap, PPh 21 masa akhir dihitung memakai TER bulanan. Isi saldo awal lalu Hitung Ulang.</span><button type="button" class="btn sm" data-go="impor">Impor Payroll</button></div>' : '';
      boxEl().innerHTML = '<div class="pay-acts"><div>' + utama.join('') + '</div><div>' + lain.join('') + '</div></div>' + prog + warn +
        '<div class="toolbar"><div class="searchbox">' + ic('search') + '<input class="in" id="p-q" placeholder="Cari nama atau No. Induk" value="' + esc(st.q) + '"></div><select class="in" id="p-dept" style="width:auto"><option value="">Semua Departemen</option>' + r.depts.map(d => '<option value="' + esc(d.id) + '"' + (st.dept === d.id ? ' selected' : '') + '>' + esc(d.nama) + '</option>').join('') + '</select><button type="button" class="pill ' + (st.warn ? 'on' : '') + '" id="p-warn">Selisih &gt;20%' + (sx.warn ? ' (' + sx.warn + ')' : '') + '</button></div><div id="p-tbl"></div>' + foot;
      prosesTable();
      if (run) timer = setTimeout(poll, 3000);
    }
    const poll = async () => {
      if (!alive || st.tab !== 'jalan') return;
      try { const g = await api('pay.progress', { periode: st.periode }); if (!alive) return; if (g.status === 'Berlanjut') { const b = $('.prog i', el), n = $('#p-pn', el); if (b) b.style.width = (g.total ? Math.round(g.progress / g.total * 100) : 0) + '%'; if (n) n.textContent = g.progress + ' / ' + g.total; timer = setTimeout(poll, 3000); } else { toast('Perhitungan payroll selesai.', 'ok'); if (window.notify) notify('Payroll selesai dihitung', last.label, 'pay'); safe(); } }
      catch (e) { if (e.code === 'NET' && alive) timer = setTimeout(poll, 6000); }
    };
    async function runModal() {
      const [d, set] = await Promise.all([api('pay.peserta', { periode: st.periode }), api('pay.setGet')]);
      if (!d.items.length) { toast('Tidak ada karyawan pada periode ini.', 'err'); return; }
      let pick;
      const bln = +st.periode.slice(5), th = +st.periode.slice(0, 4), nowY = +todayStr().slice(0, 4);
      const m = modal({ title: last.status === 'Draft' ? 'Jalankan Payroll' : 'Hitung Ulang Payroll', wide: true, noFocus: true, sticky: true,
        body: formHtml([{ id: 'bln', label: 'Bulan', type: 'select', value: bln, opts: BULAN.map((n, i) => [i + 1, n]) }, { id: 'th', label: 'Tahun', type: 'select', value: th, opts: [nowY - 2, nowY - 1, nowY].map(y => [y, y]) },
          { id: 'jad', label: 'Jadwal pembayaran', type: 'select', value: '', opts: [['', 'Semua jadwal']].concat(set.set.jadwal.map(j => [j.nama, j.nama + ' · bayar tgl ' + j.tgl_bayar + (j.cutoff ? ' · cut-off tgl ' + j.cutoff : '')])), full: true }]) +
          '<label class="check" style="margin:2px 0 8px"><input type="checkbox" id="f-pakai"> Tanggal acuan BPJS Kesehatan</label><input class="in" type="date" id="f-tglb" hidden style="margin-bottom:10px">' +
          '<div class="kp-head"><b>Pilih karyawan</b></div><div data-pick></div><div class="pay-sel" data-sel></div>',
        actions: [{ label: 'Batal' }, { label: 'Lanjutkan', cls: 'primary', onClick: async () => {
          const per = fv(m.el, 'th') + '-' + String(fv(m.el, 'bln')).padStart(2, '0'), jad = fv(m.el, 'jad');
          let ids = [...pick.sel];
          if (jad) ids = ids.filter(id => (d.items.find(x => x.id === id) || {}).jadwal === jad);
          if (!ids.length) { toast('Pilih minimal satu karyawan.', 'err'); return false; }
          const body = { periode: per, konfirmasi: true }; if (ids.length < d.items.filter(x => x.gaji).length || per !== st.periode) body.ids = ids;
          if ($('#f-pakai', m.el).checked) { body.tgl_bpjs = $('#f-tglb', m.el).value; if (!body.tgl_bpjs) { toast('Isi tanggal acuan BPJS.', 'err'); return false; } }
          const r = await api('pay.run', body); toast(r && r.selesai ? 'Payroll selesai dihitung. Periksa lalu simpan.' : 'Perhitungan dimulai…', 'ok'); st.periode = per; st.page = 1; await reload(); return true;
        } }] });
      pick = pickFiltered($('[data-pick]', m.el), d.items.map(x => Object.assign({ off: !x.gaji }, x)), x => ({ id: x.id, nama: x.nama, sub: x.nik + ' · ' + x.jabatan + (x.departemen ? ' · ' + x.departemen : ''), off: !x.gaji, kanan: !x.gaji ? '<span class="chip amber">Belum ada gaji</span>' : '' }), d.items.filter(x => x.gaji).map(x => x.id),
        s => { const box = $('[data-sel]', m.el); if (!box) return; const n = d.items.filter(x => s.has(x.id)).map(x => x.nama); box.textContent = n.slice(0, 6).join(', ') + (n.length > 6 ? ' +' + (n.length - 6) + ' lainnya' : ''); });
      $('#f-pakai', m.el).onchange = e => { const t = $('#f-tglb', m.el); t.hidden = !e.target.checked; if (!t.value) t.value = last.end; };
    }
    async function submit(btn) {
      if (!await confirmDlg(isSuper ? 'Simpan & jalankan payroll?' : 'Ajukan payroll?', 'Payroll ' + esc(last.label) + ' · ' + last.stats.karyawan + ' karyawan · total ' + rp(last.stats.neto) + (isSuper ? ' disetujui dan siap dibayar.' : ' dikirim ke Super Admin untuk disetujui.'), isSuper ? 'Jalankan' : 'Ajukan')) return;
      await busy(btn, async () => {
        await api(isSuper ? 'pay.approve' : 'pay.submit', { periode: st.periode }); await reload();
        const m = modal({ title: isSuper ? 'Payroll berhasil dijalankan' : 'Payroll diajukan', body: '<div class="pay-done">' + ic('checkc') + '<p>' + esc(last.label) + ' · ' + last.stats.karyawan + ' karyawan · ' + rp(last.stats.neto) + '</p></div>',
          actions: [{ label: 'Kembali ke menu', onClick: async () => { goto('home'); return true; } }, { label: 'Lihat Laporan', cls: 'primary', onClick: async () => { st.lap = 'rekap'; goto('laporan'); return true; } }] });
      });
    }
    async function impor_komponen() {
      const f = await pickFile('.csv,text/csv'); if (!f) return;
      if (f.size > 1048576) { toast('Ukuran berkas melebihi 1 MB.', 'err'); return; }
      const g = parseCsv((await f.text()).replace(/^\ufeff/, ''));
      const h = (g[0] || []).map(x => x.trim().toLowerCase()), at = n => h.indexOf(n);
      if (['no_induk', 'jenis', 'komponen', 'nominal'].some(n => at(n) < 0)) { toast('Kolom wajib: no_induk, jenis, komponen, nominal. Pakai berkas dari Ekspor komponen.', 'err', 6000); return; }
      const bad = [], rows = g.slice(1).map((r, i) => { const n = csvNum(r[at('nominal')]); if (isNaN(n)) bad.push(i + 2); return { nik: r[at('no_induk')], jenis: (r[at('jenis')] || '').trim(), nama: r[at('komponen')], nominal: n }; });
      if (bad.length) { toast('Nominal tidak terbaca pada baris ' + bad.slice(0, 5).join(', '), 'err', 6000); return; }
      if (!await confirmDlg('Impor komponen?', rows.length + ' baris untuk ' + esc(last.label) + '.', 'Impor')) return;
      const r = await api('pay.impor', { periode: st.periode, rows });
      if (r.errors.length) errModal(r.errors); else { toast(r.diterapkan + ' baris diimpor.', 'ok'); await reload(); }
    }
    const errModal = errors => modal({ title: 'Belum diimpor', body: errors.map(e => '<div class="kv"><span>Baris ' + e.baris + '</span><span>' + esc(e.pesan) + '</span></div>').join(''), actions: [{ label: 'Tutup', cls: 'primary' }] });

    /* ---------- pembayaran ---------- */
    async function bayar(v) {
      const d = await load(v, 'pay.bayarList', { periode: st.periode }); if (!d) return;
      const box = boxEl();
      if (!d.siap) { box.innerHTML = '<div class="empty">Pembayaran tersedia setelah payroll ' + esc(last.label) + ' disetujui.</div>' + (buka() ? '<div style="text-align:center"><button type="button" class="btn primary sm" data-go="jalan">Jalankan Payroll</button></div>' : ''); return; }
      const belum = d.items.filter(x => !x.dibayar && x.neto > 0), sudah = d.items.filter(x => x.dibayar);
      const sum = l => l.reduce((a, x) => a + x.neto, 0);
      box.innerHTML = '<div class="grid3 pay-stats"><div class="card stat"><div class="lb"><span>Belum dibayar</span>' + ic('clock') + '</div><div class="nm">' + rp(sum(belum)) + '</div></div>' +
        '<div class="card stat"><div class="lb"><span>Sudah dibayar</span>' + ic('checkc') + '</div><div class="nm">' + rp(sum(sudah)) + '</div></div>' +
        '<div class="card stat"><div class="lb"><span>Tanpa rekening</span>' + ic('alert') + '</div><div class="nm">' + belum.filter(x => !x.rekening).length + '</div></div></div>' +
        (belum.length ? '<div class="pay-acts"><div>' + payBtn('b-file', 'download', 'Berkas transfer bank', 'primary') + payBtn('b-mark', 'checkc', 'Tandai sudah dibayar', 'teal') + '</div><div><b class="mono" data-tot></b></div></div><div data-pick></div>' : '<div class="card pay-note">' + ic('checkc', 'sm') + '<span>Semua gaji periode ini sudah tercatat dibayar.</span></div>') +
        (sudah.length ? '<h3 class="pay-sec">Riwayat pembayaran</h3>' + tbl(['Karyawan', 'Tanggal', 'Metode', 'Referensi', 'Jumlah', ''], sudah.map(x => [who(x), esc(fmtDate(x.dibayar.tanggal)), esc(x.dibayar.metode), esc(x.dibayar.ref || '-'), rp(x.dibayar.jumlah), isSuper ? payIco('x', 'Batalkan', 'data-batal="' + esc(x.id) + '"') : '']), [4]) : '');
      let pick = null;
      if (belum.length) {
        pick = pickFiltered($('[data-pick]', box), belum, x => ({ id: x.id, nama: x.nama, sub: x.nik + ' · ' + (x.rekening ? x.bank + ' ' + x.rekening : 'belum ada rekening') + ' · jadwal tgl ' + x.tgl_jadwal, kanan: '<span class="mono">' + rp(x.neto) + '</span>' }), belum.map(x => x.id),
          s => { const t = $('[data-tot]', box); if (t) t.textContent = s.size + ' karyawan · ' + rp(sum(belum.filter(x => s.has(x.id)))); });
        $('#b-file', box).onclick = e => busy(e.currentTarget, async () => { if (!pick.sel.size) return toast('Pilih karyawan.', 'err'); const f = await api('pay.bayarFile', { periode: st.periode, ids: [...pick.sel] }); if (!f.rows.length) return toast('Karyawan terpilih belum punya nomor rekening.', 'err'); saveCsv(f.name, f.head, f.rows); toast(f.rows.length + ' transfer · ' + rp(f.total) + (f.tanpaRekening ? ' · ' + f.tanpaRekening + ' tanpa rekening' : ''), 'ok', 5000); });
        $('#b-mark', box).onclick = () => {
          if (!pick.sel.size) return toast('Pilih karyawan.', 'err');
          const ids = [...pick.sel];
          const m = modal({ title: 'Catat pembayaran', sub: ids.length + ' karyawan · ' + rp(sum(belum.filter(x => pick.sel.has(x.id)))), body: formHtml([{ id: 'tgl', label: 'Tanggal bayar', type: 'date', value: todayStr() }, { id: 'met', label: 'Metode', type: 'select', value: 'Transfer bank', opts: [['Transfer bank', 'Transfer bank'], ['Tunai', 'Tunai'], ['Cek/Giro', 'Cek/Giro']] }, { id: 'ref', label: 'No. referensi', full: true, ph: 'Opsional' }]),
            actions: [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async () => { const r = await api('pay.bayarTandai', { periode: st.periode, ids, tanggal: fv(m.el, 'tgl'), metode: fv(m.el, 'met'), ref: fv(m.el, 'ref') }); toast(r.n + ' pembayaran dicatat · ' + rp(r.total), 'ok'); await reload(); return true; } }] });
        };
      }
      $$('[data-batal]', box).forEach(b => b.onclick = async () => { if (!await confirmDlg('Batalkan catatan pembayaran?', 'Karyawan kembali ke daftar belum dibayar.', 'Batalkan', true)) return; busy(b, async () => { await api('pay.bayarBatal', { periode: st.periode, ids: [b.dataset.batal] }); await reload(); }); });
    }

    /* ---------- slip gaji ---------- */
    async function slip(v) {
      const d = await load(v, 'pay.slips', { periode: st.periode }); if (!d) return;
      const box = boxEl(), list = last.items;
      if (!list.length) { box.innerHTML = '<div class="empty">Belum ada karyawan yang dihitung pada ' + esc(last.label) + '.</div><div style="text-align:center"><button type="button" class="btn primary sm" data-go="jalan">Jalankan Payroll</button></div>'; return; }
      if (!list.some(x => x.karyawan_id === st.emp)) st.emp = list[0].karyawan_id;
      st.kertas = st.kertas || 'a4';
      const terbit = d.terbit, adaThr = terbit && d.items.some(x => x.thr), off = terbit ? '' : ' disabled';
      let cur = null, q = '';
      $('#p-act', el).innerHTML = '<button type="button" class="btn sm ico" id="s-all" title="' + (terbit ? 'Unduh massal' : 'Unduh massal: terbitkan slip dulu') + '" aria-label="Unduh massal"' + off + '>' + ic('file', 'sm') + '</button>' +
        '<button type="button" class="btn sm ico" id="s-mail" title="' + (terbit ? 'Kirim email slip' : 'Kirim email: terbitkan slip dulu') + '" aria-label="Kirim email"' + off + '>' + ic('mail', 'sm') + '</button>' +
        (adaThr ? payIco('gift', 'Slip THR', 'id="s-thr"') : '') + '<button type="button" class="btn primary sm" id="s-pdf">' + ic('download', 'sm') + '<span></span></button>';
      box.innerHTML = '<div class="pv-slipg"><div class="card pv-list"><div class="pv-lhead"><b>Karyawan Dihitung (' + list.length + ')</b><span>' + esc(last.label) + '</span></div><div class="searchbox">' + ic('search') + '<input class="in" id="s-q" placeholder="Cari nama atau No. Induk"></div><div id="s-list"></div></div>' +
        '<div class="card pv-prev"><div class="pv-paper"><span>Ukuran Kertas:</span><div class="pv-seg"><button type="button" data-kt="a4">A4 Portrait</button><button type="button" data-kt="struk">Struk 80mm</button></div><code id="s-fn"></code></div><div id="s-doc"></div></div></div>';
      const drawList = () => { $('#s-list', box).innerHTML = list.filter(x => !q || (x.nama + ' ' + x.nik).toLowerCase().includes(q)).map(x => '<button type="button" data-sl="' + esc(x.karyawan_id) + '"' + (x.karyawan_id === st.emp ? ' class="on"' : '') + '><span><b>' + esc(x.nama) + '</b><small>' + esc(x.nik + (x.departemen ? ' · ' + x.departemen : '')) + '</small></span><em>' + rp(x.neto) + '</em></button>').join('') || '<div class="empty">Tidak ada yang cocok.</div>'; };
      const sync = () => {
        $$('[data-kt]', box).forEach(b => b.classList.toggle('on', b.dataset.kt === st.kertas));
        $('#s-pdf span', el).textContent = st.kertas === 'struk' ? 'Cetak Struk' : 'Unduh Slip Gaji (PDF)';
        if (cur) { $('#s-fn', box).textContent = 'slip_gaji_' + cur.karyawan.nik + '_' + st.periode + '.pdf'; $('#s-doc', box).innerHTML = slipPreview(cur, st.kertas === 'struk'); }
      };
      let seq = 0;
      const show = async () => {
        const my = ++seq; cur = null; $('#s-doc', box).innerHTML = loadingHtml(5);
        try { const x = await api('pay.slipView', { periode: st.periode, karyawan_id: st.emp }); if (my !== seq || v !== ver) return; cur = x; sync(); }
        catch (e) { if (my === seq && v === ver) $('#s-doc', box).innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; }
      };
      drawList(); sync(); show();
      $('#s-q', box).oninput = e => { q = e.target.value.toLowerCase(); drawList(); };
      $('#s-list', box).onclick = e => { const b = e.target.closest('[data-sl]'); if (!b) return; st.emp = b.dataset.sl; drawList(); show(); };
      $$('[data-kt]', box).forEach(b => b.onclick = () => { st.kertas = b.dataset.kt; sync(); });
      $('#s-pdf', el).onclick = e => busy(e.currentTarget, async () => {
        if (!cur) return;
        if (st.kertas === 'struk') return printDoc('<!doctype html><title>slip_' + esc(cur.karyawan.nik) + '</title><style>@page{size:80mm auto;margin:3mm}' + SLIP_PRINT + '</style>' + slipPreview(cur, true));
        const f = await api(terbit ? 'slip.pdf' : 'pay.slipDraftPdf', { periode: st.periode, karyawan_id: st.emp }); download(f.name, f.mime, f.data);
      });
      const massal = (judul, label, run) => {
        let pick;
        const m = modal({ title: judul, wide: true, noFocus: true, body: '<div data-pick></div>', actions: [{ label: 'Batal' }, { label, cls: 'primary', onClick: async () => { const ids = [...pick.sel]; if (!ids.length) { toast('Pilih karyawan.', 'err'); return false; } await run(ids); return true; } }] });
        pick = pickFiltered($('[data-pick]', m.el), d.items, x => ({ id: x.id, nama: x.nama, sub: x.nik + (x.departemen ? ' · ' + x.departemen : '') + (x.email ? '' : ' · tanpa email'), kanan: '<span class="mono">' + rp(x.neto) + '</span>' }), d.items.map(x => x.id));
      };
      if (terbit) {
        $('#s-all', el).onclick = () => massal('Unduh slip massal', 'Unduh PDF', async ids => { for (let i = 0; i < ids.length; i += 100) { const part = ids.slice(i, i + 100), f = await api(part.length === 1 ? 'slip.pdf' : 'pay.slipDownload', part.length === 1 ? { periode: st.periode, karyawan_id: part[0] } : { periode: st.periode, ids: part }); download(ids.length > 100 ? f.name.replace('.pdf', '_' + (i / 100 + 1) + '.pdf') : f.name, f.mime, f.data); } });
        $('#s-mail', el).onclick = () => massal('Kirim email slip', 'Kirim', async ids => { const r = await api('pay.slipKirim', { periode: st.periode, ids }); toast(r.terkirim + ' email masuk antrean' + (r.tanpaEmail ? ' · ' + r.tanpaEmail + ' tanpa email' : ''), 'ok'); });
        if (adaThr) $('#s-thr', el).onclick = () => massal('Unduh slip THR', 'Unduh PDF', async ids => { const f = await api('pay.slipDownloadThr', { periode: st.periode, ids }); download(f.name, f.mime, f.data); });
      }
    }

    /* ---------- THR & bonus ---------- */
    const masaKerja = b => b >= 12 ? Math.floor(b / 12) + ' thn' + (b % 12 ? ' ' + (b % 12) + ' bln' : '') : b + ' bulan';
    async function thr(v) {
      st.thrTgl = st.thrTgl || todayStr(); st.thrJenis = st.thrJenis || 'keduanya';
      const d = await load(v, 'pay.thr', { periode: st.periode, tanggal: st.thrTgl }); if (!d) return;
      const box = boxEl(), bisa = (d.status === 'Draft' || d.status === 'Dihitung') && !ro(), ada = d.items.filter(x => x.diterapkan !== null || x.bonus);
      const sel = new Set((ada.length ? ada : d.items.filter(x => x.thr > 0)).map(x => x.id)), bonus = {};
      d.items.forEach(x => { bonus[x.id] = x.bonus || 0; });
      const adaT = () => st.thrJenis !== 'bonus', adaB = () => st.thrJenis !== 'thr';
      $('#p-act', el).innerHTML = payIco('sheet', 'Unduh CSV', 'id="t-csv"') + (bisa ? '<button type="button" class="btn primary sm" id="t-go">' + ic('check', 'sm') + 'Hitung &amp; Simpan</button>' : '');
      const stat = (lb, id) => '<div class="card pv-stat"><div class="lb"><span>' + lb + '</span></div><div class="nm" id="' + id + '"></div></div>';
      box.innerHTML = '<div class="pv-stats">' + stat('Karyawan Berhak THR', 't-n') + stat('Total THR Dipilih', 't-thr') + stat('Total Bonus &amp; Insentif', 't-bon') + '</div>' +
        '<div class="card pv-form3">' + formHtml([{ id: 'jn', label: 'Jenis Pembayaran', type: 'select', value: st.thrJenis, opts: [['keduanya', 'THR Keagamaan + Bonus'], ['thr', 'THR Keagamaan'], ['bonus', 'Bonus']] }, { id: 'tgl', label: 'Tanggal hari raya', type: 'date', value: st.thrTgl }]) +
        '<div class="field"><label class="f">Aturan prorata masa kerja</label><div class="pv-ro">Masa kerja / 12 × Upah Tetap (Permenaker 6/2016)</div></div></div>' +
        '<div class="card pv-card"><h3 class="pv-h">Rincian THR &amp; Bonus Karyawan</h3><div class="tbl-wrap"><table class="t rsp"><thead><tr><th><input type="checkbox" id="t-all" aria-label="Pilih semua"></th><th>Nama Karyawan</th><th>Departemen</th><th>Masa Kerja</th><th class="r">Upah Tetap</th><th class="r">Hak THR</th><th class="r">Nominal THR</th><th class="r">Bonus</th><th class="r">Total Diterima</th></tr></thead><tbody id="t-rows"></tbody></table></div></div>';
      const total = x => (adaT() ? x.thr : 0) + (adaB() ? bonus[x.id] : 0);
      const sum = () => {
        const p = d.items.filter(x => sel.has(x.id));
        $('#t-n', box).innerHTML = d.items.filter(x => x.thr > 0).length + ' <small>karyawan</small>';
        $('#t-thr', box).textContent = rp(adaT() ? p.reduce((a, x) => a + x.thr, 0) : 0);
        $('#t-bon', box).textContent = rp(adaB() ? p.reduce((a, x) => a + bonus[x.id], 0) : 0);
        const a = $('#t-all', box); a.checked = sel.size === d.items.length && !!sel.size; a.indeterminate = sel.size > 0 && sel.size < d.items.length;
      };
      const rows = () => {
        $('#t-rows', box).innerHTML = d.items.map(x => {
          const pct = x.bulan >= 12 ? '100%' : x.bulan >= 1 ? Math.round(x.bulan / 12 * 100) + '% (' + x.bulan + '/12)' : '-';
          return '<tr data-tr="' + esc(x.id) + '"><td data-l="Pilih"><input type="checkbox" data-ts' + (sel.has(x.id) ? ' checked' : '') + (bisa ? '' : ' disabled') + '></td><td class="rsp-title"><b>' + esc(x.nama) + '</b><div class="pv-nik">' + esc(x.nik) + (x.diterapkan !== null || x.bonus ? ' · <span class="chip mint">Masuk</span>' : '') + '</div></td><td data-l="Departemen">' + esc(x.departemen || '-') + '</td><td data-l="Masa Kerja">' + masaKerja(x.bulan) + '</td><td class="r mono" data-l="Upah Tetap">' + rp(x.upah) + '</td><td class="r" data-l="Hak THR"><span class="chip ' + (x.bulan >= 12 ? 'mint' : 'amber') + '">' + pct + '</span></td><td class="r mono" data-l="Nominal THR">' + (adaT() ? rp(x.thr) : '-') + '</td>' +
            '<td class="r" data-l="Bonus"><input class="in mono pv-bonus" data-tb inputmode="numeric" value="' + (bonus[x.id] ? rpFmt(bonus[x.id]) : '') + '" placeholder="0"' + (bisa && adaB() ? '' : ' disabled') + '></td><td class="r mono pv-tot" data-l="Total Diterima">' + rp(total(x)) + '</td></tr>';
        }).join('') || '<tr><td colspan="9" class="empty">Tidak ada karyawan pada periode ini.</td></tr>';
        sum();
      };
      rows();
      const tb = $('#t-rows', box);
      tb.onchange = e => { if (!e.target.matches('[data-ts]')) return; const id = e.target.closest('tr').dataset.tr; if (e.target.checked) sel.add(id); else sel.delete(id); sum(); };
      tb.oninput = e => { if (!e.target.matches('[data-tb]')) return; const tr = e.target.closest('tr'), x = d.items.find(y => y.id === tr.dataset.tr); bonus[x.id] = rpNum(e.target.value); e.target.value = bonus[x.id] ? rpFmt(bonus[x.id]) : ''; if (bonus[x.id]) { sel.add(x.id); $('[data-ts]', tr).checked = true; } $('.pv-tot', tr).textContent = rp(total(x)); sum(); };
      $('#t-all', box).disabled = !bisa;
      $('#t-all', box).onchange = e => { sel.clear(); if (e.target.checked) d.items.forEach(x => sel.add(x.id)); rows(); };
      $('#f-jn', box).onchange = e => { st.thrJenis = e.target.value; rows(); };
      $('#f-tgl', box).onchange = e => { if (e.target.value) { st.thrTgl = e.target.value; draw(); } };
      $('#t-csv', el).onclick = () => saveCsv('THR_' + st.periode + '.csv', ['no_induk', 'nama', 'departemen', 'tanggal_masuk', 'masa_kerja_bulan', 'upah', 'thr', 'bonus'], d.items.map(x => [x.nik, x.nama, x.departemen, x.masuk, x.bulan, x.upah, x.thr, bonus[x.id]]));
      if (bisa) $('#t-go', el).onclick = e => busy(e.currentTarget, async () => {
        const r = await api('pay.thrApply', { periode: st.periode, tanggal: st.thrTgl, jenis: st.thrJenis, ids: [...sel], bonus });
        toast('Masuk ke payroll ' + last.label + ': THR ' + r.jumlah + ' · ' + rp(r.total) + (r.jumlahBonus ? ' · bonus ' + r.jumlahBonus + ' · ' + rp(r.bonus) : ''), 'ok', 5000); await reload();
      });
    }

    /* ---------- ubah komponen induk (massal) ---------- */
    async function komponen(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      const box = boxEl(), first = todayStr().slice(0, 8) + '01', sel = new Set();
      let q = '', dept = '', now = {};
      const depts = [...new Set(d.karyawan.map(x => x.departemen).filter(Boolean))].sort();
      box.innerHTML = '<div class="pv-kom"><div class="card pv-card"><h3 class="pv-h">Detail Perubahan</h3>' + formHtml([
        { id: 'jenis', label: 'Jenis', type: 'select', full: true, opts: [['pendapatan', 'Pendapatan'], ['potongan', 'Potongan']] },
        { id: 'aksi', label: 'Tindakan', type: 'select', full: true, opts: [['tetapkan', 'Tetapkan nominal'], ['naik_pct', 'Naikkan %'], ['naik_rp', 'Naikkan Rp'], ['hentikan', 'Hentikan']] },
        { id: 'nama', label: 'Komponen', ph: 'mis. Gaji Pokok', full: true }, { id: 'nilai', label: 'Nominal (Rp)', ph: '0', full: true }, { id: 'berlaku', label: 'Berlaku mulai', type: 'date', value: first, full: true },
        { id: 'tetap', label: 'Bila komponen baru', type: 'check', value: true, ph: 'Tunjangan tetap', full: true }]) +
        '<datalist id="kn-list">' + [...new Set(['Gaji Pokok'].concat(d.nama.map(x => x.nama)))].map(n => '<option value="' + esc(n) + '">').join('') + '</datalist><button type="button" class="btn primary block" id="m-go">Tinjau perubahan</button></div>' +
        '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Pilih Karyawan</h3><span class="chip peach" id="k-n"></span></div><div class="pv-bar"><div class="searchbox">' + ic('search') + '<input class="in" id="k-q" placeholder="Cari nama atau No. Induk"></div>' +
        '<select class="in" id="k-d"><option value="">Semua Departemen</option>' + depts.map(x => '<option>' + esc(x) + '</option>').join('') + '</select></div><label class="check pv-all"><input type="checkbox" id="k-all"> <span></span></label><div class="pv-pick" id="k-list"></div></div></div>' +
        '<div class="pv-mbar"><button type="button" class="btn primary block" id="m-go2">Tinjau perubahan</button></div>';
      $('#f-nama', box).setAttribute('list', 'kn-list');
      const shown = () => d.karyawan.filter(x => (!q || (x.nama + ' ' + x.nik).toLowerCase().includes(q)) && (!dept || x.departemen === dept));
      const ready = () => {
        const a = fv(box, 'aksi'), ok = sel.size > 0 && !!fv(box, 'nama') && !!fv(box, 'berlaku') && (a === 'hentikan' || $('#f-nilai', box).value !== '');
        $('#m-go', box).disabled = !ok; $('#m-go2', box).disabled = !ok; $('#m-go2', box).textContent = 'Tinjau perubahan' + (sel.size ? ' (' + sel.size + ' karyawan)' : '');
      };
      const head = () => { const s = shown(), n = s.filter(x => sel.has(x.id)).length, a = $('#k-all', box); a.checked = !!s.length && n === s.length; a.indeterminate = n > 0 && n < s.length; $('.pv-all span', box).textContent = 'Pilih semua (' + s.length + ' karyawan)'; $('#k-n', box).textContent = sel.size + ' dipilih'; ready(); };
      const list = () => { $('#k-list', box).innerHTML = shown().map(x => '<label class="pk-row"><input type="checkbox" data-pid="' + esc(x.id) + '"' + (sel.has(x.id) ? ' checked' : '') + '><span class="pk-main"><b>' + esc(x.nama) + '</b><span>' + esc(x.nik + (x.departemen ? ' · ' + x.departemen : '')) + '</span></span><span class="pk-side mono">' + (now[x.id] != null ? rp(now[x.id]) : '') + '</span></label>').join('') || '<div class="empty">Tidak ada yang cocok.</div>'; head(); };
      let tm = 0;
      const nominal = () => { clearTimeout(tm); tm = setTimeout(async () => { const nama = fv(box, 'nama'); try { now = nama ? (await api('pay.nominal', { nama, jenis: fv(box, 'jenis'), berlaku: fv(box, 'berlaku') })).nominal : {}; } catch (e) { now = {}; } if (v === ver) list(); }, 250); };
      list();
      $('#k-list', box).onchange = e => { const t = e.target.closest('[data-pid]'); if (!t) return; if (t.checked) sel.add(t.dataset.pid); else sel.delete(t.dataset.pid); head(); };
      $('#k-all', box).onchange = e => { shown().forEach(x => { if (e.target.checked) sel.add(x.id); else sel.delete(x.id); }); list(); };
      $('#k-q', box).oninput = e => { q = e.target.value.toLowerCase(); list(); };
      $('#k-d', box).onchange = e => { dept = e.target.value; list(); };
      const sync = () => { const a = fv(box, 'aksi'), n = $('#f-nilai', box); n.disabled = a === 'hentikan'; n.previousElementSibling.textContent = a === 'naik_pct' ? 'Persen (%)' : 'Nominal (Rp)'; ready(); };
      $('#f-aksi', box).onchange = () => { $('#f-nilai', box).value = ''; sync(); };
      $('#f-nama', box).oninput = () => { nominal(); ready(); };
      $('#f-jenis', box).onchange = $('#f-berlaku', box).onchange = () => { nominal(); ready(); };
      $('#f-nilai', box).oninput = e => { if (fv(box, 'aksi') !== 'naik_pct') e.target.value = e.target.value.replace(/\D/g, '') ? rpFmt(rpNum(e.target.value)) : ''; ready(); };
      sync();
      const tinjau = e => busy(e.currentTarget, async () => {
        const aksi = fv(box, 'aksi'), raw = $('#f-nilai', box).value;
        const body = { ids: [...sel], jenis: fv(box, 'jenis'), nama: fv(box, 'nama'), aksi, nilai: aksi === 'naik_pct' ? Number(raw.replace(',', '.')) : rpNum(raw), berlaku: fv(box, 'berlaku'), tetap: fv(box, 'tetap') };
        const c = await api('pay.massalCek', body);
        if (!c.items.length) return toast('Tidak ada yang berubah. Cek nama komponen.', 'err');
        modal({ title: c.items.length + ' karyawan berubah', wide: true, noFocus: true, body: tbl(['Karyawan', 'Sebelum', 'Sesudah'], c.items.map(x => [who(x), rp(x.lama), rp(x.baru)]), [1, 2]),
          actions: [{ label: 'Batal' }, { label: 'Terapkan', cls: 'primary', onClick: async () => { const r = await api('pay.massal', body); toast(r.n + ' karyawan diperbarui. Hitung ulang payroll agar ikut terpakai.', 'ok', 5000); draw(); return true; } }] });
      });
      $('#m-go', box).onclick = tinjau; $('#m-go2', box).onclick = tinjau;
    }

    /* ---------- impor saldo awal ---------- */
    async function impor(v) {
      const th = st.thAwal || +todayStr().slice(0, 4);
      const d = await load(v, 'pay.awalList', { tahun: th }); if (!d) return;
      boxEl().innerHTML = '<div class="pay-acts"><div>' + payBtn('a-up', 'upload', 'Impor CSV', 'primary') + payBtn('a-tpl', 'download', 'Unduh contoh') + '</div><div><select class="in" id="a-th" style="width:auto">' + [th - 1, th, th + 1].map(y => '<option' + (y === th ? ' selected' : '') + '>' + y + '</option>').join('') + '</select></div></div>' +
        tbl(['Karyawan', 'Bulan', 'Bruto kena pajak', 'Iuran pensiun', 'PPh 21 dipotong'], d.items.map(x => [who(x), x.bulan, rp(x.bruto), rp(x.pensiun), rp(x.pph)]), [1, 2, 3, 4], 'Belum ada saldo awal. Impor bila payroll sebelumnya dihitung di aplikasi lain.');
      $('#a-th', el).onchange = e => { st.thAwal = +e.target.value; draw(); };
      $('#a-tpl', el).onclick = () => saveCsv('Saldo_Awal_Payroll.csv', ['no_induk', 'tahun', 'jumlah_bulan', 'bruto_kena_pajak', 'iuran_pensiun', 'pph21'], [['K-001', th, 6, 48000000, 600000, 900000]]);
      $('#a-up', el).onclick = e => { const b = e.currentTarget; busy(b, async () => {
        const f = await pickFile('.csv,text/csv'); if (!f) return;
        const g = parseCsv((await f.text()).replace(/^\ufeff/, '')), h = (g[0] || []).map(x => x.trim().toLowerCase());
        const cols = ['no_induk', 'tahun', 'jumlah_bulan', 'bruto_kena_pajak', 'iuran_pensiun', 'pph21'];
        if (cols.some(c => h.indexOf(c) < 0)) return toast('Kolom wajib: ' + cols.join(', '), 'err', 6000);
        const bad = [], rows = g.slice(1).filter(r => r.join('').trim()).map((r, i) => { const n = c => { const x = csvNum(r[h.indexOf(c)]); if (isNaN(x)) bad.push(i + 2); return x; }; return { nik: r[h.indexOf('no_induk')], tahun: n('tahun'), bulan: n('jumlah_bulan'), bruto: n('bruto_kena_pajak'), pensiun: n('iuran_pensiun'), pph: n('pph21') }; });
        if (bad.length) return toast('Angka tidak terbaca pada baris ' + [...new Set(bad)].slice(0, 5).join(', '), 'err', 6000);
        const r = await api('pay.awalImpor', { rows });
        if (r.errors.length) errModal(r.errors); else { toast(r.n + ' karyawan diimpor.', 'ok'); draw(); }
      }); };
    }

    /* ---------- mantan karyawan ---------- */
    async function mantan(v) {
      const d = await load(v, 'pay.exList', { periode: st.periode }); if (!d) return;
      const box = boxEl();
      box.innerHTML = '<div class="pay-acts"><div>' + (buka() && d.karyawan.length ? payBtn('x-add', 'user', 'Tambah pembayaran', 'primary') : '') + '</div></div>' +
        tbl(['Karyawan', 'Komponen', 'Jenis pajak', 'Nominal', ''], d.items.map(x => [who(x), esc(x.komponen), x.pajak === 'pesangon' ? 'Pesangon (final)' : 'Mantan pegawai (Pasal 17)', rp(x.nominal), buka() ? payIco('trash', 'Hapus', 'data-xdel="' + esc(x.id) + '"') : '']), [3],
          d.karyawan.length ? 'Belum ada pembayaran untuk mantan karyawan pada periode ini.' : 'Tidak ada karyawan yang sudah keluar.');
      const add = $('#x-add', box);
      if (add) add.onclick = () => {
        const m = modal({ title: 'Pembayaran mantan karyawan', sub: last.label, body: formHtml([{ id: 'kid', label: 'Karyawan', type: 'select', full: true, opts: d.karyawan.map(k => [k.id, k.nama + ' · ' + k.nik + ' · keluar ' + fmtDate(k.keluar)]) }, { id: 'pj', label: 'Jenis pajak', type: 'select', full: true, opts: [['mantan', 'Bonus / jasa produksi setelah keluar (Pasal 17)'], ['pesangon', 'Uang pesangon (PPh final)']] }, { id: 'nm', label: 'Nama komponen', ph: 'mis. Uang Pisah' }, { id: 'nom', label: 'Nominal', rp: true }]),
          actions: [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async () => { await api('pay.exAdd', { periode: st.periode, karyawan_id: fv(m.el, 'kid'), pajak: fv(m.el, 'pj'), nama: fv(m.el, 'nm'), nominal: fv(m.el, 'nom') }); toast('Tersimpan.', 'ok'); await reload(); return true; } }] });
      };
      $$('[data-xdel]', box).forEach(b => b.onclick = async () => { if (!await confirmDlg('Hapus pembayaran?', 'Data ini dihapus dari periode.', 'Hapus', true)) return; busy(b, async () => { await api('pay.exDelete', { id: b.dataset.xdel }); await reload(); }); });
    }

    /* ---------- laporan ---------- */
    async function tplData() { if (!st.tpl) st.tpl = await api('pay.tplGet', {}); return st.tpl; }
    async function laporan(v) {
      st.lap = st.lap || 'rekap';
      const box = boxEl(), cab = [...new Set(last.items.map(i => i.cabang).filter(Boolean))], s = last.status, siap = s === 'Disetujui' || s === 'Dikunci';
      $('#p-badge', el).insertAdjacentHTML('beforeend', ' <span class="chip">' + ic('lock', 'sm') + (s === 'Dikunci' ? 'Terkunci' : 'Belum dikunci') + '</span>');
      $('#p-act', el).innerHTML = (s === 'Disetujui' ? payBtn('p-lock', 'lock', 'Kunci periode') : '') + payIco('sliders', 'Template laporan', 'data-go="template"');
      box.innerHTML = '<div class="pv-lap"><nav class="card lap-nav"><h4 class="lap-t0">Jenis Laporan</h4>' + LAP.map(g => '<div><h4>' + g[0] + '</h4>' + g[1].map(x => '<button type="button" data-lap="' + x[0] + '"' + (st.lap === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>').join('') +
        '<div><h4>Slip</h4><button type="button" data-go="slip">Slip Gaji (PDF)</button></div></nav><div class="card pv-card pv-lapmain">' +
        '<div class="pv-bar"><div class="searchbox">' + ic('search') + '<input class="in" id="l-q" placeholder="Cari nama atau No. Induk"></div>' +
        '<select class="in" id="l-dept"><option value="">Semua Departemen</option>' + last.depts.map(x => '<option value="' + esc(x.id) + '"' + (st.ldept === x.id ? ' selected' : '') + '>' + esc(x.nama) + '</option>').join('') + '</select>' +
        (cab.length > 1 ? '<select class="in" id="l-cab"><option value="">Semua cabang</option>' + cab.map(c => '<option' + (c === st.cabang ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' : '') +
        '<span class="pv-grow"></span><button type="button" class="btn sm ico" id="l-bank" title="' + (siap ? 'Unduh e-banking' : 'Setujui payroll dulu') + '" aria-label="Unduh e-banking"' + (siap ? '' : ' disabled') + '>' + ic('building', 'sm') + '</button>' +
        payIco('download', 'Unduh CSV', 'id="l-csv"') + payIco('sheet', 'Unduh Excel', 'id="l-xls"') + '<button type="button" class="btn primary sm" id="l-pdf">' + ic('file', 'sm') + 'Unduh PDF</button></div><div id="l-body">' + loadingHtml(4) + '</div></div></div>';
      $('#l-bank', box).onclick = e => busy(e.currentTarget, async () => { const f = await api('pay.bayarFile', { periode: st.periode }); if (!f.rows.length) return toast('Tidak ada transfer: sudah dibayar atau belum ada rekening.', 'err'); saveCsv(f.name, f.head, f.rows); });
      if ($('#l-cab', box)) $('#l-cab', box).onchange = e => { st.cabang = e.target.value; draw(); };
      $('#l-dept', box).onchange = e => { st.ldept = e.target.value; draw(); };
      const body = $('#l-body', box);
      let d, t;
      try { [d, t] = await Promise.all([api('pay.report', { periode: st.periode, jenis: st.lap, cabang: st.cabang, dept: st.ldept || '' }), tplData()]); }
      catch (e) { if (alive && v === ver) body.innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; return; }
      if (!alive || v !== ver) return;
      let q = '';
      const view = () => repView(d, t.tpl, st.lap, q);
      const paint = () => { const x = view(); body.innerHTML = repTable(x, 'tbl-wrap lap-t', 't rsp') + (st.lap === 'rekap' && t.tpl.ttd ? repSign(t.tpl) : ''); };
      paint();
      $('#l-q', box).oninput = e => { q = e.target.value.toLowerCase(); paint(); };
      const nama = () => d.judul.replace(/[^A-Za-z0-9]+/g, '_') + '_' + st.periode;
      $('#l-csv', box).onclick = () => { const x = view(); saveCsv(nama() + '.csv', x.head, x.total ? x.rows.concat([x.total]) : x.rows); };
      $('#l-xls', box).onclick = e => busy(e.currentTarget, async () => { const f = await api('pay.reportExcel', { periode: st.periode, jenis: st.lap, cabang: st.cabang, dept: st.ldept || '', kolom: view().idx }); unduhXlsx(f); });
      $('#l-pdf', box).onclick = () => cetakLaporan(view(), t, last.label, st.lap === 'rekap');
    }
    const unduhXlsx = f => { if (f.url) { window.open(f.url, '_blank', 'noopener'); toast(f.pesan || 'Berkas dibuka di tab baru.', 'ok'); } else download(f.name, f.mime, f.data); };

    /* ---------- template laporan ---------- */
    async function template(v) {
      const d = await load(v, 'pay.tplGet'); if (!d) return;
      st.tpl = d;
      const box = boxEl(), t = JSON.parse(JSON.stringify(d.tpl));
      let data = null;
      try { data = await api('pay.report', { periode: st.periode, jenis: 'rekap' }); } catch (e) { data = null; }
      if (v !== ver || !alive) return;
      if (!data) data = { judul: 'Rekap Gaji', head: REK.map(x => x[1]), rows: [], uang: [3, 4, 5, 6, 7], total: null };
      $('#p-act', el).innerHTML = payIco('sheet', 'Contoh Excel', 'id="x-xls"') + payIco('file', 'Contoh PDF', 'id="x-pdf"') + '<button type="button" class="btn primary sm" id="x-save">' + ic('check', 'sm') + 'Simpan Template</button>';
      const chk = (id, on_, label, attr) => '<label class="check pv-chk"><input type="checkbox" ' + (id ? 'id="' + id + '"' : '') + (attr || '') + (on_ ? ' checked' : '') + '> ' + label + '</label>';
      box.innerHTML = '<div class="pv-tpl"><div class="pv-col"><div class="card pv-card"><h3 class="pv-h">Format Dokumen PDF &amp; Excel</h3>' + formHtml([
        { id: 'ori', label: 'Orientasi Kertas PDF', type: 'select', value: t.orientasi, opts: [['landscape', 'Landscape (Disarankan)'], ['portrait', 'Portrait']] },
        { id: 'uk', label: 'Ukuran Kertas', type: 'select', value: t.ukuran, opts: [['A4', 'A4 (210 × 297 mm)'], ['f4', 'F4 (215 × 330 mm)'], ['letter', 'Letter']] },
        { id: 'xl', label: 'Format Nominal di Excel', type: 'select', value: t.excel, full: true, opts: [['angka', 'Angka numerik murni (siap rumus SUM)'], ['teks', 'Teks "Rp 1.000.000"']] }]) + '</div>' +
        '<div class="card pv-card"><h3 class="pv-h">Kop Perusahaan &amp; Tanda Tangan</h3>' + chk('x-kop', t.kop, 'Tampilkan logo dan nama perusahaan') + chk('x-ttd', t.ttd, 'Sertakan blok tanda tangan persetujuan') +
        ['Dibuat oleh', 'Diperiksa oleh', 'Disetujui oleh'].map((l, i) => '<div class="pv-sg">' + formHtml([{ id: 'sn' + i, label: l + ' (Nama)', value: t.signers[i].nama }, { id: 'sj' + i, label: 'Jabatan', value: t.signers[i].jabatan }]) + '</div>').join('') + '</div>' +
        '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Kolom yang Ditampilkan</h3><span id="x-n"></span></div><div class="pv-cols">' + REK.map(x => chk('', t.kolom.indexOf(x[0]) >= 0, x[1], ' data-col="' + x[0] + '"')).join('') + '</div></div></div>' +
        '<div class="card pv-card pv-pre"><div class="pv-lhead"><b>Pratinjau Tata Letak</b><span id="x-ket"></span></div><div class="pv-sheet" id="x-doc"></div></div></div>';
      const read = () => {
        t.orientasi = fv(box, 'ori'); t.ukuran = fv(box, 'uk'); t.excel = fv(box, 'xl'); t.kop = $('#x-kop', box).checked; t.ttd = $('#x-ttd', box).checked;
        t.signers = [0, 1, 2].map(i => ({ nama: fv(box, 'sn' + i), jabatan: fv(box, 'sj' + i) }));
        t.kolom = $$('[data-col]', box).filter(c => c.checked).map(c => c.dataset.col);
      };
      const paint = () => {
        $('#x-n', box).textContent = t.kolom.length + ' dari ' + REK.length + ' kolom aktif';
        $('#x-ket', box).textContent = (t.ukuran === 'f4' ? 'F4' : t.ukuran === 'letter' ? 'Letter' : 'A4') + ' ' + (t.orientasi === 'portrait' ? 'Portrait' : 'Landscape');
        const x = repView(data, t, 'rekap', ''), more = x.rows.length > 5;
        $('#x-doc', box).innerHTML = (t.kop ? '<div class="pv-kop">' + (d.logo ? '<img src="' + esc(d.logo) + '" alt="">' : '') + '<div><b>' + esc(d.perusahaan) + '</b><span>Laporan Rekap Gaji · ' + esc(last.label) + '</span></div></div>' : '') +
          repTable({ head: x.head, rows: x.rows.slice(0, 5), total: x.total, uang: x.uang }, 'tbl-wrap', 't') + (more ? '<div class="muted" style="font-size:11px;padding:4px 0">… ' + (x.rows.length - 5) + ' baris lagi</div>' : '') + (t.ttd ? repSign(t) : '');
      };
      box.oninput = box.onchange = () => { read(); paint(); };
      paint();
      $('#x-save', el).onclick = e => busy(e.currentTarget, async () => { read(); if (!t.kolom.length) return toast('Pilih minimal satu kolom.', 'err'); const r = await api('pay.tplSave', { tpl: t }); st.tpl = Object.assign({}, d, { tpl: r.tpl }); toast('Template tersimpan.', 'ok'); });
      $('#x-pdf', el).onclick = () => { read(); cetakLaporan(repView(data, t, 'rekap', ''), Object.assign({}, d, { tpl: t }), last.label, true); };
      $('#x-xls', el).onclick = e => busy(e.currentTarget, async () => { read(); if (!last.items.length) return toast('Jalankan payroll dulu.', 'err'); await api('pay.tplSave', { tpl: t }); st.tpl = null; unduhXlsx(await api('pay.reportExcel', { periode: st.periode, jenis: 'rekap', kolom: repView(data, t, 'rekap', '').idx })); });
    }

    /* ---------- rekap pajak & BPJS ---------- */
    async function rekap(v) {
      const d = await load(v, 'pay.rekap', { periode: st.periode }); if (!d) return;
      const box = boxEl(), l = d.items, sum = f => l.reduce((a, x) => a + f(x), 0);
      if (!l.length) { box.innerHTML = '<div class="empty">Belum ada karyawan yang dihitung pada ' + esc(d.label) + '.</div>'; return; }
      st.rtab = st.rtab || 'pph';
      const kes = sum(x => x.kes_k + x.kes_p), tk = sum(x => x.jht + x.jp + x.jkk + x.jkm);
      $('#p-act', el).innerHTML = payIco('download', 'Unduh CSV PPh 21', 'id="r-csv"') + '<button type="button" class="btn primary sm" id="r-xls">' + ic('sheet', 'sm') + 'Unduh Rekap BPJS (Excel)</button>';
      const stat = (lb, val, sub) => '<div class="card pv-stat"><div class="lb"><span>' + lb + '</span></div><div class="nm">' + rp(val) + '</div><div class="pv-sub">' + sub + '</div></div>';
      box.innerHTML = '<div class="pv-stats">' + stat('Total PPh 21', sum(x => x.pph), l.length + ' karyawan · Skema ' + (d.metode === 'grossup' ? 'Gross up' : 'Gross')) + stat('Iuran BPJS Kesehatan', kes, 'Perusahaan ' + rp(sum(x => x.kes_p)) + ' · Karyawan ' + rp(sum(x => x.kes_k))) + stat('BPJS Ketenagakerjaan', tk, 'JHT, JP, JKK, JKM') + '</div>' +
        '<div class="card pv-card"><div class="pv-tabs"><button type="button" data-rt="pph">PPh 21 (TER &amp; 1721-A1)</button><button type="button" data-rt="bpjs">BPJS Kesehatan &amp; TK</button></div><div id="r-body"></div></div>' +
        '<div class="pv-mbar"><button type="button" class="btn primary block" id="r-xls2">' + ic('sheet', 'sm') + 'Excel BPJS</button></div>';
      const paint = () => {
        $$('[data-rt]', box).forEach(b => b.classList.toggle('on', b.dataset.rt === st.rtab));
        const td = (lb, val, cls) => '<td data-l="' + lb + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + val + '</td>';
        const nm = x => '<td class="rsp-title"><b>' + esc(x.nama) + '</b><div class="pv-nik">' + esc(x.nik) + '</div></td>';
        $('#r-body', box).innerHTML = st.rtab === 'pph'
          ? '<div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Nama Karyawan</th><th>NPWP / NIK</th><th>PTKP</th><th>Kategori TER</th><th class="r">Penghasilan Bruto</th><th class="r">PPh 21</th><th class="r">1721-A1</th></tr></thead><tbody>' +
            l.map(x => '<tr>' + nm(x) + td('NPWP / NIK', esc(x.npwp || x.ktp || '-'), 'mono') + td('PTKP', esc(x.ptkp)) + td('Kategori TER', x.ter ? '<span class="chip">TER ' + x.ter.kategori + ' (' + x.ter.tarif + '%)</span>' : '<span class="muted">-</span>') + td('Bruto', rp(x.bruto), 'r mono') + td('PPh 21', '<b>' + rp(x.pph) + '</b>', 'r mono') + td('1721-A1', payIco('file', 'Ringkasan 1721-A1', 'data-a1="' + esc(x.nik) + '"'), 'r') + '</tr>').join('') +
            '</tbody><tfoot><tr><th colspan="4">Total (' + l.length + ' karyawan)</th><th class="r">' + rp(sum(x => x.bruto)) + '</th><th class="r">' + rp(sum(x => x.pph)) + '</th><th></th></tr></tfoot></table></div>'
          : '<div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Nama Karyawan</th><th class="r">Kes. Karyawan</th><th class="r">Kes. Perusahaan</th><th class="r">JHT</th><th class="r">JP</th><th class="r">JKK</th><th class="r">JKM</th></tr></thead><tbody>' +
            l.map(x => '<tr>' + nm(x) + td('Kes. Karyawan', rp(x.kes_k), 'r mono') + td('Kes. Perusahaan', rp(x.kes_p), 'r mono') + td('JHT', rp(x.jht), 'r mono') + td('JP', rp(x.jp), 'r mono') + td('JKK', rp(x.jkk), 'r mono') + td('JKM', rp(x.jkm), 'r mono') + '</tr>').join('') +
            '</tbody><tfoot><tr><th>Total</th>' + ['kes_k', 'kes_p', 'jht', 'jp', 'jkk', 'jkm'].map(k => '<th class="r">' + rp(sum(x => x[k])) + '</th>').join('') + '</tr></tfoot></table></div>';
      };
      paint();
      $$('[data-rt]', box).forEach(b => b.onclick = () => { st.rtab = b.dataset.rt; paint(); });
      $('#r-csv', el).onclick = () => saveCsv('PPh21_' + st.periode + '.csv', ['no_induk', 'nama', 'npwp', 'nik_ktp', 'ptkp', 'ter', 'bruto', 'pph21'], l.map(x => [x.nik, x.nama, x.npwp, x.ktp, x.ptkp, x.ter ? x.ter.kategori + ' ' + x.ter.tarif + '%' : '', x.bruto, x.pph]));
      const xls = e => busy(e.currentTarget, async () => unduhXlsx(await api('pay.reportExcel', { periode: st.periode, jenis: 'bpjs' })));
      $('#r-xls', el).onclick = xls; $('#r-xls2', box).onclick = xls;
      $('#r-body', box).onclick = async e => {
        const b = e.target.closest('[data-a1]'); if (!b) return;
        busy(b, async () => {
          const a = await api('pay.report', { periode: st.periode, jenis: 'a1' }), row = a.rows.find(r => r.indexOf(b.dataset.a1) >= 0);
          if (!row) return toast('Belum ada data setahun untuk karyawan ini.', 'err');
          const kv = a.head.map((h, i) => [h, a.uang.indexOf(i) >= 0 ? rp(row[i]) : String(row[i])]);
          modal({ title: a.judul, body: kv.map(x => '<div class="kv"><span>' + esc(x[0]) + '</span><span class="mono">' + esc(x[1]) + '</span></div>').join(''),
            actions: [{ label: 'Tutup' }, { label: 'Cetak / PDF', cls: 'primary', onClick: async () => { printDoc('<!doctype html><title>1721-A1_' + esc(b.dataset.a1) + '</title><style>@page{size:A4;margin:18mm}body{font-family:Arial,sans-serif;font-size:12px}h1{font-size:16px}table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #ddd}td+td{text-align:right}</style><h1>' + esc(a.judul) + '</h1><table>' + kv.map(x => '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>').join('') + '</table><p style="color:#666;font-size:10px">Ringkasan internal, bukan formulir resmi DJP.</p>'); return true; } }] });
        });
      };
    }

    /* ---------- riwayat payroll & transfer ---------- */
    async function riwayat(v) {
      const d = await load(v, 'pay.riwayat', { tahun: st.tahun || '' }); if (!d) return;
      const box = boxEl(); st.tahun = d.tahun;
      if (st.bank && d.banks.indexOf(st.bank) < 0) st.bank = '';
      $('#p-act', el).innerHTML = '<select class="in" id="h-th">' + d.tahunList.map(y => '<option value="' + y + '"' + (y === d.tahun ? ' selected' : '') + '>Tahun ' + y + '</option>').join('') + '</select><select class="in" id="h-bank" aria-label="Bank pada berkas transfer"><option value="">Berkas: semua bank</option>' + d.banks.map(b => '<option value="' + esc(b) + '"' + (b === st.bank ? ' selected' : '') + '>Berkas: ' + esc(b) + ' saja</option>').join('') + '</select>';
      const status = x => x.perlu > 0 && x.dibayar >= x.perlu ? ['DIBAYAR', 'mint'] : x.dibayar > 0 ? ['SEBAGIAN', 'amber'] : x.status === 'Dikunci' || x.status === 'Disetujui' ? ['BELUM DIBAYAR', 'amber'] : [x.status === 'Dihitung' ? 'DIHITUNG' : x.status.toUpperCase(), ''];
      const akhir = d.items.find(x => x.status === 'Disetujui' || x.status === 'Dikunci');
      const stat = (lb, val) => '<div class="card pv-stat"><div class="lb"><span>' + lb + '</span></div><div class="nm">' + val + '</div></div>';
      box.innerHTML = '<div class="pv-stats">' + stat('Periode Disetujui (' + d.tahun + ')', d.selesai + ' <small>periode</small>') + stat('Total Gaji Tercatat Dibayar', rp(d.disalurkan)) + stat('Status Pembayaran Terakhir', akhir ? '<span class="chip ' + status(akhir)[1] + '">' + status(akhir)[0] + '</span> <small>' + esc(akhir.label) + '</small>' : '<small>-</small>') + '</div>' +
        '<div class="card pv-card"><h3 class="pv-h">Arsip Periode &amp; File Transfer Bank</h3><div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Periode</th><th>Tanggal Bayar</th><th>Karyawan</th><th class="r">Total Transfer Neto</th><th>Status</th><th class="r">Aksi</th></tr></thead><tbody>' +
        (d.items.map(x => { const ok = x.status === 'Disetujui' || x.status === 'Dikunci'; return '<tr><td class="rsp-title"><b>' + esc(x.label) + '</b></td><td data-l="Tanggal Bayar">' + (x.tanggal ? esc(fmtDate(x.tanggal)) : '-') + '</td><td data-l="Karyawan">' + x.karyawan + ' karyawan</td><td class="r mono" data-l="Total Neto">' + rp(x.neto) + '</td><td data-l="Status"><span class="chip ' + status(x)[1] + '">' + status(x)[0] + '</span></td><td class="r" data-l="Aksi"><button type="button" class="btn sm ico primary" title="' + (ok ? 'Unduh berkas transfer' : 'Setujui payroll dulu') + '" aria-label="Unduh berkas transfer" data-hf="' + x.periode + '"' + (ok ? '' : ' disabled') + '>' + ic('building', 'sm') + '</button> ' + payIco('eye', 'Lihat laporan', 'data-hv="' + x.periode + '"') + '</td></tr>'; }).join('') || '<tr><td colspan="6" class="empty">Belum ada payroll pada ' + d.tahun + '.</td></tr>') + '</tbody></table></div></div>';
      $('#h-th', el).onchange = e => { st.tahun = e.target.value; draw(); };
      $('#h-bank', el).onchange = e => { st.bank = e.target.value; };
      $$('[data-hf]', box).forEach(b => b.onclick = () => busy(b, async () => { const f = await api('pay.bayarFile', { periode: b.dataset.hf, semua: true, bank: st.bank || '' }); if (!f.rows.length) return toast('Tidak ada rekening yang cocok.', 'err'); saveCsv(f.name, f.head, f.rows); toast(f.rows.length + ' transfer · ' + rp(f.total) + (f.tanpaRekening ? ' · ' + f.tanpaRekening + ' tanpa rekening' : ''), 'ok', 5000); }));
      $$('[data-hv]', box).forEach(b => b.onclick = () => busy(b, async () => { st.periode = b.dataset.hv; st.lap = 'rekap'; st.tab = 'laporan'; st.cabang = ''; st.ldept = ''; await reload(); }));
    }

    /* ---------- kalkulator ---------- */
    function pajak() {
      const val = id => ((st.kal || {})[id] || '');
      boxEl().innerHTML = '<div class="kal"><form class="card" id="k-form">' + formHtml([{ id: 'pokok', label: 'Gaji pokok', rp: true, value: val('pokok'), full: true }, { id: 'tunj', label: 'Tunjangan tetap', rp: true, value: val('tunj') }, { id: 'lain', label: 'Bonus / lainnya', rp: true, value: val('lain') },
        { id: 'nikah', label: 'Status', type: 'select', value: val('nikah'), opts: [['TK', 'Tidak kawin'], ['K', 'Kawin']] }, { id: 'tg', label: 'Tanggungan', type: 'select', value: val('tg'), opts: [0, 1, 2, 3].map(n => [n, n]) }, { id: 'metode', label: 'Metode pajak', type: 'select', value: val('metode'), full: true, opts: [['gross', 'Gross (dipotong dari gaji)'], ['grossup', 'Gross up (tunjangan pajak)']] }]) +
        '<button class="btn primary" type="submit">Hitung</button></form><div class="card" id="k-out"><div class="empty">Isi gaji lalu tekan Hitung.</div></div></div>';
      $('#k-form', el).onsubmit = e => {
        e.preventDefault(); const f = $('#k-form', el);
        busy($('button[type=submit]', f), async () => {
          st.kal = { pokok: fv(f, 'pokok'), tunj: fv(f, 'tunj'), lain: fv(f, 'lain'), nikah: fv(f, 'nikah'), tg: fv(f, 'tg'), metode: fv(f, 'metode') };
          const d = await api('pay.kalkulator', { pokok: st.kal.pokok, tunjangan: st.kal.tunj, lain: st.kal.lain, nikah: st.kal.nikah, tanggungan: st.kal.tg, metode: st.kal.metode });
          const kv = (a, b2) => '<div class="kv"><span>' + a + '</span><span class="mono">' + b2 + '</span></div>';
          $('#k-out', el).innerHTML = kv('Bruto', rp(d.bruto)) + kv('Bruto kena pajak', rp(d.brutoPajak)) + kv('TER kategori ' + esc(d.kategori), d.tarif + '%') + kv('PPh 21 per bulan', rp(d.pph21)) + kv('BPJS ditanggung karyawan', rp(d.bpjs)) + kv('BPJS ditanggung perusahaan', rp(d.perusahaan)) + '<div class="kal-neto"><span>Diterima</span><b class="mono">' + rp(d.neto) + '</b></div>';
        });
      };
    }

    /* ---------- hitung ulang pajak ---------- */
    function ulang() {
      const box = boxEl();
      if (last.status !== 'Dihitung') { box.innerHTML = '<div class="empty">Hitung ulang pajak tersedia untuk periode berstatus Dihitung.</div>'; return; }
      box.innerHTML = '<div class="pay-acts"><div>' + payBtn('u-go', 'refresh', 'Hitung ulang pajak ' + esc(last.label), 'primary') + '</div></div><div data-out></div>';
      $('#u-go', box).onclick = e => busy(e.currentTarget, async () => {
        const d = await api('pay.recalc', { periode: st.periode }); last = await apiRetry('pay.get', { periode: st.periode });
        $('[data-out]', box).innerHTML = tbl(['Karyawan', 'PPh 21 sebelum', 'PPh 21 sesudah', 'Diterima sebelum', 'Diterima sesudah'], d.items.map(x => [who(x), rp(x.pphLama), '<b>' + rp(x.pph) + '</b>', rp(x.netoLama), rp(x.neto)]), [1, 2, 3, 4]);
        toast('Pajak dihitung ulang.', 'ok');
      });
    }

    /* ---------- DTP ---------- */
    async function dtp(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      const box = boxEl();
      box.innerHTML = '<div class="card pay-note">' + ic('shield', 'sm') + '<span>PPh 21 Ditanggung Pemerintah hanya untuk sektor dan penghasilan tertentu. Pastikan karyawan memenuhi syarat sebelum dicentang.</span></div>' +
        (d.set.dtp ? '' : '<div class="card pay-note">' + ic('alert', 'sm') + '<span>Fitur DTP belum diaktifkan di Pengaturan Payroll.</span></div>') +
        '<div class="pay-acts"><div>' + payBtn('d-save', 'check', 'Simpan', 'primary') + '</div></div><div data-pick></div>';
      const pick = pickFiltered($('[data-pick]', box), d.karyawan, x => ({ id: x.id, nama: x.nama, sub: x.nik + (x.departemen ? ' · ' + x.departemen : '') }), d.karyawan.filter(x => x.dtp).map(x => x.id));
      $('#d-save', box).onclick = e => busy(e.currentTarget, async () => {
        const shown = new Set($$('[data-pid]', box).map(c => c.dataset.pid));
        const rows = d.karyawan.filter(x => shown.has(x.id) && pick.sel.has(x.id) !== x.dtp).map(x => ({ id: x.id, dtp: pick.sel.has(x.id) }));
        if (!rows.length) return toast('Tidak ada perubahan.');
        await api('pay.profilSave', { rows }); toast('Tersimpan.', 'ok'); draw();
      });
    }

    /* ---------- transaksi NPP ---------- */
    async function npp(v) {
      const d = await load(v, 'pay.npp'); if (!d) return;
      const box = boxEl();
      box.innerHTML = '<div class="card pay-note">' + ic('shield', 'sm') + '<span>NPP ' + (d.npp ? '<b class="mono">' + esc(d.npp) + '</b>' : 'belum diisi (Pengaturan Payroll)') + '</span></div>' +
        tbl(['Periode', 'Peserta', 'JHT', 'JP', 'JKK', 'JKM', 'Total TK', 'Kesehatan', 'Status'], d.items.map(x => [esc(x.label), x.peserta, rp(x.jht), rp(x.jp), rp(x.jkk), rp(x.jkm), '<b>' + rp(x.tk) + '</b>', rp(x.kes), x.setor ? '<button type="button" class="chip mint" data-nb="' + x.periode + '" title="Batalkan">Disetor ' + esc(fmtDate(x.setor.tanggal)) + '</button>' : '<button type="button" class="btn sm" data-ns="' + x.periode + '">Tandai disetor</button>']), [1, 2, 3, 4, 5, 6, 7], 'Belum ada payroll yang disetujui.');
      $$('[data-ns]', box).forEach(b => b.onclick = () => { const m = modal({ title: 'Setoran BPJS', body: formHtml([{ id: 'tgl', label: 'Tanggal setor', type: 'date', value: todayStr() }, { id: 'ref', label: 'No. referensi', ph: 'Opsional' }]), actions: [{ label: 'Batal' }, { label: 'Simpan', cls: 'primary', onClick: async () => { await api('pay.nppSetor', { periode: b.dataset.ns, tanggal: fv(m.el, 'tgl'), ref: fv(m.el, 'ref') }); draw(); return true; } }] }); });
      $$('[data-nb]', box).forEach(b => b.onclick = async () => { if (!await confirmDlg('Batalkan status disetor?', '', 'Batalkan', true)) return; busy(b, async () => { await api('pay.nppSetor', { periode: b.dataset.nb, batal: true }); draw(); }); });
    }

    /* ---------- tarif BPJS & PTKP ---------- */
    const TARIF = [['bpjs_kes_k', 'BPJS Kesehatan karyawan (%)'], ['bpjs_kes_p', 'BPJS Kesehatan perusahaan (%)'], ['bpjs_kes_batas', 'Batas upah BPJS Kesehatan', 1], ['jht_k', 'JHT karyawan (%)'], ['jht_p', 'JHT perusahaan (%)'], ['jp_k', 'JP karyawan (%)'], ['jp_p', 'JP perusahaan (%)'], ['jp_batas', 'Batas upah JP', 1], ['jkk_p', 'JKK (%)'], ['jkm_p', 'JKM (%)'], ['ptkp_tk0', 'PTKP TK/0 setahun', 1], ['ptkp_tambahan', 'Tambahan PTKP per tanggungan', 1], ['terlambat_per_menit', 'Denda terlambat per menit', 1]];
    async function tarif(v) {
      const d = await load(v, 'pay.tarifGet'); if (!d) return;
      const box = boxEl(), nx = new Date(); nx.setMonth(nx.getMonth() + 1, 1);
      const next = nx.getFullYear() + '-' + String(nx.getMonth() + 1).padStart(2, '0') + '-01';
      box.innerHTML = '<div class="card" style="max-width:760px">' + formHtml(TARIF.map(t => ({ id: t[0], label: t[1], rp: !!t[2], value: d.now[t[0]] })).concat([{ id: 'berlaku', label: 'Berlaku mulai (tanggal 1)', type: 'date', value: next, full: true }])) +
        (isSuper ? '<button type="button" class="btn primary" id="tr-save">Simpan tarif baru</button>' : '') + '</div><h3 class="pay-sec">Riwayat tarif</h3>' +
        tbl(['Berlaku', 'Perubahan'], d.riwayat.map(r => [esc(fmtDate(r.berlaku)), Object.keys(r.nilai).map(k => esc((TARIF.find(t => t[0] === k) || [k, k])[1]) + ': <b class="mono">' + esc(/batas|ptkp|menit/.test(k) ? rpFmt(r.nilai[k]) : r.nilai[k]) + '</b>').join('<br>')]));
      if (isSuper) $('#tr-save', box).onclick = async e => { const b = e.currentTarget, nilai = {}; TARIF.forEach(t => { const raw = $('#f-' + t[0], box).value.trim(); if (raw !== '') nilai[t[0]] = t[2] ? rpNum(raw) : Number(raw.replace(',', '.')); });
        if (!await confirmDlg('Simpan tarif baru?', 'Berlaku untuk perhitungan mulai ' + esc(fmtDate(fv(box, 'berlaku'))) + '.', 'Simpan')) return;
        busy(b, async () => { const r = await api('pay.tarifSave', { berlaku: fv(box, 'berlaku'), nilai }); toast(r.n ? r.n + ' tarif disimpan.' : 'Tidak ada perubahan.', r.n ? 'ok' : ''); draw(); }); };
    }

    /* ---------- pengaturan payroll ---------- */
    async function atur(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      let tarif = null; try { tarif = (await api('pay.tarifGet', {})).now; } catch (e) { tarif = null; }
      if (v !== ver || !alive) return;
      const box = boxEl(), s = d.set, can = d.bisaUbah;
      const jrow = j => '<tr data-j><td data-l="Nama Jadwal"><input class="in" data-jn value="' + esc(j.nama) + '" maxlength="30" placeholder="Nama jadwal"></td><td data-l="Tgl Bayar"><input class="in" type="number" min="1" max="31" data-jt value="' + j.tgl_bayar + '"></td><td data-l="Cut-off"><input class="in" type="number" min="0" max="27" data-jc value="' + j.cutoff + '"></td><td class="r">' + (can ? payIco('trash', 'Hapus', 'data-rm') : '') + '</td></tr>';
      const krow = k => '<tr data-k data-jn2="' + k.jenis + '"><td data-l="Nama"><input class="in" data-kn value="' + esc(k.nama) + '" maxlength="60" placeholder="Nama komponen"></td><td data-l="Jenis"><select class="in pv-jenis ' + k.jenis + '" data-kj><option value="pendapatan">Pendapatan</option><option value="potongan"' + (k.jenis === 'potongan' ? ' selected' : '') + '>Potongan</option></select></td><td data-l="Per hari hadir"><input type="checkbox" class="pv-box" data-kh' + (k.harian ? ' checked' : '') + ' aria-label="Per hari hadir"></td><td data-l="Kena pajak"><input type="checkbox" class="pv-box" data-kp2' + (k.pajak !== false ? ' checked' : '') + ' aria-label="Kena pajak"></td><td class="r">' + (can ? payIco('trash', 'Hapus', 'data-rm') : '') + '</td></tr>';
      const known = s.komponen.map(k => k.jenis + '|' + k.nama.toLowerCase());
      const komp = s.komponen.concat(d.nama.filter(n => !known.includes(n.jenis + '|' + n.nama.toLowerCase()) && !/^gaji pokok$/i.test(n.nama)).map(n => ({ nama: n.nama, jenis: n.jenis, harian: false, pajak: true })));
      const pct = x => String(x).replace('.', ',') + '%';
      const prog = (nama, ket) => '<div class="pv-prog">' + ic('checkc', 'sm') + '<div><b>' + nama + '</b><span>' + ket + '</span></div></div>';
      const ro2 = (label, val) => '<div class="field"><label class="f">' + label + '</label><div class="pv-ro">' + val + '</div></div>';
      box.innerHTML = '<div class="set-wrap"><div class="card pv-card"><h3 class="pv-h">Perhitungan &amp; Pajak (PPh 21)</h3>' + formHtml([{ id: 'metode', label: 'Metode PPh 21', type: 'select', value: s.metode_pajak, opts: [['gross', 'Gross (dipotong dari gaji)'], ['grossup', 'Gross up (tunjangan pajak)']] },
        { id: 'pola', label: 'Hari kerja seminggu', type: 'select', value: s.pola, opts: [[5, '5 hari (Senin – Jumat)'], [6, '6 hari (Senin – Sabtu)']] }, { id: 'umk', label: 'Upah minimum (UMK/UMP) *', rp: true, value: s.umk || '', ph: 'mis. 5.067.381' }, { id: 'npp', label: 'NPP BPJS Ketenagakerjaan (opsional)', value: s.npp, ph: 'Nomor NPP' },
        { id: 'l75', label: 'Lembur', type: 'check', value: s.lembur75, ph: 'Aturan 75% bila ada tunjangan tidak tetap', full: true }, { id: 'dtp', label: 'PPh 21 DTP', type: 'check', value: s.dtp, ph: 'Aktifkan PPh 21 DTP (Ditanggung Pemerintah)', full: true }, { id: 'pro', label: 'Kehadiran', type: 'check', value: s.prorata_hadir, ph: 'Potong gaji sesuai kehadiran (prorata)', full: true }, { id: 'mulai', label: 'Absensi dihitung mulai', type: 'date', value: s.absen_mulai || d.mulai }]) + '</div>' +
        (tarif ? '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Aturan BPJS &amp; Jaminan Sosial</h3><button type="button" class="linkbtn" data-go="tarif">Ubah tarif</button></div><div class="pv-progs">' +
          prog('BPJS Kesehatan (' + pct(tarif.bpjs_kes_p) + ' perusahaan · ' + pct(tarif.bpjs_kes_k) + ' karyawan)', 'Batas upah ' + rp(tarif.bpjs_kes_batas)) + prog('JHT (' + pct(tarif.jht_p) + ' · ' + pct(tarif.jht_k) + ')', 'Tanpa batas upah') +
          prog('Jaminan Pensiun (' + pct(tarif.jp_p) + ' · ' + pct(tarif.jp_k) + ')', 'Batas upah ' + rp(tarif.jp_batas)) + prog('JKK ' + pct(tarif.jkk_p) + ' · JKM ' + pct(tarif.jkm_p), 'Ditanggung perusahaan') + '</div><div class="pv-note2">Dasar upah: Gaji Pokok + Tunjangan Tetap. Kepesertaan per orang diatur di Gaji per Karyawan.</div></div>' : '') +
        '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Lembur, Keterlambatan &amp; Absensi</h3><button type="button" class="linkbtn" data-go="tarifLembur">Tarif Lembur</button></div><div class="grid2 pform">' +
          ro2('Upah lembur per jam', '1/173 × upah sebulan (PP 35/2021)') + ro2('Potongan terlambat', tarif && tarif.terlambat_per_menit ? rp(tarif.terlambat_per_menit) + ' per menit' : 'Tidak dipotong') + ro2('Potongan kehadiran', s.prorata_hadir ? 'Upah tetap ÷ hari kerja × hari tanpa absensi, cuti, izin, sakit' : 'Upah tetap ÷ hari kerja × hari alpa') + ro2('Prorata masuk / keluar', 'Hari kerja aktif ÷ hari kerja periode') + '</div></div>' +
        '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Jadwal pembayaran</h3>' + (can ? payIco('plus', 'Tambah jadwal', 'data-jadd') : '') + '</div><div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Nama Jadwal</th><th>Tgl Bayar</th><th>Cut-off (0 = akhir bulan)</th><th class="r">Hapus</th></tr></thead><tbody data-js>' + s.jadwal.map(jrow).join('') + '</tbody></table></div></div>' +
        '<div class="card pv-card"><div class="pv-lhead"><h3 class="pv-h">Komponen gaji <span class="chip" data-kc></span></h3>' + (can ? payIco('plus', 'Tambah komponen', 'data-kadd2') : '') + '</div><div class="pv-tabs" data-kt><button type="button" class="on" data-kf="">Semua</button><button type="button" data-kf="pendapatan">Pendapatan</button><button type="button" data-kf="potongan">Potongan</button></div><div class="tbl-wrap"><table class="t rsp"><thead><tr><th>Nama komponen</th><th>Jenis</th><th>Per hari hadir</th><th>Kena pajak</th><th class="r">Hapus</th></tr></thead><tbody data-ks>' + komp.map(krow).join('') + '</tbody></table></div></div>' +
        (can ? '<div class="pv-foot"><button type="button" class="btn primary" id="g-save">Simpan pengaturan</button></div>' : '') + '</div>';
      if (!can) $$('input,select', box).forEach(i => { i.disabled = true; });
      const umk = $('#f-umk', box);
      const tandai = () => {
        const kosong = !rpNum(umk.value); umk.classList.toggle('err', kosong);
        $('#p-act', el).innerHTML = kosong ? '<span class="chip amber">' + ic('alert', 'sm') + '1 data wajib belum diisi</span>' : '';
        const n = $$('[data-k]', box).length; $('[data-kc]', box).textContent = n + ' komponen';
      };
      const saring = () => { const f = ($('[data-kf].on', box) || {}).dataset.kf; $$('[data-k]', box).forEach(r => { r.hidden = !!f && $('[data-kj]', r).value !== f; }); };
      umk.addEventListener('input', tandai); tandai();
      const wrap = $('.set-wrap', box);
      wrap.addEventListener('change', e => { if (e.target.matches('[data-kj]')) { e.target.className = 'in pv-jenis ' + e.target.value; saring(); } });
      wrap.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-rm')) {
          const tr = b.closest('tr'), nm = $('input', tr).value.trim();
          if (nm && !await confirmDlg('Hapus ' + (tr.hasAttribute('data-k') ? 'komponen' : 'jadwal') + '?', esc(nm) + ' dihapus setelah pengaturan disimpan.', 'Hapus', true)) return;
          tr.remove(); tandai(); return;
        }
        if (b.hasAttribute('data-kf')) { $$('[data-kf]', box).forEach(x => x.classList.toggle('on', x === b)); saring(); return; }
        if (b.hasAttribute('data-jadd')) $('[data-js]', box).insertAdjacentHTML('beforeend', jrow({ nama: '', tgl_bayar: 25, cutoff: 0 }));
        if (b.hasAttribute('data-kadd2')) { const f = ($('[data-kf].on', box) || {}).dataset.kf; $('[data-ks]', box).insertAdjacentHTML('beforeend', krow({ nama: '', jenis: f || 'pendapatan', harian: false, pajak: true })); tandai(); }
        if (b.id === 'g-save') busy(b, async () => {
          const komponen_ = $$('[data-k]', box).map(r => ({ nama: $('[data-kn]', r).value.trim(), jenis: $('[data-kj]', r).value, harian: $('[data-kh]', r).checked, pajak: $('[data-kp2]', r).checked }));
          const angka = komponen_.find(k => /^[\d.,\s]+$/.test(k.nama) && k.nama);
          if (angka) return toast('Nama komponen "' + angka.nama + '" berupa angka. Isi nama, mis. Tunjangan Makan.', 'err', 6000);
          await api('pay.setSave', { set: { metode_pajak: fv(box, 'metode'), pola: fv(box, 'pola'), umk: fv(box, 'umk'), npp: fv(box, 'npp'), lembur75: fv(box, 'l75'), dtp: fv(box, 'dtp'), prorata_hadir: fv(box, 'pro'), absen_mulai: fv(box, 'mulai'),
            jadwal: $$('[data-j]', box).map(r => ({ nama: $('[data-jn]', r).value, tgl_bayar: $('[data-jt]', r).value, cutoff: $('[data-jc]', r).value })), komponen: komponen_ } });
          toast('Pengaturan tersimpan. Hitung ulang payroll agar ikut terpakai.', 'ok', 5000);
        });
      };
    }

    /* ---------- gaji per karyawan ---------- */
    async function profil(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      const box = boxEl(), ch = (x, k, l) => '<label class="check"><input type="checkbox" data-pf="' + k + '"' + (x[k] ? ' checked' : '') + '> ' + l + '</label>';
      box.innerHTML = '<div class="pay-acts"><div>' + payBtn('pr-save', 'check', 'Simpan', 'primary') + '</div></div>' +
        '<div class="tbl-wrap"><table class="t"><thead><tr><th>Karyawan</th><th>Jadwal bayar</th><th>Level</th><th>Kepesertaan BPJS</th><th>Absensi</th></tr></thead><tbody>' + d.karyawan.map(x => '<tr data-pr="' + esc(x.id) + '"><td>' + who(x) + '</td><td><select class="in" data-pf="jadwal">' + d.set.jadwal.map(j => '<option' + (j.nama === x.jadwal ? ' selected' : '') + '>' + esc(j.nama) + '</option>').join('') + '</select></td><td><input class="in" data-pf="level" value="' + esc(x.level) + '" maxlength="30" style="min-width:110px"></td><td class="pf-checks">' + ch(x, 'bpjs_kes', 'Kesehatan') + ch(x, 'bpjs_tk', 'JHT/JKK/JKM') + ch(x, 'bpjs_jp', 'Pensiun') + '</td><td class="pf-checks">' + ch(x, 'bebas_absen', 'Tidak dipotong') + '</td></tr>').join('') + '</tbody></table></div>';
      const changed = new Set();
      box.onchange = e => { const r = e.target.closest('[data-pr]'); if (r) changed.add(r.dataset.pr); };
      $('#pr-save', box).onclick = e => busy(e.currentTarget, async () => {
        if (!changed.size) return toast('Tidak ada perubahan.');
        const rows = [...changed].map(id => { const r = $('[data-pr="' + id + '"]', box), o = { id }; $$('[data-pf]', r).forEach(i => { o[i.dataset.pf] = i.type === 'checkbox' ? i.checked : i.value; }); return o; });
        await api('pay.profilSave', { rows }); changed.clear(); toast('Tersimpan.', 'ok');
      });
    }

    /* el dipakai ulang antar halaman: pasang pendengar sekali saja */
    el.addEventListener('change', e => { if (e.target.id === 'p-per') { st.periode = e.target.value; st.page = 1; st.thrTgl = ''; st.cabang = ''; safe(); } if (e.target.id === 'p-dept') { st.dept = e.target.value; st.page = 1; prosesTable(); } });
    el.addEventListener('input', e => { if (e.target.matches('[data-rp]')) e.target.value = e.target.value.replace(/\D/g, '') ? rpFmt(rpNum(e.target.value)) : ''; });
    el.addEventListener('input', debounce(e => { if (e.target.id === 'p-q') { st.q = e.target.value; st.page = 1; prosesTable(); } }, 200));
    on(el, 'click', '[data-go]', b => goto(b.dataset.go));
    on(el, 'click', '[data-det]', b => { st.emp = b.dataset.det; goto('detail'); });
    on(el, 'click', '[data-slipgo]', b => { st.emp = b.dataset.slipgo; goto('slip'); });
    on(el, 'click', '#p-warn', b => { st.warn = !st.warn; st.page = 1; b.classList.toggle('on', st.warn); prosesTable(); });
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; prosesTable(); });
    on(el, 'click', '[data-lap]', b => { st.lap = b.dataset.lap; draw(); });
    on(el, 'click', '[data-kom]', b => busy(b, () => komponenModal(st.periode, b.dataset.kom, safe)));
    on(el, 'click', '[data-hdr]', b => busy(b, () => koreksiHadir(st.periode, b.dataset.hdr, safe)));
    on(el, 'click', '[data-lm]', b => busy(b, () => lemburModal(st.periode, b.dataset.lm)));
    const act = async (btn, name, msg, label, okMsg) => { if (!(await confirmDlg(label, msg, label, name === 'pay.reset'))) return; await busy(btn, async () => { await api(name, { periode: st.periode }); toast(okMsg, 'ok'); await reload(); }); };
    on(el, 'click', '#p-run', b => busy(b, runModal));
    on(el, 'click', '#p-submit', b => submit(b));
    on(el, 'click', '#p-imp', b => busy(b, impor_komponen));
    on(el, 'click', '#p-exp', b => busy(b, async () => { const f = await api('pay.komponenCsv', { periode: st.periode }); saveCsv(f.name, f.head, f.rows); }));
    on(el, 'click', '#p-reset', b => act(b, 'pay.reset', 'Hasil hitung dan perubahan komponen periode ' + esc(last.label) + ' dihapus. Data gaji induk tetap.', 'Reset periode', 'Periode direset.'));
    on(el, 'click', '#p-lock', b => act(b, 'pay.lock', 'Slip ' + last.stats.karyawan + ' karyawan (total ' + rp(last.stats.neto) + ') diterbitkan. Data payroll periode ini dikunci.', 'Terbitkan Slip', 'Periode dikunci. Slip gaji diterbitkan.'));
    on(el, 'click', '#p-open', async b => {
      const alasan = await promptDlg('Buka kunci periode', 'Alasan (wajib, dicatat di Log Audit)', 'Buka Kunci', 'Mis. koreksi tunjangan karyawan', true); if (!alasan) return;
      await busy(b, async () => { await api('pay.reopen', { periode: st.periode, alasan }); toast('Kunci dibuka.', 'ok'); await reload(); });
    });
    on(el, 'click', '#p-xls', b => busy(b, async () => { const f = await api('pay.excel', { periode: st.periode }); if (f.url) { window.open(f.url, '_blank', 'noopener'); toast(f.pesan || 'Berkas dibuka di tab baru.', 'ok'); } else download(f.name, f.mime, f.data); }));
    await reload();
  }
};
