import { beritahu } from '../components/Pemberitahuan.jsx';
import Muat from '../components/Muat.jsx';
import InputSandi from '../components/InputSandi.jsx';
// HALAMAN MASUK, DAFTAR, LUPA KATA SANDI (publik). Dipakai semua peran: setelah masuk, peran dibaca server dari
// tabel users, sehingga Admin Prodi dan Dosen Pendamping cukup diarahkan ke dasbor masing-masing (lihat arahPeran).
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { EMAIL_PRODI, NAMA_SIGMA, SEMESTER_PROFIL } from '../konfigurasi';
import { icon, logo } from '../assets';
import { api } from '../api';
import { bacaTujuan, simpanTujuan } from './tujuan';
import { PESAN_ALAMAT, PESAN_NPM, POLA_NPM, REGEX_ALAMAT, rapikanAlamat } from '../format';
import { supabase, supabaseSiap } from '../supabase';
import { ATURAN_SANDI, arahDari, ambilGalatOAuth, keluar, pesanAuth, tolakSandiLemah, usePeran, useSesi } from './sesi';
import './auth.css';

// Setelah masuk, /arah mencari tahu peran pengguna lalu mengirimnya ke beranda yang sesuai.
const arahPeran = '/arah';
const FITUR = [
  ['Ajukan surat rekomendasi online', <img key="a" src={icon('nav-surat')} alt="" width="18" height="18" />],
  ['Pantau status pengajuan', <svg key="b" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f0b849" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>],
  ['Unduh surat konversi SKS', <img key="c" src={icon('nav-konversi')} alt="" width="18" height="18" />],
];

function Tata({ judul, sub, children, kaki }) {
  return (
    <div className="auth">
      <aside className="auth-samping">
        <div className="auth-pesan">
          <Link to="/" className="auth-merek"><img src={logo} alt="" width="44" height="44" /><span>SIGMA UG<small>Universitas Gunadarma</small></span></Link>
          <h2>{NAMA_SIGMA}</h2>
          <p>Ruang digital untuk pengajuan magang Prodi Sistem Informasi.</p>
          <ul>
            {FITUR.map(([teks, ikon]) => <li key={teks}><span className="auth-ikon">{ikon}</span>{teks}</li>)}
          </ul>
        </div>
      </aside>
      <main className="auth-isi">
        <div className="auth-kartu masuk">
          <Link to="/" className="auth-kembali">← Kembali ke beranda</Link>
          <h1>{judul}</h1>
          {sub && <p className="auth-sub">{sub}</p>}
          {!supabaseSiap ? (
            <div className="auth-layanan">
              <p role="alert"><strong>Layanan akun sementara tidak tersedia</strong>Silakan coba lagi. Jika kendala berlanjut, hubungi Program Studi di <a href={`mailto:${EMAIL_PRODI}`}>{EMAIL_PRODI}</a>.</p>
              <button type="button" className="btn isi" onClick={() => window.location.reload()}>Coba lagi</button>
            </div>
          ) : children}
          <p className="auth-kaki">{kaki}</p>
        </div>
      </main>
    </div>
  );
}

function Kolom({ label, ...props }) {
  return <label>{label}<input {...props} /></label>;
}

// Peringatan sesi di halaman masuk: akun sedang dipakai di perangkat lain (?sesi=lain) atau sesi sudah berakhir (?sesi=berakhir).
const PERINGATAN_SESI = {
  lain: {
    judul: 'Akun sedang digunakan di perangkat lain',
    isi: 'Satu akun hanya bisa dipakai di satu perangkat dalam satu waktu. Saat ini akun ini sedang aktif di perangkat lain, jadi Anda belum bisa masuk di sini.',
    langkah: ['Buka perangkat yang sedang memakai akun ini.', 'Pilih Keluar (logout).', 'Kembali ke halaman ini lalu masuk lagi.'],
    catatan: 'Kalau perangkat itu sudah tidak dipakai (tab ditutup tanpa keluar), akun otomatis bebas sekitar 5 menit kemudian.',
  },
  berakhir: {
    judul: 'Sesi Anda berakhir',
    isi: 'Sesi masuk Anda sudah tidak berlaku. Ini terjadi bila akun dipakai atau keluar di perangkat lain, atau sesi sudah kedaluwarsa.',
    langkah: ['Masuk kembali dengan email dan kata sandi Anda.', 'Bila terjadi lagi, pastikan akun tidak sedang dipakai di perangkat lain.'],
    catatan: null,
  },
};

function PeringatanSesi({ jenis, onTutup }) {
  const p = PERINGATAN_SESI[jenis];
  useEffect(() => {
    const tutup = (e) => e.key === 'Escape' && onTutup();
    document.addEventListener('keydown', tutup);
    return () => document.removeEventListener('keydown', tutup);
  }, [onTutup]);
  if (!p) return null;
  return (
    <div className="dialog-latar" onMouseDown={(e) => e.target === e.currentTarget && onTutup()}>
      <div className="dialog sesi-dialog" role="alertdialog" aria-modal="true" aria-labelledby="sesi-judul" aria-describedby="sesi-isi">
        <span className="sesi-ikon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4" /><path d="M12 17h.01" /></svg>
        </span>
        <h2 id="sesi-judul">{p.judul}</h2>
        <p id="sesi-isi" className="isi">{p.isi}</p>
        <ol className="sesi-langkah">{p.langkah.map((l) => <li key={l}>{l}</li>)}</ol>
        {p.catatan && <p className="catatan-kecil">{p.catatan}</p>}
        <div className="dialog-aksi" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn isi" autoFocus onClick={onTutup}>Mengerti</button>
        </div>
      </div>
    </div>
  );
}

// Galat yang pesannya sudah ditulis untuk pengguna (bukan galat Supabase yang perlu diterjemahkan).
const galatForm = (pesan) => Object.assign(new Error(pesan), { tampil: true });

function useKirim(fn) {
  const berjalan = useRef(false);
  const [galat, setGalat] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  async function kirim(e) {
    e.preventDefault();
    if (berjalan.current) return;
    berjalan.current = true;
    setGalat(null);
    setSibuk(true);
    try {
      await fn(new FormData(e.currentTarget));
    } catch (err) {
      setGalat(err.tampil ? err.message : pesanAuth(err));
    } finally {
      berjalan.current = false;
      setSibuk(false);
    }
  }
  return { galat, sibuk, kirim, hapusGalat: () => setGalat(null) };
}

export function Masuk() {
  const { memuat, sesi } = useSesi();
  const navigate = useNavigate();
  const { state, search, hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const [dari] = useState(() => state?.dari ?? (params.has('sesi') ? bacaTujuan() : null));
  const [galat, setGalat] = useState(() => ambilGalatOAuth(search, hash) ?? state?.galatAuth);
  const [metode, setMetode] = useState('');
  const berjalan = useRef(false);
  const sibuk = Boolean(metode);

  useEffect(() => { simpanTujuan(null); }, []);

  async function masuk(cara, form) {
    if (berjalan.current) return;
    berjalan.current = true;
    setGalat(null);
    setMetode(cara);
    try {
      if (cara === 'google') {
        simpanTujuan(dari);
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google', options: { redirectTo: `${window.location.origin}${arahPeran}` },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.get('email').trim(), password: form.get('password'),
        });
        if (error) throw error;
        navigate(arahPeran, { replace: true, state: { dari } });
      }
    } catch (err) {
      simpanTujuan(null);
      setGalat(pesanAuth(err));
    } finally {
      berjalan.current = false;
      setMetode('');
    }
  }

  if (memuat) return <Muat penuh />;
  if (sesi) return <Navigate to={arahPeran} state={{ dari }} replace />;

  return (
    <Tata judul="Selamat datang kembali" kaki={<>Belum punya akun? <Link to="/daftar">Daftar</Link></>}>
      {['lain', 'berakhir'].includes(params.get('sesi')) && <PeringatanSesi jenis={params.get('sesi')} onTutup={() => setParams({}, { replace: true, state: { dari } })} />}
      {params.get('sesi') === 'habis' && <p className="banner-info" role="status">Sesi berakhir karena tidak ada aktivitas selama 30 menit. Silakan masuk kembali.</p>}
      <form onSubmit={(e) => { e.preventDefault(); masuk('email', new FormData(e.currentTarget)); }} className="auth-form">
        <Kolom label="Email" name="email" type="email" autoComplete="email" required />
        <InputSandi label="Kata sandi" tambahan={<Link to="/lupa-password" className="auth-lupa">Lupa kata sandi?</Link>} name="password" autoComplete="current-password" required />
        {galat && <p className="pesan galat" role="alert">{galat}</p>}
        <button className="btn isi auth-tombol" type="submit" disabled={sibuk}>{metode === 'email' ? 'Memeriksa akun…' : 'Masuk'}</button>
      </form>
      <div className="auth-pemisah"><span>atau</span></div>
      <button type="button" className="btn garis auth-tombol" onClick={() => masuk('google')} disabled={sibuk}>
        <span className="g-huruf" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg></span>
        {metode === 'google' ? 'Menghubungkan ke Google…' : 'Masuk dengan Google'}
      </button>
    </Tata>
  );
}

async function cekKetersediaan(kolom, nilai) {
  try {
    const { tersedia } = await api(`/publik/${kolom}/${nilai.trim()}`);
    return tersedia;
  } catch {
    throw galatForm(`${kolom === 'npm' ? 'NPM' : 'Nomor telepon'} belum bisa diperiksa. Periksa koneksi dan coba lagi.`);
  }
}

export function Daftar() {
  const navigate = useNavigate();
  const [langkah, setLangkah] = useState(1);
  const [isi, setIsi] = useState({});
  const [terkirim, setTerkirim] = useState(null);
  const langkahAktif = useRef(null);
  const { galat, sibuk, kirim, hapusGalat } = useKirim(async (f) => {
    const data = { ...isi, ...Object.fromEntries(f) };
    if (langkah === 1) {
      const lemah = tolakSandiLemah(data.password);
      if (lemah) throw galatForm(lemah);
      if (data.password !== data.ulang) throw galatForm('Kata sandi dan konfirmasinya tidak sama.');
      if (!await cekKetersediaan('npm', data.npm)) throw galatForm('NPM ini sudah terdaftar pada akun lain. Jika ini NPM Anda, hubungi Admin Prodi.');
      setIsi(data);
      pindah(2);
      return;
    }

    const alamat = rapikanAlamat(data.alamat);
    if (!REGEX_ALAMAT.test(alamat)) throw galatForm(PESAN_ALAMAT);
    if (!await cekKetersediaan('telepon', data.no_telepon)) throw galatForm('Nomor telepon ini sudah dipakai akun lain.');
    const { data: hasil, error } = await supabase.auth.signUp({
      email: data.email.trim(),
      password: data.password,
      options: { data: { nama: data.nama.trim(), npm: data.npm.trim(), semester: data.semester, no_telepon: data.no_telepon.trim(), alamat }, emailRedirectTo: `${window.location.origin}/masuk` },
    });
    if (error) throw error;
    if (hasil.session) navigate(arahPeran, { replace: true });
    else {
      setIsi({});
      setTerkirim(data.email.trim());
    }
  });

  function pindah(tujuan) {
    hapusGalat();
    setLangkah(tujuan);
    requestAnimationFrame(() => {
      langkahAktif.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  function kembali(e) {
    const data = Object.fromEntries(new FormData(e.currentTarget.form));
    setIsi({ ...isi, ...data });
    pindah(1);
  }

  if (terkirim) {
    return (
      <Tata judul="Periksa email Anda" sub={`Kami mengirim tautan konfirmasi ke ${terkirim}. Klik tautan itu, lalu masuk.`} kaki={<Link to="/masuk">Ke halaman masuk</Link>}>
        <p className="banner-ok" role="status"><strong>Pendaftaran berhasil</strong>Bila email tidak muncul dalam beberapa menit, periksa folder spam.</p>
      </Tata>
    );
  }
  return (
    <Tata judul="Daftar Diri" kaki={<>Sudah punya akun? <Link to="/masuk">Masuk</Link></>}>
      <div className="auth-langkah" ref={langkahAktif} tabIndex={-1}>
        <strong>Langkah {langkah} dari 2 · {langkah === 1 ? 'Data akun' : 'Data akademik dan kontak'}</strong>
        <p>{langkah === 1 ? 'Selanjutnya, lengkapi semester, nomor telepon dan alamat.' : 'Periksa data sebelum mendaftar. Anda bisa kembali untuk memperbaiki data akun.'}</p>
      </div>
      <form onSubmit={kirim} className="auth-form" key={langkah}>
        <fieldset disabled={sibuk}>
          {langkah === 1 ? (
            <>
              <Kolom label="Nama lengkap" name="nama" autoComplete="name" required maxLength={60} defaultValue={isi.nama} placeholder="Masukkan nama lengkap Anda" />
              <Kolom label="NPM" name="npm" required inputMode="numeric" pattern={POLA_NPM} title={PESAN_NPM} defaultValue={isi.npm} placeholder="Masukkan NPM Anda" />
              <Kolom label="Email" name="email" type="email" autoComplete="email" required defaultValue={isi.email} placeholder="Masukkan email Anda" />
              <InputSandi label="Kata sandi" name="password" petunjuk={`Kata sandi ${ATURAN_SANDI}.`} autoComplete="new-password" maxLength={72} required defaultValue={isi.password} placeholder="Masukkan kata sandi Anda" />
              <InputSandi label="Konfirmasi kata sandi" name="ulang" autoComplete="new-password" maxLength={72} required defaultValue={isi.ulang} placeholder="Ulangi kata sandi Anda" />
            </>
          ) : (
            <>
              <Kolom label="Fakultas" value="Ilmu Komputer dan Teknologi Informasi" readOnly />
              <Kolom label="Jurusan" value="Sistem Informasi" readOnly />
              <label>Semester<select name="semester" required defaultValue={isi.semester ?? ''}><option value="" disabled>Pilih semester</option>{SEMESTER_PROFIL.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
              <Kolom label="No. telepon" name="no_telepon" type="tel" required pattern="08[0-9]{8,11}" title="10–13 digit, diawali 08" defaultValue={isi.no_telepon} placeholder="Masukkan nomor telepon Anda" />
              <Kolom label="Alamat" name="alamat" required minLength={10} maxLength={200} title={PESAN_ALAMAT} defaultValue={isi.alamat} placeholder="Masukkan alamat rumah Anda" />
            </>
          )}
        </fieldset>
        {galat && <p className="pesan galat" role="alert">{galat}</p>}
        <button className="btn isi auth-tombol" type="submit" disabled={sibuk}>
          {langkah === 1 ? (sibuk ? 'Sedang memeriksa NPM…' : 'Selanjutnya →') : (sibuk ? 'Mendaftarkan akun…' : 'Daftar')}
        </button>
        <span className="sr" role="status">{sibuk && (langkah === 1 ? 'Sedang memeriksa NPM' : 'Mendaftarkan akun')}</span>
        {langkah === 2 && <button className="btn garis auth-tombol" type="button" disabled={sibuk} onClick={kembali}>← Kembali</button>}
      </form>
    </Tata>
  );
}

const JEDA_KIRIM_MS = 60_000;

export function LupaPassword() {
  const [email, setEmail] = useState('');
  const [terkirim, setTerkirim] = useState(false);
  const [terakhir, setTerakhir] = useState(null);
  const [sisa, setSisa] = useState(0);
  const kolom = useRef(null);
  const alamat = email.trim();
  const tunggu = terakhir?.alamat === alamat.toLowerCase() && sisa > 0;
  const { galat, sibuk, kirim, hapusGalat } = useKirim(async () => {
    if (tunggu) return;
    const { error } = await supabase.auth.resetPasswordForEmail(alamat, { redirectTo: `${window.location.origin}/atur-ulang-password` });
    if (error) {
      if (/rate limit|too many|network|fetch/i.test(error.message)) throw error;
      throw galatForm('Tautan belum bisa dikirim. Periksa alamat email dan coba lagi.');
    }
    setTerakhir({ alamat: alamat.toLowerCase(), sampai: Date.now() + JEDA_KIRIM_MS });
    setSisa(JEDA_KIRIM_MS / 1000);
    setTerkirim(true);
  });

  useEffect(() => {
    if (!terakhir) return;
    const timer = setInterval(() => {
      const detik = Math.max(0, Math.ceil((terakhir.sampai - Date.now()) / 1000));
      setSisa(detik);
      if (!detik) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [terakhir]);

  function ubahEmail() {
    hapusGalat();
    setTerkirim(false);
    requestAnimationFrame(() => kolom.current?.select());
  }

  return (
    <Tata judul={terkirim ? 'Periksa email Anda' : 'Lupa kata sandi?'} sub={!terkirim && 'Masukkan email yang terdaftar pada akun SIGMA UG untuk menerima tautan pengaturan ulang.'} kaki={<Link to="/masuk">← Kembali ke halaman masuk</Link>}>
      <form onSubmit={kirim} className="auth-form">
        {terkirim ? (
          <div className="auth-tujuan" role="status">
            <p>Jika alamat ini terdaftar, tautan pengaturan ulang akan dikirim ke <strong>{alamat}</strong>.</p>
            <p>Periksa kotak masuk dan folder spam dalam beberapa menit.</p>
          </div>
        ) : (
          <label>Email<input ref={kolom} name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} readOnly={sibuk} required /></label>
        )}
        {galat && <p className="pesan galat" role="alert">{galat}</p>}
        <button className="btn isi auth-tombol" type="submit" disabled={sibuk || tunggu}>
          {sibuk ? 'Memproses…' : tunggu ? `Kirim ulang dalam ${sisa} detik` : terkirim ? 'Kirim ulang' : 'Kirim tautan'}
        </button>
        {terkirim && <button type="button" className="btn garis auth-tombol" onClick={ubahEmail} disabled={sibuk}>Ubah email</button>}
      </form>
    </Tata>
  );
}

export function AturUlangPassword() {
  const { memuat, sesi } = useSesi();
  const { search, hash } = useLocation();
  const tidakValid = !sesi || ambilGalatOAuth(search, hash);
  const navigate = useNavigate();
  const { galat, sibuk, kirim } = useKirim(async (f) => {
    const lemah = tolakSandiLemah(f.get('password'));
    if (lemah) throw galatForm(lemah);
    if (f.get('password') !== f.get('ulang')) throw galatForm('Kata sandi dan konfirmasinya tidak sama.');
    const { error } = await supabase.auth.updateUser({ password: f.get('password') });
    if (error) throw error;
    navigate(arahPeran, { replace: true, state: { sandiDiubah: true } });
  });

  return (
    <Tata judul="Atur ulang kata sandi" sub={!memuat && !tidakValid && 'Pilih kata sandi baru untuk akun Anda.'} kaki={<Link to="/masuk">← Kembali ke halaman masuk</Link>}>
      {memuat ? (
        <p role="status">Memeriksa tautan…</p>
      ) : tidakValid ? (
        <p className="banner-galat" role="alert"><strong>Tautan tidak berlaku</strong>Tautan tidak valid atau sudah kedaluwarsa. <Link to="/lupa-password">Minta tautan baru</Link>.</p>
      ) : (
        <form onSubmit={kirim} className="auth-form">
          <InputSandi label="Kata sandi baru" name="password" petunjuk={`Kata sandi ${ATURAN_SANDI}.`} autoComplete="new-password" maxLength={72} required />
          <InputSandi label="Ulangi kata sandi" name="ulang" autoComplete="new-password" maxLength={72} required />
          {galat && <p className="pesan galat" role="alert">{galat}</p>}
          <button className="btn isi auth-tombol" type="submit" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan kata sandi'}</button>
        </form>
      )}
    </Tata>
  );
}

export function ArahPeran({ tujuanPeran }) {
  const { memuat, sesi } = useSesi();
  const navigate = useNavigate();
  const { search, hash, state } = useLocation();
  const [dari] = useState(() => state ? state.dari : bacaTujuan());
  const p = usePeran(sesi);
  useEffect(() => { simpanTujuan(null); }, []);
  const galatUrl = ambilGalatOAuth(search, hash);

  useEffect(() => {
    if (state?.sandiDiubah && p.peran && !galatUrl) {
      beritahu({ judul: 'Kata sandi diubah', teks: 'Gunakan kata sandi baru saat masuk berikutnya.' });
    }
  }, [state?.sandiDiubah, p.peran, galatUrl]);

  useEffect(() => {
    if (!p.galat && !galatUrl) return;
    let aktif = true;
    (async () => {
      await keluar();
      if (aktif) navigate('/masuk', { replace: true, state: { dari, galatAuth: galatUrl ?? p.galat?.message } });
    })();
    return () => { aktif = false; };
  }, [p.galat, galatUrl, navigate, dari]);

  if (galatUrl || p.galat || memuat || (sesi && p.memuat)) return <Muat penuh />;
  if (!sesi) return <Navigate to="/masuk" state={{ dari }} replace />;
  return <Navigate to={tujuanPeran(dari, p.peran) ?? arahDari(p.peran)} replace />;
}
