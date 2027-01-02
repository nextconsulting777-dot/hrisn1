/* ============================ LOGO, NOTIFIKASI SUARA, PASANG APLIKASI ============================ */
ICONS.bell = '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/>';
ICONS.image = '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>';
ICONS.download2 = ICONS.download || '';

/* ---------- foto profil ---------- */
const avatarHtml = (cls, initials, foto) => '<div class="avatar ' + cls + (foto ? ' has-photo' : '') + '">' + (foto ? '<img alt="" src="' + esc(foto) + '">' : esc(initials)) + '</div>';
function photoFromFile(f) {
  return new Promise((res, rej) => {
    const im = new Image(), u = URL.createObjectURL(f);
    im.onload = () => {
      URL.revokeObjectURL(u);
      /* potret 3:4 (pas foto 3x4/4x6), dipotong di tengah; ukuran diturunkan bertahap sampai muat di satu sel Sheet */
      const cw = Math.min(im.width, im.height * 0.75), ch = cw / 0.75, sx = (im.width - cw) / 2, sy = Math.max(0, (im.height - ch) / 4);
      for (let h = 400, q = 0.86; h >= 200; h -= 40, q -= 0.03) {
        const w = Math.round(h * 0.75), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, sx, sy, cw, ch, 0, 0, w, h);
        const url = cv.toDataURL('image/jpeg', q); if (url.length <= 44000) return res(url);
      }
      rej(new Error('Foto terlalu rumit. Coba foto lain.'));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Berkas bukan gambar yang valid.')); };
    im.src = u;
  });
}
function refreshAvatars() {
  const u = S.boot.user;
  document.querySelectorAll('.me .avatar').forEach(n => { n.outerHTML = avatarHtml('sm', u.initials, u.foto); });
  if (S.view === 'profil') go('profil');
}
function openPhotoDialog(t) {
  const u = t || S.boot.user; let foto = u.foto || '';
  const m = modal({ title: 'Foto Profil',
    body: '<div style="display:grid;place-items:center;margin:6px 0 14px"><div id="ph-prev"></div></div><div class="row" style="gap:8px;justify-content:center"><button class="btn" id="ph-pick">' + ic('image', 'sm') + 'Dari Galeri</button><button class="btn" id="ph-cam">' + ic('camera', 'sm') + 'Ambil Foto</button><button class="btn danger" id="ph-del">Hapus Foto</button></div>',
    actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async () => {
      try { const r = await api('profile.foto', t ? { data: foto, id: t.id } : { data: foto }); if (t) { t.done && t.done(); } else { S.boot.user.foto = r.foto; refreshAvatars(); } toast(r.foto ? 'Foto profil tersimpan.' : 'Foto profil dihapus.', 'ok'); return true; }
      catch (e) { toast(e.message, 'err'); return false; } } }] });
  const draw = () => { ($('#ph-prev', m.el)||NUL).innerHTML = '<div style="width:150px;aspect-ratio:3/4;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:var(--teal-bg,#e8f1ef);font-size:40px;font-weight:700">' + (foto ? '<img alt="" src="' + esc(foto) + '" style="width:100%;height:100%;object-fit:cover">' : esc(u.initials)) + '</div>'; };
  draw();
  const take = cap => async () => { const f = await pickFile('image/*', cap); if (!f) return; try { foto = await photoFromFile(f); draw(); } catch (e) { toast(e.message, 'err'); } };
  $('#ph-pick', m.el).onclick = take(null);
  const stopCam = () => { if (camStream) { camStream.getTracks().forEach(x => x.stop()); camStream = null; } };
  let camStream = null;
  const ob = new MutationObserver(() => { if (!document.body.contains(m.el)) { stopCam(); ob.disconnect(); } }); ob.observe(document.body, { childList: true, subtree: true });
  /* Ambil foto langsung dari kamera browser; bila kamera tidak tersedia, jatuh ke kamera bawaan/berkas. */
  $('#ph-cam', m.el).onclick = async () => {
    const prev = $('#ph-prev', m.el);
    prev.innerHTML = '<div class="cam" style="width:240px;aspect-ratio:1;border-radius:50%"><video id="ph-vid" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1)"></video></div><div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn primary sm" id="ph-snap">' + ic('camera', 'sm') + 'Jepret</button><button class="btn sm" id="ph-x">Batal</button></div>';
    camStream = await startCam($('#ph-vid', m.el));
    if (!camStream) { draw(); toast((camWhy || 'Kamera tidak dapat dibuka.') + ' Memakai kamera bawaan/berkas.', 'err'); return take('user')(); }
    $('#ph-x', m.el).onclick = () => { stopCam(); draw(); };
    $('#ph-snap', m.el).onclick = () => {
      const v = $('#ph-vid', m.el), c = document.createElement('canvas'); c.width = v.videoWidth || 640; c.height = v.videoHeight || 480;
      const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob(async b => { stopCam(); try { foto = await photoFromFile(new File([b], 'foto.jpg', { type: 'image/jpeg' })); } catch (e) { toast(e.message, 'err'); } draw(); }, 'image/jpeg', 0.9);
    };
  };
  $('#ph-del', m.el).onclick = () => { foto = ''; draw(); };
}

/* ---------- logo ---------- */
const brandLogo = () => (S.boot && S.boot.cfg && S.boot.cfg.logo) || (window.__BRAND__ && window.__BRAND__.logo) || store('shr_logo') || '';
const brandMark = () => { const l = brandLogo(); return l ? '<img class="brand-img" alt="" src="' + esc(l) + '">' : '<img class="brand-img mk" alt="" src="' + NO_MARK + '">'; };
const brandCls = () => brandLogo() ? ' class="has-img"' : '';
const LOGO_MAXLEN = 45000;
function logoFromFile(f) {
  return new Promise((res, rej) => {
    const im = new Image(), u = URL.createObjectURL(f);
    im.onload = () => {
      URL.revokeObjectURL(u);
      const fit = (k, jpeg) => {
        const r = Math.min(256 / im.width, 256 / im.height, 1) * k, cv = document.createElement('canvas'); cv.width = Math.max(8, Math.round(im.width * r)); cv.height = Math.max(8, Math.round(im.height * r));
        const g = cv.getContext('2d'); if (jpeg) { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); } g.drawImage(im, 0, 0, cv.width, cv.height);
        return cv.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.85);
      };
      let url = '';
      for (let k = 1; k >= 0.3; k -= 0.15) { url = fit(k, false); if (url.length <= LOGO_MAXLEN) return res(url); }
      for (let k = 1; k >= 0.3; k -= 0.15) { url = fit(k, true); if (url.length <= LOGO_MAXLEN) return res(url); }
      rej(new Error('Gambar terlalu rumit. Gunakan logo yang lebih sederhana.'));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Berkas bukan gambar yang valid.')); };
    im.src = u;
  });
}
function applyBrand() {
  const l = brandLogo(); if (l) store('shr_logo', l, true); else store('shr_logo', null);
  document.querySelectorAll('.side .brand i, .brandmini i, .login .logo-sq').forEach(n => { n.innerHTML = brandMark(); n.classList.toggle('has-img', !!l); }); { const hw = document.querySelector('.login .lg-wm'); if (hw) hw.style.display = l ? 'none' : ''; }
  try { let k = document.querySelector('link[rel~=icon]'); if (l) { if (!k) { k = document.createElement('link'); k.rel = 'icon'; document.head.appendChild(k); } k.href = l; } } catch (e) { /* abaikan */ }
}
/* ---------- lihat wajah terdaftar (HR / Super Admin) ---------- */
function faceViewDlg(id, nama) {
  const box = (lb, src, kosong) => '<figure class="fv"><div>' + (src ? '<img alt="" src="' + esc(src) + '">' : '<span>' + kosong + '</span>') + '</div><figcaption>' + lb + '</figcaption></figure>';
  const m = modal({ title: 'Wajah ' + (nama || ''), body: '<div id="fv-b">' + loadingHtml(2) + '</div>', actions: [{ label: 'Tutup', cls: 'primary' }] });
  api('face.photo', { id }).then(d => { ($('#fv-b', m.el) || NUL).innerHTML = '<div class="fv-row">' + box('Saat pendaftaran', d.foto, d.terdaftar ? 'Belum ada foto. Reset lalu daftar ulang.' : 'Belum terdaftar') + box(d.selfie ? 'Selfie absen ' + fmtDate(d.selfie.tanggal) : 'Selfie absen terakhir', d.selfie ? 'data:' + d.selfie.mime + ';base64,' + d.selfie.data : '', 'Belum ada selfie') + '</div>'; })
    .catch(e => { ($('#fv-b', m.el) || NUL).innerHTML = '<div class="banner red">' + esc(e.message) + '</div>'; });
}

async function loadLoginBrand() {
  const B = window.__BRAND__; if (B && 'logo' in B) { loadArt('login'); const co = $('#lg-co'); if (co && B.nama) co.textContent = B.nama; if (B.logo) store('shr_logo', B.logo, true); else store('shr_logo', null); const sq = $('.login .logo-sq'); if (sq) { sq.innerHTML = brandMark(); sq.classList.toggle('has-img', !!B.logo); } const hw = $('.login .lg-wm'); if (hw) hw.style.display = B.logo ? 'none' : ''; return; }
  try { const b = await api('brand.pub'); window.__GCID__ = b.googleClientId || ''; window.__BRAND__ = window.__BRAND__ || {}; window.__BRAND__.loginV = b.loginV || ''; loadArt('login'); const co = $('#lg-co'); if (co && b.nama) co.textContent = b.nama; if (b.logo) store('shr_logo', b.logo, true); else store('shr_logo', null); const sq = $('.login .logo-sq'); if (sq) { sq.innerHTML = brandMark(); sq.classList.toggle('has-img', !!b.logo); } const hw = $('.login .lg-wm'); if (hw) hw.style.display = b.logo ? 'none' : ''; } catch (e) { /* abaikan */ }
}

/* ---------- unggah gambar login / header ---------- */
function artFromFile(f, jenis) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(u);
      const ratio = jenis === 'header' ? 1600 / 420 : im.width / im.height;
      let w = Math.min(1400, Math.max(600, im.width)), q = .84;
      for (let i = 0; i < 14; i++) {
        const h = Math.round(w / ratio), c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'), s = Math.max(w / im.width, h / im.height); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2, im.width * s, im.height * s);
        const out = c.toDataURL('image/jpeg', q); if (out.length <= 130000) return res(out);
        if (q > .6) q -= .08; else w = Math.round(w * .85);
      }
      rej(new Error('Gambar terlalu besar.'));
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Berkas bukan gambar yang valid.')); };
    im.src = u;
  });
}
/* Gambar langsung tampil di layar; unggah ke server menyusul. Gagal = kembali ke gambar sebelumnya. */
function setArt(jenis, v, cache) {
  store('shr_art_' + jenis, cache, true);
  if (jenis === 'login') { window.__BRAND__ = window.__BRAND__ || {}; window.__BRAND__.loginV = v; store('shr_loginv', v || null, true); }
  else { S.boot.cfg.banner_v = v; bootSave(); }
}
const ART_SEQ = {};
function saveArt(jenis, img, redraw, msg) {
  const lama = [artVer(jenis), store('shr_art_' + jenis) || null], n = ART_SEQ[jenis] = (ART_SEQ[jenis] || 0) + 1;
  const isi = v => img && img !== 'none' ? JSON.stringify({ v, img }) : null, tmp = img === '' || img === 'none' ? img : 'baru' + Date.now();
  setArt(jenis, tmp, isi(tmp)); redraw();
  kirim(() => api('art.save', { jenis, gambar: img }), { msg,
    ok: r => { if (ART_SEQ[jenis] === n) setArt(jenis, r.v, isi(r.v)); },
    gagal: () => { if (ART_SEQ[jenis] === n) { setArt(jenis, lama[0], lama[1]); redraw(); } } });
}
VIEWS.brand = {
  shell: 'd',
  async render(el) {
    const d = await apiRetry('brand.get'); let logo = d.logo || '';
    const draw = () => {
      el.innerHTML = dHead('Logo & Tampilan', 'Ganti logo perusahaan. Dipakai di halaman masuk, menu, dan kop PDF (SP dan slip gaji).', '<button class="btn primary sm" id="b-save">' + ic('check') + 'Simpan</button>') + '<div class="twocol"><div class="card"><h3 class="h-title">Logo Perusahaan</h3><div class="h-sub">PNG, JPG, atau WebP. Otomatis diperkecil (maks. 256 px).</div>' +
        '<div style="margin:14px 0;display:flex;gap:12px;flex-wrap:wrap"><div style="width:150px;height:110px;border:1px solid var(--line);border-radius:14px;background:#fff;display:grid;place-items:center">' + (logo ? '<img src="' + esc(logo) + '" alt="Logo" style="max-width:130px;max-height:90px">' : '<span class="muted" style="font-size:12px">Belum ada logo</span>') + '</div>' +
        '<div style="width:150px;height:110px;border-radius:14px;background:#1E1B4B;display:grid;place-items:center">' + (logo ? '<img src="' + esc(logo) + '" alt="" style="max-width:130px;max-height:90px">' : '') + '</div></div>' +
        '<div class="row" style="gap:8px"><button class="btn" id="b-up"' + (d.lock_logo ? ' disabled' : '') + '>' + ic('upload', 'sm') + 'Unggah Logo</button><button class="btn danger" id="b-del"' + (logo && !d.lock_logo ? '' : ' disabled') + '>Hapus Logo</button></div>' +
        '<div class="muted" style="font-size:12px;margin-top:10px">' + (d.lock_logo ? 'Logo dikelola oleh penyedia lisensi dan tidak dapat diubah di sini. ' : '') + (d.lock_nama ? 'Nama perusahaan juga dikelola penyedia lisensi.' : 'Nama perusahaan diubah di menu Pengaturan.') + '</div></div>' +
        '<div class="card"><h3 class="h-title">Favicon &amp; Pratinjau Tautan</h3><div class="h-sub">Opsional. Gambar yang tampil di tab browser dan saat tautan dibagikan.</div>' +
        fldHtml('b-fav', 'URL gambar (https)', inp('b-fav', d.favicon_url || '', 'url', 'placeholder="https://contoh.co.id/logo.png"'), 'Harus berupa alamat gambar publik. Berlaku saat aplikasi dibuka berikutnya. Logo di atas tidak dipublikasikan otomatis, karena berkas Drive aplikasi sengaja tidak dibagikan ke publik.') + '</div></div>';
    };
    draw();
    on(el, 'click', '#b-up', async () => { const f = await pickFile('image/png,image/jpeg,image/webp'); if (!f) return; try { logo = await logoFromFile(f); draw(); } catch (e) { toast(e.message, 'err'); } });
    on(el, 'click', '#b-del', () => { logo = ''; draw(); });
    on(el, 'click', '#b-save', b => {
      const lama = S.boot.cfg.logo, p = { logo, favicon_url: val('b-fav', el) };
      S.boot.cfg.logo = logo; applyBrand();
      kirim(() => api('brand.save', p), { btn: b, msg: 'Logo & tampilan disimpan.', ok: r => { S.boot.cfg.logo = r.logo; applyBrand(); }, gagal: () => { S.boot.cfg.logo = lama; applyBrand(); } });
    });
  }
};

/* ---------- Layanan Vendor (khusus akun vendor) ---------- */
VIEWS.vendor = {
  shell: 'd',
  async render(el) {
    const d = await apiRetry('vendor.get'), L = d.lisensi, Sx = d.sistem;
    const kv = (k, v) => '<div class="kv"><span>' + k + '</span><span>' + esc(v) + '</span></div>';
    el.innerHTML = dHead('Layanan Vendor', 'Hanya terlihat oleh akun vendor. Tidak tercatat sebagai karyawan dan tidak muncul di Log Audit klien.', '<span class="chip ' + (L.mode === 'aktif' ? 'mint' : 'amber') + '">' + esc(L.label || '-') + '</span>') +
      '<div class="twocol"><div class="card"><h3 class="h-title">Lisensi &amp; Server</h3><div class="tile" style="margin:12px 0">' +
      kv('Paket', L.paket || (L.mode === 'percobaan' ? 'Masa percobaan' : '-')) + kv('Fitur', L.fitur ? L.fitur.join(', ') : 'Semua fitur') + kv('Berlaku s/d', L.sampai || '-') + kv('Validasi terakhir', L.validasi ? fmtStamp(L.validasi) : '-') + kv('Masa percobaan mulai', L.percobaanMulai || '-') + '</div>' +
      (L.err ? '<div class="banner" style="margin-bottom:10px">' + ic('shield') + '<span>' + esc(L.err) + '</span></div>' : '') + (L.catatan ? '<div class="muted" style="font-size:12px;margin-bottom:10px">' + esc(L.catatan) + '</div>' : '') +
      '<div class="field"><label class="f">Alamat server lisensi (URL /exec)</label><input class="in mono" id="v-url" value="' + esc(L.url) + '" placeholder="https://script.google.com/macros/s/.../exec"></div><button class="btn sm" id="v-url-s">Simpan alamat</button>' +
      '<div class="field" style="margin-top:14px"><label class="f">Kunci lisensi</label><input class="in mono" id="v-key" value="' + esc(L.kunci) + '" placeholder="SHR-XXXX-XXXX-XXXX"></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" id="v-key-s">Aktifkan kunci</button><button class="btn sm" id="v-sync">' + ic('refresh') + 'Sinkron sekarang</button><button class="btn danger sm" id="v-reset">Lepas kunci</button></div></div>' +
      '<div><div class="card" style="margin-bottom:16px"><h3 class="h-title">Mode &amp; Masa Percobaan</h3>' +
      '<div class="field" style="margin-top:12px;max-width:240px"><label class="f">Set sisa masa percobaan (hari)</label><input class="in" id="v-trial" inputmode="numeric" value="14"></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" id="v-trial-s">Terapkan</button><button class="btn sm" id="v-int">' + (L.internal ? 'Matikan mode internal' : 'Nyalakan mode internal (tanpa cek lisensi)') + '</button></div></div>' +
      '<div class="card" style="margin-bottom:16px"><h3 class="h-title">Sistem</h3><div class="tile" style="margin-top:12px">' + kv('Versi aplikasi', Sx.versi) + kv('Jumlah karyawan', Sx.karyawan) + kv('Skema data', Sx.skema || '-') + kv('NIK vendor', d.nik) + '</div></div>' +
      '<div class="card"><h3 class="h-title">Ganti Password Vendor</h3><div class="field" style="margin-top:12px"><label class="f">Password lama</label><input class="in" type="password" id="v-pl" autocomplete="current-password"></div><div class="field"><label class="f">Password baru (min. 10 karakter)</label><input class="in" type="password" id="v-pb" autocomplete="new-password"></div><button class="btn sm" id="v-pw">Ganti password</button></div></div></div>';
    const re = () => go('vendor', null, { soft: true });
    on(el, 'click', '#v-url-s', b => busy(b, async () => { await api('vendor.url', { url: $('#v-url', el).value.trim() }); toast('Alamat server disimpan.', 'ok'); re(); }));
    on(el, 'click', '#v-key-s', b => busy(b, async () => { const k = $('#v-key', el).value.trim(); if (!k) { toast('Isi kunci lisensi.', 'err'); return; } const r = await api('vendor.key', { key: k }); toast(r.pesan || 'Selesai.', r.ok ? 'ok' : 'err'); re(); }));
    on(el, 'click', '#v-sync', b => busy(b, async () => { const r = await api('vendor.sync'); toast(r.pesan || 'Selesai.', r.ok ? 'ok' : 'err'); re(); }));
    on(el, 'click', '#v-reset', b => busy(b, async () => { if (!(await confirmDlg('Lepas kunci lisensi?', 'Aplikasi kembali ke masa percobaan.'))) return; await api('vendor.reset'); toast('Kunci dilepas.', 'ok'); re(); }));
    on(el, 'click', '#v-trial-s', b => busy(b, async () => { const r = await api('vendor.trial', { hari: $('#v-trial', el).value }); toast('Sisa masa percobaan ' + r.sisa + ' hari.', 'ok'); re(); }));
    on(el, 'click', '#v-int', b => busy(b, async () => { await api('vendor.internal', { on: !L.internal }); toast('Mode diubah.', 'ok'); re(); }));
    on(el, 'click', '#v-pw', b => busy(b, async () => { const r = await api('changePassword', { lama: $('#v-pl', el).value, baru: $('#v-pb', el).value }); if (r && r.token) { S.token = r.token; saveToken(r.token); } toast('Password vendor diganti.', 'ok'); $('#v-pl', el).value = ''; $('#v-pb', el).value = ''; }));
  }
};

/* ---------- bunyi notifikasi ---------- */
const NTONES = { chime: ['Chime', [[784, 0, .5], [988, .13, .5], [1175, .26, .7]]], ding: ['Ding', [[1318, 0, .8]]], lonceng: ['Lonceng', [[660, 0, 1.4], [1820, 0, .9], [3560, 0, .5]]], dering: ['Dering', [[880, 0, .16], [880, .22, .16], [880, .44, .3]]] };
const nPrefs = () => { let p = {}; try { p = JSON.parse(store('shr_notif') || '{}'); } catch (e) { p = {}; } return Object.assign({ on: true, tone: 'chime', vol: 0.7, vib: true, desk: true, badge: true }, p); };
const nSave = p => store('shr_notif', JSON.stringify(p), true);
const Snd = {
  ctx: null,
  unlock() { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* abaikan */ } },
  play(tone, vol) {
    this.unlock(); const c = this.ctx; if (!c || c.state !== 'running') return false;
    const t0 = c.currentTime + 0.02, spec = (NTONES[tone] || NTONES.chime)[1];
    spec.forEach(n => { const o = c.createOscillator(), g = c.createGain(); o.type = tone === 'dering' ? 'square' : 'sine'; o.frequency.value = n[0]; const v = Math.max(0.02, vol * (tone === 'dering' ? 0.25 : 0.45) / (tone === 'lonceng' && n[0] > 1000 ? 2.5 : 1));
      g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(v, t0 + n[1] + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]); o.connect(g); g.connect(c.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.05); });
    return true;
  }
};
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => Snd.unlock(), { once: true, passive: true }));
const notifPerm = () => (window.Notification && Notification.permission) || 'unsupported';
/* Pemberitahuan sistem. Aplikasi terpasang di HP hanya menerima lewat service worker. */
async function sysNotify(title, body, target) {
  if (notifPerm() !== 'granted') return false;
  const opt = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'nextone-' + title, renotify: true, vibrate: nPrefs().vib ? [120, 60, 120] : [], data: { target: target || '' } };
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg && reg.showNotification) { await reg.showNotification(title, opt); return true; }
    const n = new Notification(title, opt);
    n.onclick = () => { try { window.focus(); } catch (e) { /* abaikan */ } if (target) go(target); n.close(); };
    return true;
  } catch (e) { return false; }
}
function notify(title, body, target) {
  const p = nPrefs();
  toast(title + ': ' + body, 'ok');
  if (!p.on) return;
  Snd.play(p.tone, p.vol);
  if (p.vib) { try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) { /* abaikan */ } }
  if (p.desk) sysNotify(title, body, target);
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.nav && S.boot) go(e.data.nav); });
/* Angka pada ikon aplikasi terpasang: hanya pemberitahuan yang belum dilihat/dibuang. */
const badgeKey = () => 'shr_bs_' + (S.boot && S.boot.user.id);
const badgeBaca = () => { let s = {}; try { s = JSON.parse(store(badgeKey()) || '{}') || {}; } catch (e) { s = {}; } return { p: +s.p || 0, u: +s.u || 0 }; };
const badgeTulis = s => store(badgeKey(), JSON.stringify(s), true);
function setBadge(r) {
  if (!S.boot || !r) return;
  const s = badgeBaca(), p = S.boot.user.canApprove ? r.pending || 0 : 0, u = r.unread || 0;
  s.p = Math.min(s.p, p); s.u = Math.min(s.u, u); badgeTulis(s);
  const n = nPrefs().badge === false ? 0 : (p - s.p) + (u - s.u);
  try { if (n > 0) navigator.setAppBadge && navigator.setAppBadge(n); else navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) { /* abaikan */ }
}
/* Halaman terkait dibuka = pemberitahuannya sudah dilihat. */
function badgeLihat(view) {
  if (!S.boot || !S.np) return;
  const s = badgeBaca();
  if (view === 'approvals' || view === 'req') s.p = S.np.pending || 0; else if (view === 'ann') s.u = S.np.unread || 0; else return;
  badgeTulis(s); setBadge(S.np);
}
function badgeBuangMemo() { if (!S.boot || !S.np) return; const s = badgeBaca(); s.u = Math.min(S.np.unread || 0, s.u + 1); badgeTulis(s); setBadge(S.np); }
async function badgeHapus() {
  if (S.boot && S.np) badgeTulis({ p: S.np.pending || 0, u: S.np.unread || 0 });
  try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) { /* abaikan */ }
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg && reg.getNotifications) (await reg.getNotifications()).forEach(n => n.close()); } catch (e) { /* abaikan */ }
}
async function pollNow() {
  if (!S.boot) return;
  let r; try { r = await api('notif.poll'); } catch (e) { return; }
  if (!S.boot) return;
  const u = S.boot.user, key = 'shr_np_' + u.id;
  let prev = S.np;
  if (!prev || S.npUser !== u.id) { try { prev = JSON.parse(store(key) || 'null'); } catch (e) { prev = null; } }   /* yang masuk saat aplikasi tertutup */
  S.np = r; S.npUser = u.id; store(key, JSON.stringify(r), true); setBadge(r);
  if (!prev) return;
  if (r.unread !== prev.unread) memoRefresh();
  if (r.pending !== undefined && r.pending !== S.pending && u.canApprove) { S.pending = r.pending; const nav = $('#nav'); if (nav) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); } }
  if (r.pending > prev.pending) notify('Pengajuan baru', (r.pending - prev.pending) + ' pengajuan menunggu persetujuan', u.isAdmin && !S.emp ? 'req' : 'approvals');
  if (r.unread > prev.unread) notify('Pengumuman baru', (r.unread - prev.unread) + ' pengumuman belum dibaca', 'ann');
  if (r.keputusan && r.keputusan > (prev.keputusan || '')) notify('Pengajuan Anda ' + String(r.status).toLowerCase(), 'Ketuk untuk melihat detailnya', u.canApprove ? 'home' : 'cuti');
  if (r.slip && r.slip > (prev.slip || '')) notify('Slip gaji terbit', 'Slip gaji baru sudah tersedia', 'slip');
  if (r.gajiAjuan && r.gajiAjuan > (prev.gajiAjuan || '')) notify('Payroll menunggu persetujuan', 'Periksa lalu jalankan payroll', 'pay');
  else if (r.gajiHitung && r.gajiHitung > (prev.gajiHitung || '') && S.view !== 'pay') notify('Payroll selesai dihitung', 'Hasil siap diperiksa', 'pay');
}
/* Ajakan sekali saja untuk menyalakan notifikasi. */
function askNotif() {
  if (window.top !== window.self || notifPerm() !== 'default' || store('shr_notif_tanya') || $('#notif-ask')) return;
  const d = document.createElement('div'); d.id = 'notif-ask'; d.className = 'notif-ask';
  d.innerHTML = ic('bell') + '<span>Aktifkan notifikasi aplikasi</span><button type="button" class="btn sm primary" data-y>Aktifkan</button><button type="button" class="btn sm ico" data-n aria-label="Nanti">' + ic('x', 'sm') + '</button>';
  document.body.appendChild(d);
  const tutup = () => { store('shr_notif_tanya', '1', true); d.remove(); };
  $('[data-n]', d).onclick = tutup;
  $('[data-y]', d).onclick = async () => {
    Snd.unlock(); let r = 'denied'; try { r = await Notification.requestPermission(); } catch (e) { /* abaikan */ }
    tutup();
    if (r === 'granted') { nSave(Object.assign(nPrefs(), { on: true, desk: true })); const p = nPrefs(); Snd.play(p.tone, p.vol); sysNotify('Notifikasi aktif', 'Pemberitahuan baru akan muncul di sini.', ''); }
    else toast('Izin notifikasi tidak diberikan.', 'err');
  };
}
function startPoll() {
  setTimeout(askNotif, 2500);
  if (S.pollT) return;
  S.pollT = setInterval(pollNow, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pollNow(); });
  setTimeout(pollNow, 1500);
}

/* ---------- pasang aplikasi ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast('Aplikasi terpasang.', 'ok'); });
function installHtml() {
  const ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/i.test(ua), android = /Android/i.test(ua);
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  if (standalone) return '<div class="banner mint">' + ic('checkc') + '<span>Aplikasi sudah dibuka sebagai aplikasi terpasang.</span></div>';
  const steps = ios ? ['Buka tautan ini di Safari.', 'Ketuk tombol Bagikan (kotak dengan panah ke atas).', 'Pilih “Tambah ke Layar Utama”, lalu Tambah.']
    : android ? ['Buka tautan ini di Chrome.', 'Ketuk menu ⋮ di pojok kanan atas.', 'Pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.']
    : ['Buka tautan ini di Chrome atau Edge.', 'Klik ikon pasang di kanan bilah alamat, atau menu ⋮ lalu “Instal …” / “Simpan dan bagikan > Buat pintasan”.', 'Centang “Buka sebagai jendela” bila ada.'];
  return (deferredInstall ? '<button class="btn primary" id="n-inst">' + ic('download', 'sm') + 'Pasang Aplikasi</button>' : '') +
    '<ol style="margin:8px 0 0 18px;padding:0;font-size:13px;line-height:1.7">' + steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
    '';
}
function openNotifSettings() {
  const p = nPrefs(), perm = (window.Notification && Notification.permission) || 'unsupported';
  const m = modal({ title: 'Notifikasi & Aplikasi', wide: true,
    body: '<div class="h-title" style="font-size:14px;margin-bottom:6px">Suara notifikasi</div>' +
      '<label class="check"><input type="checkbox" id="n-on"' + (p.on ? ' checked' : '') + '> Bunyikan suara saat ada pengajuan, pengumuman, keputusan, atau slip gaji baru</label>' +
      '<div class="grid2" style="margin-top:10px"><div class="field"><label class="f" for="n-tone">Nada</label><select class="in" id="n-tone">' + Object.keys(NTONES).map(k => '<option value="' + k + '"' + (p.tone === k ? ' selected' : '') + '>' + NTONES[k][0] + '</option>').join('') + '</select></div>' +
      '<div class="field"><label class="f" for="n-vol">Volume</label><input id="n-vol" type="range" min="0.1" max="1" step="0.1" value="' + p.vol + '" style="width:100%"></div></div>' +
      '<label class="check" style="margin:4px 0 10px"><input type="checkbox" id="n-vib"' + (p.vib ? ' checked' : '') + '> Getar (HP)</label><button class="btn sm" id="n-test">Uji Suara</button>' +
      '<div class="h-title" style="font-size:14px;margin:18px 0 6px">Pemberitahuan browser</div>' +
      '<label class="check"><input type="checkbox" id="n-desk"' + (p.desk && perm === 'granted' ? ' checked' : '') + (perm === 'unsupported' || perm === 'denied' ? ' disabled' : '') + '> Tampilkan notifikasi di HP / komputer</label>' +
      '<div class="muted" style="font-size:11.5px;margin-top:4px" id="n-permtxt">' + (perm === 'denied' ? 'Diblokir di pengaturan browser. Izinkan lewat ikon gembok di bilah alamat.' : perm === 'unsupported' ? 'Browser ini tidak mendukung pemberitahuan.' : 'Notifikasi masuk selama aplikasi masih berjalan (boleh di latar belakang).') + '</div>' +
      '<div class="h-title" style="font-size:14px;margin:18px 0 6px">Angka di ikon aplikasi</div>' +
      '<label class="check"><input type="checkbox" id="n-badge"' + (p.badge ? ' checked' : '') + '> Tampilkan angka pemberitahuan</label><button type="button" class="btn sm" id="n-clear" style="margin-top:8px">' + ic('x', 'sm') + 'Hapus semua notifikasi</button>' +
      '<div class="h-title" style="font-size:14px;margin:18px 0 6px">Pasang aplikasi</div>' + installHtml(),
    actions: [{ label: 'Tutup', onClick: () => true }] });
  const save = () => { const q = { on: $('#n-on', m.el).checked, tone: $('#n-tone', m.el).value, vol: +$('#n-vol', m.el).value, vib: $('#n-vib', m.el).checked, desk: $('#n-desk', m.el).checked, badge: $('#n-badge', m.el).checked }; nSave(q); setBadge(S.np); return q; };
  $('#n-clear', m.el).onclick = () => badgeHapus().then(() => toast('Notifikasi dihapus.', 'ok'));
  m.el.addEventListener('change', async e => {
    if (e.target.id === 'n-desk' && e.target.checked && window.Notification && Notification.permission !== 'granted') {
      let r = 'denied'; try { r = await Notification.requestPermission(); } catch (er) { /* abaikan */ }
      if (r !== 'granted') { e.target.checked = false; toast('Izin pemberitahuan tidak diberikan.', 'err'); }
    }
    save();
    if (e.target.id === 'n-desk' && e.target.checked) sysNotify('Notifikasi aktif', 'Pemberitahuan baru akan muncul di sini.', '');
  });
  $('#n-test', m.el).onclick = () => { const q = save(); Snd.unlock(); if (!Snd.play(q.tone, q.vol)) toast('Browser memblokir suara. Ketuk sekali lagi.', 'err'); };
  const inst = $('#n-inst', m.el); if (inst) inst.onclick = async () => { try { deferredInstall.prompt(); await deferredInstall.userChoice; } catch (e) { /* abaikan */ } deferredInstall = null; };
}
/* ---------- Pengumuman: detail + lampiran memorandum (lihat & unduh) ---------- */
let _pdfjs = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (_pdfjs) return _pdfjs;
  const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  _pdfjs = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = base + 'pdf.min.js';
    s.onload = async () => {
      try { const t = await (await fetch(base + 'pdf.worker.min.js')).text(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); res(window.pdfjsLib); }
      catch (e) { _pdfjs = null; rej(e); }
    };
    s.onerror = () => { _pdfjs = null; rej(new Error('Penampil PDF tidak dapat dimuat.')); }; document.head.appendChild(s);
  });
  return _pdfjs;
}
async function renderPdfInto(box, b64) {
  const lib = await loadPdfJs(), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const doc = await lib.getDocument({ data: u }).promise, n = Math.min(doc.numPages, 20); box.innerHTML = '';
  const w = Math.max(280, box.clientWidth - 2), dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (let i = 1; i <= n; i++) {
    const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), sc = w / v0.width, v = pg.getViewport({ scale: sc * dpr });
    const cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; cv.style.cssText = 'width:100%;height:auto;display:block;margin-bottom:8px;border-radius:6px;background:#fff';
    box.appendChild(cv); await pg.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
  }
  if (doc.numPages > n) box.insertAdjacentHTML('beforeend', '<div class="muted" style="text-align:center;font-size:12px">Menampilkan ' + n + ' dari ' + doc.numPages + ' halaman. Unduh untuk membaca seluruhnya.</div>');
}
function annDetail(it, sub) {
  const L = it.lampiran, isPdf = L && /pdf/i.test(L.mime || ''), isImg = L && /^image\//.test(L.mime || '');
  const m = modal({ title: it.judul, sub: sub || fmtDate(it.tgl), wide: true,
    body: '<div style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.55">' + esc(it.isi) + '</div>' +
      (L ? '<div style="margin-top:16px;border-top:1px solid var(--line2);padding-top:12px"><div class="row between" style="gap:10px;flex-wrap:wrap"><div class="row" style="gap:8px;min-width:0">' + ic('file') + '<b style="overflow-wrap:anywhere">' + esc(L.nama) + '</b></div>' +
        '<span class="row" style="gap:8px"><button class="btn sm" id="ad-view">' + ic('eye', 'sm') + 'Lihat Memo</button><button class="btn sm primary" id="ad-dl">' + ic('download', 'sm') + 'Unduh</button></span></div><div id="ad-box" style="margin-top:12px;max-height:60vh;overflow:auto;display:none;background:var(--sand);border-radius:10px;padding:8px"></div></div>' : ''),
    actions: [{ label: 'Tutup', onClick: () => true }] });
  if (!L) return m;
  let f = null; const get = async () => f || (f = await api('ann.file', { id: it.id }));
  const view = async b => {
    const box = $('#ad-box', m.el) || document.createElement('div'); box.style.display = ''; box.innerHTML = '<div class="empty">Memuat memo…</div>';
    try {
      const d = await get();
      if (isImg) box.innerHTML = '<img alt="Memorandum" style="width:100%;height:auto;border-radius:6px;display:block" src="data:' + esc(d.mime) + ';base64,' + d.data + '">';
      else if (isPdf) await renderPdfInto(box, d.data);
      else box.innerHTML = '<div class="empty">Format tidak dapat ditampilkan. Gunakan tombol Unduh.</div>';
    } catch (e) { box.innerHTML = '<div class="empty">' + esc(e.message || 'Memo tidak dapat ditampilkan') + '. Gunakan tombol Unduh.</div>'; }
  };
  $('#ad-view', m.el).onclick = e => busy(e.currentTarget, () => view());
  $('#ad-dl', m.el).onclick = e => busy(e.currentTarget, async () => { try { const d = await get(); download(d.name || L.nama, d.mime, d.data); } catch (er) { toast(er.message, 'err'); } });
  if (isImg || isPdf) $('#ad-view', m.el).click();
  return m;
}

/* ---------- Pengenalan wajah: sidik wajah dihitung di browser (face-api), dicocokkan di server ---------- */
const FACE_CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/', FACE_LIB = FACE_CDN + 'dist/face-api.js', FACE_MODELS = FACE_CDN + 'model/';
const Face = {
  _p: null,
  on() { const f = S.boot && S.boot.face; return !!(f && f.tersedia && f.aktif); },
  enrolled() { return !!(S.boot && S.boot.face && S.boot.face.terdaftar); },
  /** Memuat pustaka + model sekali (±7 MB, di-cache browser). Dipanggil lebih awal saat layar absen terbuka. */
  load() {
    if (this._p) return this._p;
    this._p = (async () => {
      if (!window.faceapi) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = FACE_LIB; s.onload = res; s.onerror = () => rej(new Error('Modul pengenal wajah tidak dapat dimuat. Periksa koneksi internet.')); document.head.appendChild(s); });
      const n = window.faceapi.nets;
      if (!window.faceapi.__ready) { await Promise.all([n.tinyFaceDetector.loadFromUri(FACE_MODELS), n.faceLandmark68TinyNet.loadFromUri(FACE_MODELS), n.faceRecognitionNet.loadFromUri(FACE_MODELS)]); }
      return window.faceapi;
    })().catch(e => { this._p = null; throw e; });
    return this._p;
  },
  /** Sidik wajah (128 angka) dari <video>/<img>/<canvas>; null bila wajah tidak terdeteksi. */
  async describe(src) {
    const f = await this.load();
    const d = await f.detectSingleFace(src, new f.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 })).withFaceLandmarks(true).withFaceDescriptor();
    return d ? Array.from(d.descriptor) : null;
  }
};
function faceStatusRefresh() { return api('face.status').then(f => { if (S.boot) S.boot.face = f; return f; }); }
function openFaceEnroll(done) {
  const need = (S.boot.face && S.boot.face.min) || 3, got = []; let stream = null, fin = false, foto = '';
  const stop = () => { if (stream) { stream.getTracks().forEach(x => x.stop()); stream = null; } };
  const m = modal({ title: 'Daftarkan Wajah',
    body: '<div class="cam" id="fe-cam" style="max-width:320px;margin:0 auto"><video id="fe-vid" autoplay playsinline muted></video><div class="face"></div></div><div id="fe-dots" class="row" style="justify-content:center;gap:8px;margin:12px 0 4px"></div><div id="fe-msg" class="muted" style="text-align:center;font-size:12.5px;min-height:18px">Menyiapkan kamera…</div>',
    actions: [{ label: 'Batal', onClick: () => { stop(); return true; } }, { label: 'Ambil Sampel', cls: 'primary', onClick: async () => {
      if (fin) return false;
      const b = $('.sheet .btn.primary', m.el) || null, msg = $('#fe-msg', m.el);
      if (!stream) { msg.textContent = 'Kamera belum aktif.'; return false; }
      msg.textContent = 'Memeriksa wajah…';
      try {
        const d = await Face.describe($('#fe-vid', m.el));
        if (!d) { msg.textContent = 'Wajah tidak terdeteksi. Hadap kamera dan tambah cahaya, lalu ulangi.'; return false; }
        got.push(d); dots();
        if (!foto) { const v = $('#fe-vid', m.el), c = document.createElement('canvas'), w = v.videoWidth || 320, h = v.videoHeight || 320, sw = Math.min(w, h * .8), sh = sw / .8; c.width = 240; c.height = 300; c.getContext('2d').drawImage(v, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 240, 300); foto = c.toDataURL('image/jpeg', .72); }
        if (got.length < need) { msg.textContent = 'Sampel ' + got.length + ' dari ' + need + ' tersimpan. Ubah sedikit posisi kepala lalu ambil lagi.'; return false; }
        fin = true; msg.textContent = 'Menyimpan…';
        await api('face.enroll', { descs: got, foto }); await faceStatusRefresh(); stop();
        toast('Wajah berhasil didaftarkan.', 'ok'); if (done) done(); return true;
      } catch (e) { got.length = 0; fin = false; dots(); msg.textContent = e.message; toast(e.message, 'err'); return false; }
    } }] });
  const dots = () => { ($('#fe-dots', m.el)||NUL).innerHTML = Array.from({ length: need }, (_, i) => '<span style="width:12px;height:12px;border-radius:50%;background:' + (i < got.length ? 'var(--teal)' : 'var(--sand)') + '"></span>').join(''); };
  dots();
  const ob = new MutationObserver(() => { if (!document.body.contains(m.el)) { stop(); ob.disconnect(); } }); ob.observe(document.body, { childList: true, subtree: true });
  Face.load().catch(e => { $('#fe-msg', m.el).textContent = e.message; });
  startCam($('#fe-vid', m.el)).then(st => { stream = st; $('#fe-msg', m.el).textContent = st ? 'Posisikan wajah di tengah lalu tekan Ambil Sampel.' : (camWhy || 'Kamera tidak dapat dibuka.'); });
}

/* ---------- tombol ikon & peringatan absensi ---------- */
const icoBtn = (icn, attrs, title, cls) => ibtn(attrs, icn, title, cls);
/* Kartu peringatan ringkas: satu baris ringkasan, bisa dibuka/ditutup (panah) dan dihilangkan (X) untuk hari ini. */
const _alKey = k => 'shr_alc_' + ((S.boot && S.boot.user && S.boot.user.id) || '') + '_' + k;
const _alGet = k => { try { return JSON.parse(store(_alKey(k)) || '{}') || {}; } catch (e) { return {}; } };
const _alSet = (k, o) => store(_alKey(k), JSON.stringify(o), true);
function alCard(title, body, act, key, summary, count) {
  (S._tind = S._tind || []).push({ key: key || title, title, body, act: act || '', summary: summary || '', count: count || '', icon: 'alert' });
  return '';
}
const alRow = (l, r, attr) => '<div class="al-row"' + (attr || '') + '><span>' + l + '</span>' + (r ? '<span class="muted">' + r + '</span>' : '') + '</div>';
/** Susun daftar tindakan (isi S._tind) dari peringatan absensi. */
function absAlertHtml(a, forHome) {
  S._tind = [];
  if (!a || (!a.me && !a.team && !a.hr)) return '';
  let h = '';
  if (a.hr) {
    const x = a.hr, rows = [];
    if (x.hariIni) rows.push(alRow('Belum absen hari ini (jam masuk ' + esc(a.jamMasuk) + ' sudah lewat)', x.hariIni + ' karyawan') + '<div class="al-sub" style="margin:-2px 0 8px 2px">' + x.namaHariIni.map(esc).join(', ') + (x.hariIni > x.namaHariIni.length ? ' dan ' + (x.hariIni - x.namaHariIni.length) + ' lainnya' : '') + '</div>');
    x.lalu.forEach(d => rows.push(alRow(esc(fmtDate(d.tanggal)) + ': belum diputuskan', d.jumlah + ' karyawan', ' data-absgo="' + esc(d.tanggal) + '" title="Buka Monitoring Absensi"')));
    if (x.ba && x.ba.jumlah) rows.push(alRow('Berita acara menunggu keputusan HRD', x.ba.jumlah + ' berita acara', ' data-absgo="' + esc(x.ba.tanggal) + '" title="Buka Monitoring Absensi"'));
    if (rows.length) { const tot = (x.hariIni || 0) + x.lalu.reduce((n, d) => n + d.jumlah, 0); h += alCard('Belum absen / tidak masuk', rows.join(''), '<button type="button" class="btn sm" data-absgo="' + esc(a.tanggal) + '">Buka Monitoring Absensi</button>', 'hr', (x.hariIni ? x.hariIni + ' belum absen hari ini' : '') + (x.hariIni && x.lalu.length ? ' · ' : '') + (x.lalu.length ? x.lalu.reduce((n, d) => n + d.jumlah, 0) + ' perlu diputuskan HR' : ''), tot); }
    if (x.watch && x.watch.length) h += alCard('Karyawan yang perlu dipanggil', '<div class="al-sub" style="margin:-2px 0 8px 2px">Tidak masuk tanpa keterangan berturut-turut, atau berulang kali tidak masuk dalam 30 hari terakhir.</div>' + x.watch.map((w, i) => '<div class="al-row"><span><b>' + esc(w.nama) + '</b> <span class="muted">' + esc(w.nik) + '</span><span class="al-sub" style="display:block">' + (w.jenis === 'berturut' ? 'Tidak masuk ' + w.hari + ' hari kerja berturut-turut (' + esc(fmtDate(w.dari)) + ' s/d ' + esc(fmtDate(w.sampai)) + ')' + (w.masih ? ', sampai sekarang belum masuk' : '') : 'Tidak masuk ' + w.hari + ' hari dalam 30 hari terakhir, berselang-seling (' + w.episode + ' kali)') + '</span></span><span style="white-space:nowrap">' + (w.dipanggil ? '<span class="chip">Dipanggil ke-' + w.dipanggil.ke + '</span> ' : '') + icoBtn('send', 'data-panggil="' + i + '"', 'Catat pemanggilan') + '</span></div>').join(''), '', 'watch', x.watch.map(w => esc(w.nama)).join(', '), x.watch.length);
  }
  if (a.team) {
    const t = a.team, rows = [];
    if (t.baPerluTtd) rows.push(alRow('Berita acara menunggu tanda tangan Anda', t.baPerluTtd + ' berita acara', ' data-go="ba" title="Buka Berita Acara"'));
    t.items.forEach(m => rows.push(alRow('<b>' + esc(m.nama) + '</b> <span class="muted">' + esc(m.jabatan || '') + '</span>', (m.hariIni ? 'Belum absen hari ini' : '') + (m.lalu ? (m.hariIni ? ' · ' : '') + m.lalu + ' hari lalu tanpa data' : ''))));
    h += alCard('Absensi tim Anda', (t.total ? '<div class="al-sub" style="margin:-2px 0 8px 2px">' + t.total + ' anggota tim belum memiliki data absen.</div>' : '') + rows.join('') + (t.total > t.items.length ? '<div class="al-sub">dan ' + (t.total - t.items.length) + ' lainnya</div>' : ''), '<button type="button" class="btn sm" data-go="team">Lihat Tim</button>', 'team', t.total + ' anggota tim belum punya data absen', t.total);
  }
  if (a.me) {
    const m = a.me, rows = [], lalu = m.lalu && m.lalu.length;
    if (m.hariIni) rows.push(alRow('Anda belum absen hari ini. Jam masuk ' + esc(a.jamMasuk) + ' sudah lewat.'));
    if (lalu) rows.push(alRow('Tidak ada data absen Anda pada: ' + m.lalu.map(d => esc(fmtDate(d))).join(', ') + (m.jumlahLalu > m.lalu.length ? ', dll.' : '')));
    h += alCard('Absensi Anda', rows.join('') + (lalu ? '<div class="al-sub">Bila Anda sebenarnya hadir, ajukan Koreksi Absen; atasan menyetujui lalu HR mengetahui.</div>' : ''), (forHome && m.hariIni ? '<button type="button" class="btn primary sm" data-absen>Absen Sekarang</button>' : '') + (lalu ? '<button type="button" class="btn sm" data-go="cuti" data-tab="koreksi">Ajukan Koreksi</button>' : '') + (lalu && (S.boot.modul || []).indexOf('berita_acara') >= 0 ? '<button type="button" class="btn sm" data-go="ba">Buat Berita Acara</button>' : ''), 'me', m.hariIni ? 'Anda belum absen hari ini' : 'Ada hari tanpa data absen', (m.hariIni ? 1 : 0) + (m.jumlahLalu || 0));
  }
  return h;
}

/* ---------- Tindakan: pemberitahuan ringkas di beranda, rincian di menu Tindakan ---------- */
const _seenKey = () => 'shr_seen_' + ((S.boot && S.boot.user && S.boot.user.id) || '');
const seenMap = () => { let m = {}; try { m = JSON.parse(store(_seenKey()) || '{}') || {}; } catch (e) { m = {}; } return Object.assign(m, prefGet().seen); };
/* Sudah dilihat = jumlah (dan hari, untuk hal "hari ini") disimpan; muncul lagi hanya bila ada yang baru. */
const tindN_ = x => Number(x.count) || (String(x.body).match(/class="al-row"/g) || []).length || 1;
const tindDay = x => /hari ini/i.test(x.summary + x.body) ? todayStr() : '';
const tindBaru = (x, m) => { const s = m[x.key]; return !s || tindN_(x) > s.n || (!!tindDay(x) && tindDay(x) !== s.d); };
function tindSeen(list) {
  const m = seenMap(), d = {};
  list.forEach(x => { const v = { n: tindN_(x), d: tindDay(x) }; if (!m[x.key] || m[x.key].n !== v.n || m[x.key].d !== v.d) d[x.key] = v; });
  if (Object.keys(d).length) prefSet({ seen: d });
}
function tindList(a, sm, forHome) {
  absAlertHtml(a, forHome);
  const out = (S._tind || []).slice();
  const nl = (S.boot && S.boot.nilai) || [];
  if (nl.length) out.push({ key: 'nilai', icon: 'target', title: 'Penilaian kinerja menunggu Anda', count: String(nl.length), summary: nl.map(x => x.nama).join(', '), act: '',
    body: nl.map(x => '<button type="button" class="nl-item" data-nl="' + esc(x.id) + '"><span><b>' + esc(x.nama) + '</b><small>Kontrak berakhir ' + esc(fmtDate(x.berakhir)) + '</small></span><span class="chip amber">Isi</span></button>').join('') });
  if (sm && sm.spAktif) out.push({ key: 'sp', icon: 'alert', title: 'Surat peringatan aktif', count: String(sm.spAktif), summary: sm.spAktif + ' surat masih berlaku', body: '<div class="al-row"><span>Anda punya ' + esc(sm.spAktif) + ' surat peringatan aktif.</span></div>', act: '<button type="button" class="btn sm" data-go="profil">Lihat di Profil</button>' });
  return out;
}
/* Perbarui angka di menu Tindakan. */
function tindBadge(n) {
  if (S.tindN === n) return;
  S.tindN = n;
  const nav = $('#nav'); if (nav && S.boot) { nav.innerHTML = navItems().map(navBtn).join(''); updateNav(); }
}
/* Baris pemberitahuan di beranda: hanya yang belum dibuka. */
function tindNotif(list) {
  const m = seenMap(), baru = list.filter(x => tindBaru(x, m) && !prefHilang('tind:' + x.key));
  S._tindBaru = baru;
  return '<div class="tn-wrap">' + baru.map(x => '<div class="memo-top tn" data-tn="' + esc(x.key) + '"><span class="mt-ic">' + ic(x.icon, 'sm') + '</span><button type="button" class="mt-body" data-tn-open><b>' + esc(x.title) + '</b><span>' + esc(x.summary || 'Ketuk untuk melihat') + '</span></button>' + (x.count ? '<span class="chip amber">' + esc(x.count) + '</span>' : '') + '<button type="button" class="mt-x" data-tn-x aria-label="Tutup" title="Tutup">&times;</button></div>').join('') + '</div>';
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-tn-open],[data-tn-x]'); if (!t) return;
  const card = t.closest('[data-tn]'), x = (S._tindBaru || []).find(y => y.key === card.dataset.tn); if (!x) return;
  const buang = () => { card.remove(); S._tindBaru = S._tindBaru.filter(y => y !== x); };
  if (t.hasAttribute('data-tn-open')) { tindSeen([x]); buang(); go('tindakan', { buka: x.key }); }
  else hilangkanDlg('tind:' + x.key, buang);
});
function absBind(el, reload) {
  if (el.__absBound) return; el.__absBound = 1;
  on(el, 'click', '[data-altog]', b => { const c = b.closest('.al-card'), o = c.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  on(el, 'click', '[data-absgo]', b => go('att', { tanggal: b.dataset.absgo }));
  on(el, 'click', '[data-panggil]', b => { const w = window.__absA && window.__absA.hr && window.__absA.hr.watch[+b.dataset.panggil]; if (w) panggilDlg(w, reload); });
}
async function absAlertLoad(el) {
  const box = $('#abs-alert', el); if (!box) return;
  try { const a = await api('att.alerts'); window.__absA = a; const list = tindList(a, null, false); tindBadge(list.length); if (box.isConnected) box.innerHTML = tindNotif(list); } catch (e) { /* abaikan */ }
}
const tindCard = (x, open) => '<div class="card al-card' + (open ? ' open' : '') + '" data-alk="' + esc(x.key) + '"><div class="al-head"><button type="button" class="al-tog" data-altog aria-expanded="' + open + '"><span class="al-chev">' + ic('chevd', 'sm') + '</span><b class="al-t">' + esc(x.title) + '</b>' + (x.count ? '<span class="chip amber">' + esc(x.count) + '</span>' : '') + (x.summary ? '<span class="al-sum">' + esc(x.summary) + '</span>' : '') + '</button></div><div class="al-body">' + x.body + (x.act ? '<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">' + x.act + '</div>' : '') + '</div></div>';
const tindView = shell => ({
  shell,
  async render(el, p) {
    let dipilih = p && p.buka;
    const hp = shell === 'm' && !S.ed;
    el.innerHTML = (hp ? mHeader('Tindakan', '', { back: true }) : dHead('Tindakan', '')) + '<div class="' + (hp ? 'm-body' : '') + '"><div id="tn-list">' + loadingHtml(3) + '</div></div>';
    if (hp) bindBack(el, 'home');
    const muat = async () => {
      const [a, sm] = await Promise.all([api('att.alerts'), S.boot.user.isAdmin && shell === 'd' ? null : api('home.sum').catch(() => null)]);
      window.__absA = a; const list = tindList(a, sm, true); tindSeen(list); tindBadge(list.length);
      const box = $('#tn-list', el); if (!box) return;
      box.innerHTML = list.length ? list.map((x, i) => tindCard(x, dipilih ? x.key === dipilih : i === 0)).join('') : '<div class="card"><div class="empty">Tidak ada tindakan yang menunggu.</div></div>';
      const hil = list.map(x => 'tind:' + x.key).filter(prefHilang);
      if (hil.length) box.insertAdjacentHTML('beforeend', '<div class="pv-restore"><button type="button" class="linkbtn" data-tnpulih>Tampilkan lagi ' + hil.length + ' pemberitahuan di beranda</button></div>');
      const tp = $('[data-tnpulih]', box); if (tp) tp.onclick = () => { const s = {}; hil.forEach(k => { s[k.slice(5)] = { n: 0, d: '' }; }); prefSet({ pulih: hil, seen: s }); toast('Ditampilkan lagi di beranda.'); tp.parentNode.remove(); };
    };
    on(el, 'click', '[data-go]', b => go(b.dataset.go, b.dataset.tab ? { tab: b.dataset.tab } : null));
    on(el, 'click', '[data-absen]', () => openAbsen());
    absBind(el, muat);
    await muat();
  }
});
function panggilDlg(w, done) {
  const dasar = w.jenis === 'berturut' ? 'Tidak masuk ' + w.hari + ' hari kerja berturut-turut (' + w.dari + ' s/d ' + w.sampai + ')' : 'Tidak masuk ' + w.hari + ' hari dalam 30 hari terakhir (' + w.episode + ' kali, berselang)';
  modal({ title: 'Catat pemanggilan', sub: w.nama + ' · ' + w.nik,
    body: '<div class="muted" style="font-size:13px;margin-bottom:10px">' + esc(dasar) + '. Catat pemanggilan yang sudah atau akan dilakukan sebagai dasar tindak lanjut, misalnya surat peringatan.</div><div class="fgrid">' + fldHtml('pg-t', 'Tanggal pemanggilan', inp('pg-t', (window.__absA && window.__absA.tanggal) || '', 'date')) + fldHtml('pg-v', 'Cara', sel('pg-v', ['Telepon', 'WhatsApp', 'Surat', 'Tatap muka'].map(x => [x, x]), 'Telepon')) + '</div>' + fldHtml('pg-c', 'Catatan', inp('pg-c', '', 'text', 'maxlength="300" placeholder="Mis. sudah dihubungi, belum ada jawaban"')),
    actions: [{ label: 'Batal', onClick: () => true }, { label: 'Simpan', cls: 'primary', onClick: async m => {
      try { const r = await api('att.panggil', { karyawan_id: w.id, tanggal: val('pg-t', m.el), via: val('pg-v', m.el), catatan: val('pg-c', m.el), sejak: w.dari, dasar: dasar }); toast('Pemanggilan ke-' + r.ke + ' dicatat.', 'ok'); if (done) done(); return true; } catch (e) { toast(e.message, 'err'); return false; } } }] });
}
