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
  ['Gaji', [['jalan', 'wallet', 'Jalankan Payroll'], ['bayar', 'send', 'Pembayaran'], ['slip', 'slip', 'Slip Gaji'], ['thr', 'gift', 'Jalankan THR'], ['komponen', 'edit', 'Ubah Komponen'], ['impor', 'upload', 'Impor Payroll'], ['mantan', 'user', 'Mantan Karyawan'], ['laporan', 'sheet', 'Laporan']]],
  ['Pajak & BPJS', [['pajak', 'file', 'Kalkulator Pajak'], ['ulang', 'refresh', 'Hitung Ulang Pajak'], ['dtp', 'shield', 'PPh 21 DTP'], ['npp', 'history', 'Transaksi NPP'], ['tarif', 'sliders', 'Tarif BPJS & PTKP']]],
  ['Pengaturan', [['atur', 'sliders', 'Pengaturan Payroll'], ['profil', 'users', 'Gaji per Karyawan']]]
];
const PAY_TITLE = {}; PAY_MENU.forEach(g => g[1].forEach(x => { PAY_TITLE[x[0]] = x[2]; }));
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
    const frame = () => {
      const r = last, s = r.status, home = st.tab === 'home';
      const chip = ' <span class="chip ' + (s === 'Dikunci' ? 'mint' : s === 'Draft' ? '' : 'amber') + '" style="vertical-align:middle">' + esc(s.toUpperCase()) + '</span>';
      const perPage = ['home', 'jalan', 'bayar', 'slip', 'thr', 'mantan', 'laporan', 'ulang'].includes(st.tab);
      el.innerHTML = (home ? '' : '<button type="button" class="linkbtn pay-back" data-go="home">← Payroll</button>') +
        dHead(home ? 'Payroll ' + r.label : PAY_TITLE[st.tab], perPage ? 'Periode ' + fmtRange(r.start, r.end) : '', perPage ? perSelect() : '', perPage ? chip : '') + '<div id="p-body"></div>';
      draw();
    };
    const PAGES = () => ({ home, jalan, bayar, slip, thr, komponen, impor, mantan, laporan, pajak, ulang, dtp, npp, tarif, atur, profil });
    const draw = () => { ver++; clearTimeout(timer); PAGES()[st.tab](ver); };
    const reload = async () => { const r = await apiRetry('pay.get', { periode: st.periode }); if (!alive) return; last = r; st.periode = r.periode; frame(); };
    const safe = () => reload().catch(e => { if (e.code !== 'LOGIN') toast(limitErr(e), 'err'); });
    const fail = v => e => { if (alive && v === ver && e.code !== 'LOGIN') boxEl().innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; };
    const goto = tab => { st.tab = tab; st.page = 1; st.q = ''; frame(); window.scrollTo(0, 0); };
    /* Ambil data lalu gambar, hanya bila halaman masih sama. */
    const load = async (v, name, body) => { boxEl().innerHTML = loadingHtml(4); const d = await api(name, body || {}).catch(fail(v)); return d && v === ver && alive ? d : null; };
    const buka = () => last.status === 'Draft' || last.status === 'Dihitung';

    /* ---------- beranda payroll ---------- */
    function home() {
      const r = last, sx = r.stats, s = r.status;
      const step = [['Hitung', s !== 'Draft' && s !== 'Berlanjut'], ['Setujui', s === 'Disetujui' || s === 'Dikunci'], ['Terbitkan slip', s === 'Dikunci'], ['Bayar', r.dibayar > 0 && r.dibayar >= r.items.filter(i => i.neto > 0).length]];
      const now = step.findIndex(x => !x[1]);
      boxEl().innerHTML = '<div class="grid3 pay-stats"><div class="card stat"><div class="lb"><span>Karyawan dihitung</span>' + ic('users') + '</div><div class="nm">' + sx.karyawan + '<small> / ' + sx.aktif + '</small></div></div>' +
        '<div class="card stat"><div class="lb"><span>Total Diterima</span>' + ic('wallet') + '</div><div class="nm">' + rp(sx.neto) + '</div></div>' +
        '<div class="card stat"><div class="lb"><span>Sudah dibayar</span>' + ic('send') + '</div><div class="nm">' + r.dibayar + '<small> / ' + sx.karyawan + '</small></div></div></div>' +
        '<div class="pay-steps">' + step.map((x, i) => '<span class="' + (x[1] ? 'done' : i === now ? 'now' : '') + '"><i>' + (x[1] ? ic('check', 'sm') : i + 1) + '</i>' + x[0] + '</span>').join('') + '</div>' +
        (s === 'Dihitung' && r.diajukan_at ? '<div class="card pay-note">' + ic('clock', 'sm') + '<span>Menunggu persetujuan Super Admin · diajukan ' + esc(fmtStamp(r.diajukan_at)) + '</span></div>' : '') +
        PAY_MENU.map(g => '<h3 class="pay-sec">' + g[0] + '</h3><div class="pay-menu">' + g[1].map(x => '<button type="button" class="pay-tile" data-go="' + x[0] + '"><span>' + ic(x[1]) + '</span>' + x[2] + '</button>').join('') + '</div>').join('');
    }

    /* ---------- jalankan payroll ---------- */
    const filtered = () => last.items.filter(i => (!st.q || (i.nama + ' ' + i.nik).toLowerCase().includes(st.q.toLowerCase())) && (!st.dept || i.dept_id === st.dept) && (!st.warn || i.warn));
    const prosesTable = () => {
      const r = last, s = r.status, rows = filtered(), pages = rows.slice((st.page - 1) * PS, st.page * PS);
      const uang = v => v ? rp(v) : '<span class="muted">-</span>';
      const two = (a, av, b, bv, c, cv) => [[a, av], [b, bv], [c, cv]].filter(x => x[1]).map(x => '<div class="sub2"><span>' + x[0] + '</span>' + rp(x[1]) + '</div>').join('') || '<span class="muted">-</span>';
      $('#p-tbl', el).innerHTML = '<div class="tbl-wrap"><table class="t pay-t"><thead><tr><th>Karyawan</th><th class="r">Gaji Pokok</th><th class="r">Tunjangan</th><th class="r" title="Hadir / hari kerja">Hadir</th><th class="r">Lembur Disetujui</th><th class="r">Pendapatan Tambahan</th><th class="r">BPJS &amp; PPh 21</th><th class="r">Potongan</th><th class="r">Total Diterima</th><th></th></tr></thead><tbody>' +
        (pages.length ? pages.map(i => { const k = i.rinci; return '<tr><td><b>' + esc(i.nama) + '</b><div class="muted" style="font-size:11.5px">' + esc(i.nik) + (i.status_kerja ? ' · ' + esc(i.status_kerja) : '') + '</div></td>' +
          '<td class="r mono">' + rp(k.pokok) + '</td><td class="r mono">' + uang(k.tunjangan) + '</td>' +
          '<td class="r mono" style="white-space:nowrap">' + i.hm + ' / ' + i.hs + '</td>' +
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
      if (!await confirmDlg(isSuper ? 'Simpan & jalankan payroll?' : 'Ajukan payroll?', isSuper ? 'Payroll ' + esc(last.label) + ' disetujui dan siap dibayar. Total ' + rp(last.stats.neto) + '.' : 'Payroll ' + esc(last.label) + ' dikirim ke Super Admin untuk disetujui.', isSuper ? 'Jalankan' : 'Ajukan')) return;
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
      const box = boxEl();
      if (!d.terbit) { box.innerHTML = '<div class="empty">Slip terbit setelah periode ' + esc(last.label) + ' disetujui dan dikunci.</div>'; return; }
      const adaThr = d.items.some(x => x.thr);
      box.innerHTML = '<div class="pay-acts"><div>' + payBtn('s-pdf', 'download', 'Unduh semua / terpilih', 'primary') + payBtn('s-mail', 'mail', 'Kirim Email') + (adaThr ? payBtn('s-thr', 'gift', 'Slip THR') : '') + '</div></div><div data-pick></div>';
      const pick = pickFiltered($('[data-pick]', box), d.items, x => ({ id: x.id, nama: x.nama, sub: x.nik + (x.departemen ? ' · ' + x.departemen : '') + (x.email ? '' : ' · tanpa email'), kanan: '<span class="mono">' + rp(x.neto) + '</span>' + payIco('download', 'Unduh slip', 'data-s1="' + esc(x.id) + '"') }), d.items.map(x => x.id));
      const perlu = () => { if (!pick.sel.size) toast('Pilih karyawan.', 'err'); return pick.sel.size; };
      $('#s-pdf', box).onclick = e => busy(e.currentTarget, async () => { if (!perlu()) return; const ids = [...pick.sel]; for (let i = 0; i < ids.length; i += 100) { const part = ids.slice(i, i + 100); const f = await api(part.length === 1 ? 'slip.pdf' : 'pay.slipDownload', part.length === 1 ? { periode: st.periode, karyawan_id: part[0] } : { periode: st.periode, ids: part }); download(ids.length > 100 ? f.name.replace('.pdf', '_' + (i / 100 + 1) + '.pdf') : f.name, f.mime, f.data); } });
      $('#s-mail', box).onclick = async e => { const b = e.currentTarget; if (!perlu()) return; if (!await confirmDlg('Kirim email slip?', pick.sel.size + ' karyawan akan menerima email berisi tautan slip ' + esc(last.label) + '.', 'Kirim')) return; busy(b, async () => { const r = await api('pay.slipKirim', { periode: st.periode, ids: [...pick.sel] }); toast(r.terkirim + ' email masuk antrean' + (r.tanpaEmail ? ' · ' + r.tanpaEmail + ' tanpa email' : ''), 'ok'); }); };
      if (adaThr) $('#s-thr', box).onclick = e => busy(e.currentTarget, async () => { if (!perlu()) return; const f = await api('pay.slipDownloadThr', { periode: st.periode, ids: [...pick.sel] }); download(f.name, f.mime, f.data); });
      on($('[data-pick]', box), 'click', '[data-s1]', (b, e) => { e.preventDefault(); busy(b, async () => { const f = await api('slip.pdf', { periode: st.periode, karyawan_id: b.dataset.s1 }); download(f.name, f.mime, f.data); }); });
    }

    /* ---------- THR ---------- */
    async function thr(v) {
      st.thrTgl = st.thrTgl || todayStr();
      const box = boxEl(); box.innerHTML = '<div class="toolbar"><label class="f" for="t-tgl" style="margin:0">Tanggal hari raya</label><input class="in" type="date" id="t-tgl" value="' + st.thrTgl + '" style="width:auto"></div><div id="t-body">' + loadingHtml(4) + '</div>';
      const d = await api('pay.thr', { periode: st.periode, tanggal: st.thrTgl }).catch(fail(v)); if (!d || v !== ver || !alive) return;
      const body = $('#t-body', el), bisa = d.status === 'Draft' || d.status === 'Dihitung', ada = d.items.filter(x => x.diterapkan !== null);
      body.innerHTML = '<div class="pay-acts"><div>' + (bisa ? payBtn('t-go', 'check', 'Masukkan ke payroll ' + esc(last.label), 'primary') : '') + payBtn('t-csv', 'download', 'CSV') + '</div><div><b class="mono" id="t-tot"></b></div></div><div data-pick></div>';
      const sel = pickList($('[data-pick]', body), d.items.map(x => ({ id: x.id, nama: x.nama, sub: x.nik + ' · ' + x.bulan + ' bulan · upah ' + rp(x.upah), off: !x.thr || !bisa, kanan: '<span class="mono">' + rp(x.thr) + '</span>' + (x.diterapkan !== null ? '<span class="chip mint">Masuk</span>' : '') })),
        (ada.length ? ada : d.items.filter(x => x.thr > 0)).map(x => x.id), s => { const t = $('#t-tot', body); if (t) t.textContent = rp(d.items.filter(x => s.has(x.id)).reduce((a, x) => a + x.thr, 0)); });
      $('#t-csv', body).onclick = () => saveCsv('THR_' + st.periode + '.csv', ['no_induk', 'nama', 'tanggal_masuk', 'masa_kerja_bulan', 'upah', 'thr'], d.items.map(x => [x.nik, x.nama, x.masuk, x.bulan, x.upah, x.thr]));
      if (bisa) $('#t-go', body).onclick = e => { const b = e.currentTarget; busy(b, async () => { const r = await api('pay.thrApply', { periode: st.periode, tanggal: st.thrTgl, ids: [...sel] }); toast('THR ' + r.jumlah + ' karyawan · ' + rp(r.total), 'ok'); await reload(); }); };
      $('#t-tgl', el).onchange = e => { if (e.target.value) { st.thrTgl = e.target.value; draw(); } };
    }

    /* ---------- ubah komponen induk (massal) ---------- */
    async function komponen(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      const box = boxEl(), first = todayStr().slice(0, 8) + '01';
      box.innerHTML = '<div class="pay-2"><div class="card">' + formHtml([
        { id: 'jenis', label: 'Jenis', type: 'select', opts: [['pendapatan', 'Pendapatan'], ['potongan', 'Potongan']] },
        { id: 'aksi', label: 'Tindakan', type: 'select', opts: [['tetapkan', 'Tetapkan nominal'], ['naik_pct', 'Naikkan %'], ['naik_rp', 'Naikkan Rp'], ['hentikan', 'Hentikan']] },
        { id: 'nama', label: 'Komponen', ph: 'mis. Gaji Pokok', full: true }, { id: 'nilai', label: 'Nilai', ph: '0' }, { id: 'berlaku', label: 'Berlaku mulai', type: 'date', value: first },
        { id: 'tetap', label: 'Komponen baru', type: 'check', value: true, ph: 'Tunjangan tetap', full: true }]) +
        '<datalist id="kn-list">' + [...new Set(['Gaji Pokok'].concat(d.nama.map(x => x.nama)))].map(n => '<option value="' + esc(n) + '">').join('') + '</datalist><button type="button" class="btn primary" id="m-go">Tinjau perubahan</button></div><div class="card"><div data-pick></div></div></div>';
      $('#f-nama', box).setAttribute('list', 'kn-list');
      const pick = pickFiltered($('[data-pick]', box), d.karyawan, x => ({ id: x.id, nama: x.nama, sub: x.nik + (x.departemen ? ' · ' + x.departemen : '') }), d.karyawan.map(x => x.id));
      const sync = () => { const a = fv(box, 'aksi'), n = $('#f-nilai', box); n.disabled = a === 'hentikan'; n.previousElementSibling.textContent = a === 'naik_pct' ? 'Persen (%)' : 'Nominal (Rp)'; };
      $('#f-aksi', box).onchange = sync; sync();
      $('#f-nilai', box).oninput = e => { if (fv(box, 'aksi') !== 'naik_pct') e.target.value = e.target.value.replace(/\D/g, '') ? rpFmt(rpNum(e.target.value)) : ''; };
      $('#m-go', box).onclick = e => busy(e.currentTarget, async () => {
        const aksi = fv(box, 'aksi'), raw = $('#f-nilai', box).value;
        const body = { ids: [...pick.sel], jenis: fv(box, 'jenis'), nama: fv(box, 'nama'), aksi, nilai: aksi === 'naik_pct' ? Number(raw.replace(',', '.')) : rpNum(raw), berlaku: fv(box, 'berlaku'), tetap: fv(box, 'tetap') };
        if (!body.ids.length) return toast('Pilih karyawan.', 'err');
        if (aksi !== 'hentikan' && raw === '') return toast('Isi nilainya.', 'err');
        const c = await api('pay.massalCek', body);
        if (!c.items.length) return toast('Tidak ada yang berubah. Cek nama komponen.', 'err');
        modal({ title: c.items.length + ' karyawan berubah', wide: true, noFocus: true, body: tbl(['Karyawan', 'Sebelum', 'Sesudah'], c.items.map(x => [who(x), rp(x.lama), rp(x.baru)]), [1, 2]),
          actions: [{ label: 'Batal' }, { label: 'Terapkan', cls: 'primary', onClick: async () => { const r = await api('pay.massal', body); toast(r.n + ' karyawan diperbarui. Hitung ulang payroll agar ikut terpakai.', 'ok', 5000); draw(); return true; } }] });
      });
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
    async function laporan(v) {
      st.lap = st.lap || 'rekap';
      const box = boxEl(), cab = [...new Set(last.items.map(i => i.cabang).filter(Boolean))];
      const s = last.status;
      box.innerHTML = '<div class="pay-acts"><div>' + (cab.length > 1 ? '<select class="in" id="l-cab" style="width:auto"><option value="">Semua cabang</option>' + cab.map(c => '<option' + (c === st.cabang ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' : '') +
        '<span class="chip ' + (s === 'Dikunci' ? 'mint' : 'amber') + '">' + ic('lock', 'sm') + (s === 'Dikunci' ? 'Terkunci' : 'Belum dikunci') + '</span>' + (s === 'Disetujui' ? payBtn('p-lock', 'lock', 'Kunci periode') : '') + '</div><div>' + payBtn('l-bank', 'wallet', 'Unduh e-banking') + payBtn('p-xls', 'sheet', 'Excel') + '</div></div>' +
        '<div class="lap-wrap"><nav class="lap-nav">' + LAP.map(g => '<div><h4>' + g[0] + '</h4>' + g[1].map(x => '<button type="button" data-lap="' + x[0] + '"' + (st.lap === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>').join('') +
        '<div><h4>Slip</h4><button type="button" data-go="slip">Slip Gaji &amp; THR</button></div></nav><div id="l-body"></div></div>';
      $('#l-bank', box).onclick = e => busy(e.currentTarget, async () => { const f = await api('pay.bayarFile', { periode: st.periode }); if (!f.rows.length) return toast('Tidak ada transfer: sudah dibayar atau belum ada rekening.', 'err'); saveCsv(f.name, f.head, f.rows); });
      if ($('#l-cab', box)) $('#l-cab', box).onchange = e => { st.cabang = e.target.value; draw(); };
      const body = $('#l-body', box); body.innerHTML = loadingHtml(4);
      let d;
      try { d = await api('pay.report', { periode: st.periode, jenis: st.lap, cabang: st.cabang }); }
      catch (e) { if (alive && v === ver) body.innerHTML = '<div class="empty">' + esc(limitErr(e)) + '</div>'; return; }
      if (!alive || v !== ver) return;
      const num = i => d.rows.length && typeof d.rows[0][i] === 'number';
      const cell = (x, i) => x === '' || x == null ? '' : d.uang.indexOf(i) >= 0 ? rp(x) : /^\d{4}-\d\d-\d\d$/.test(x) ? esc(fmtDate(x)) : esc(x);
      const tr = (r, tag) => '<tr>' + r.map((x, i) => '<' + tag + (num(i) ? ' class="r mono"' : '') + '>' + cell(x, i) + '</' + tag + '>').join('') + '</tr>';
      body.innerHTML = '<div class="pay-acts"><div><h3 class="h-title">' + esc(d.judul) + '</h3></div><div>' + payBtn('l-csv', 'download', 'Unduh CSV') + '</div></div><div class="tbl-wrap lap-t"><table class="t"><thead><tr>' + d.head.map((h, i) => '<th' + (num(i) ? ' class="r"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        (d.rows.length ? d.rows.map(r => tr(r, 'td')).join('') : '<tr><td class="empty" colspan="' + d.head.length + '">Tidak ada data.</td></tr>') + '</tbody>' + (d.total && d.rows.length ? '<tfoot>' + tr(d.total, 'th') + '</tfoot>' : '') + '</table></div>';
      $('#l-csv', body).onclick = () => saveCsv(d.judul.replace(/[^A-Za-z0-9]+/g, '_') + '_' + st.periode + '.csv', d.head, d.total ? d.rows.concat([d.total]) : d.rows);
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
      const box = boxEl(), s = d.set, can = d.bisaUbah;
      const jrow = j => '<div class="set-row j" data-j><input class="in" data-jn value="' + esc(j.nama) + '" maxlength="30" placeholder="Nama jadwal"><label>Tgl bayar<input class="in" type="number" min="1" max="31" data-jt value="' + j.tgl_bayar + '"></label><label>Cut-off<input class="in" type="number" min="0" max="27" data-jc value="' + j.cutoff + '"></label>' + (can ? payIco('trash', 'Hapus', 'data-rm') : '') + '</div>';
      const krow = k => '<div class="set-row k" data-k><input class="in" data-kn value="' + esc(k.nama) + '" maxlength="60" placeholder="Nama komponen"><select class="in" data-kj><option value="pendapatan">Pendapatan</option><option value="potongan"' + (k.jenis === 'potongan' ? ' selected' : '') + '>Potongan</option></select><label class="check"><input type="checkbox" data-kh' + (k.harian ? ' checked' : '') + '> Per hari hadir</label><label class="check"><input type="checkbox" data-kp2' + (k.pajak !== false ? ' checked' : '') + '> Kena pajak</label>' + (can ? payIco('trash', 'Hapus', 'data-rm') : '') + '</div>';
      const known = s.komponen.map(k => k.jenis + '|' + k.nama.toLowerCase());
      const komp = s.komponen.concat(d.nama.filter(n => !known.includes(n.jenis + '|' + n.nama.toLowerCase()) && !/^gaji pokok$/i.test(n.nama)).map(n => ({ nama: n.nama, jenis: n.jenis, harian: false, pajak: true })));
      box.innerHTML = '<div class="set-wrap"><div class="card"><h3 class="h-title">Perhitungan</h3>' + formHtml([{ id: 'metode', label: 'Metode PPh 21', type: 'select', value: s.metode_pajak, opts: [['gross', 'Gross (dipotong dari gaji)'], ['grossup', 'Gross up (tunjangan pajak)']] },
        { id: 'pola', label: 'Hari kerja seminggu', type: 'select', value: s.pola, opts: [[5, '5 hari'], [6, '6 hari']] }, { id: 'umk', label: 'Upah minimum (dasar BPJS Kes)', rp: true, value: s.umk || '' }, { id: 'npp', label: 'NPP BPJS Ketenagakerjaan', value: s.npp },
        { id: 'l75', label: 'Lembur', type: 'check', value: s.lembur75, ph: 'Aturan 75% bila ada tunjangan tidak tetap', full: true }, { id: 'dtp', label: 'PPh 21 DTP', type: 'check', value: s.dtp, ph: 'Aktifkan', full: true }]) + '</div>' +
        '<div class="card"><div class="kp-head"><h3 class="h-title">Jadwal pembayaran</h3>' + (can ? '<button type="button" class="linkbtn" data-jadd>+ Tambah</button>' : '') + '</div><div data-js>' + s.jadwal.map(jrow).join('') + '</div></div>' +
        '<div class="card"><div class="kp-head"><h3 class="h-title">Komponen gaji</h3>' + (can ? '<button type="button" class="linkbtn" data-kadd2>+ Tambah</button>' : '') + '</div><div data-ks>' + komp.map(krow).join('') + '</div></div>' +
        (can ? '<div class="pay-foot"><span></span><button type="button" class="btn primary" id="g-save">Simpan pengaturan</button></div>' : '') + '</div>';
      if (!can) $$('input,select', box).forEach(i => { i.disabled = true; });
      const wrap = $('.set-wrap', box);
      wrap.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-rm')) b.closest('.set-row').remove();
        if (b.hasAttribute('data-jadd')) $('[data-js]', box).insertAdjacentHTML('beforeend', jrow({ nama: '', tgl_bayar: 25, cutoff: 0 }));
        if (b.hasAttribute('data-kadd2')) $('[data-ks]', box).insertAdjacentHTML('beforeend', krow({ nama: '', jenis: 'pendapatan', harian: false, pajak: true }));
        if (b.id === 'g-save') busy(b, async () => {
          await api('pay.setSave', { set: { metode_pajak: fv(box, 'metode'), pola: fv(box, 'pola'), umk: fv(box, 'umk'), npp: fv(box, 'npp'), lembur75: fv(box, 'l75'), dtp: fv(box, 'dtp'),
            jadwal: $$('[data-j]', box).map(r => ({ nama: $('[data-jn]', r).value, tgl_bayar: $('[data-jt]', r).value, cutoff: $('[data-jc]', r).value })),
            komponen: $$('[data-k]', box).map(r => ({ nama: $('[data-kn]', r).value, jenis: $('[data-kj]', r).value, harian: $('[data-kh]', r).checked, pajak: $('[data-kp2]', r).checked })) } });
          toast('Pengaturan tersimpan. Hitung ulang payroll agar ikut terpakai.', 'ok', 5000);
        });
      };
    }

    /* ---------- gaji per karyawan ---------- */
    async function profil(v) {
      const d = await load(v, 'pay.setGet'); if (!d) return;
      const box = boxEl(), ch = (x, k, l) => '<label class="check"><input type="checkbox" data-pf="' + k + '"' + (x[k] ? ' checked' : '') + '> ' + l + '</label>';
      box.innerHTML = '<div class="pay-acts"><div>' + payBtn('pr-save', 'check', 'Simpan', 'primary') + '</div></div>' +
        '<div class="tbl-wrap"><table class="t"><thead><tr><th>Karyawan</th><th>Jadwal bayar</th><th>Level</th><th>Kepesertaan BPJS</th></tr></thead><tbody>' + d.karyawan.map(x => '<tr data-pr="' + esc(x.id) + '"><td>' + who(x) + '</td><td><select class="in" data-pf="jadwal">' + d.set.jadwal.map(j => '<option' + (j.nama === x.jadwal ? ' selected' : '') + '>' + esc(j.nama) + '</option>').join('') + '</select></td><td><input class="in" data-pf="level" value="' + esc(x.level) + '" maxlength="30" style="min-width:110px"></td><td class="pf-checks">' + ch(x, 'bpjs_kes', 'Kesehatan') + ch(x, 'bpjs_tk', 'JHT/JKK/JKM') + ch(x, 'bpjs_jp', 'Pensiun') + '</td></tr>').join('') + '</tbody></table></div>';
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
    on(el, 'click', '#p-warn', b => { st.warn = !st.warn; st.page = 1; b.classList.toggle('on', st.warn); prosesTable(); });
    on(el, 'click', '[data-pg]', b => { st.page += +b.dataset.pg; prosesTable(); });
    on(el, 'click', '[data-lap]', b => { st.lap = b.dataset.lap; draw(); });
    on(el, 'click', '[data-kom]', b => busy(b, () => komponenModal(st.periode, b.dataset.kom, safe)));
    on(el, 'click', '[data-lm]', b => busy(b, () => lemburModal(st.periode, b.dataset.lm)));
    const act = async (btn, name, msg, label, okMsg) => { if (!(await confirmDlg(label, msg, label, name === 'pay.reset'))) return; await busy(btn, async () => { await api(name, { periode: st.periode }); toast(okMsg, 'ok'); await reload(); }); };
    on(el, 'click', '#p-run', b => busy(b, runModal));
    on(el, 'click', '#p-submit', b => submit(b));
    on(el, 'click', '#p-imp', b => busy(b, impor_komponen));
    on(el, 'click', '#p-exp', b => busy(b, async () => { const f = await api('pay.komponenCsv', { periode: st.periode }); saveCsv(f.name, f.head, f.rows); }));
    on(el, 'click', '#p-reset', b => act(b, 'pay.reset', 'Hasil hitung dan perubahan komponen periode ' + esc(last.label) + ' dihapus. Data gaji induk tetap.', 'Reset periode', 'Periode direset.'));
    on(el, 'click', '#p-lock', b => act(b, 'pay.lock', 'Data payroll tidak bisa diubah lagi dan slip gaji diterbitkan ke karyawan.', 'Kunci Periode', 'Periode dikunci. Slip gaji diterbitkan.'));
    on(el, 'click', '#p-open', async b => {
      const alasan = await promptDlg('Buka kunci periode', 'Alasan (wajib, dicatat di Log Audit)', 'Buka Kunci', 'Mis. koreksi tunjangan karyawan', true); if (!alasan) return;
      await busy(b, async () => { await api('pay.reopen', { periode: st.periode, alasan }); toast('Kunci dibuka.', 'ok'); await reload(); });
    });
    on(el, 'click', '#p-xls', b => busy(b, async () => { const f = await api('pay.excel', { periode: st.periode }); if (f.url) { window.open(f.url, '_blank', 'noopener'); toast(f.pesan || 'Berkas dibuka di tab baru.', 'ok'); } else download(f.name, f.mime, f.data); }));
    await reload();
  }
};
