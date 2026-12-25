import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { tujuanInternal } from './tujuan';
import { api } from '../api';
import { supabase } from '../supabase';
import { beritahu } from '../components/Pemberitahuan.jsx';

// Sesi Supabase saat ini. memuat = belum tahu; sesi = null berarti belum masuk.
export function useSesi() {
  const [state, setState] = useState({ memuat: true, sesi: null });
  useEffect(() => {
    if (!supabase) return setState({ memuat: false, sesi: null });
    let tunggu = true;
    supabase.auth.getSession().then(
      ({ data }) => { if (tunggu) setState({ memuat: false, sesi: data.session }); },
      () => { if (tunggu) setState({ memuat: false, sesi: null }); },
    );
    const { data } = supabase.auth.onAuthStateChange((_event, sesi) => {
      tunggu = false;
      setState({ memuat: false, sesi });
    });
    return () => {
      tunggu = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}

export async function keluar() {
  await api('/keluar', { method: 'POST' }).catch(() => {}); // lepaskan akun agar bisa dipakai di perangkat lain
  return supabase?.auth.signOut();
}

// NFR-02: sesi berakhir otomatis setelah 30 menit tanpa aktivitas.
export function useKeluarOtomatis(menit = 30) {
  const navigate = useNavigate();
  const [sisa, setSisa] = useState(null);
  const [gagalKeluar, setGagalKeluar] = useState(false);
  const lanjut = useRef(null);
  const akhiri = useCallback(async () => {
    setGagalKeluar(false);
    const { pathname, search, hash } = window.location;
    const dari = tujuanInternal(pathname + search + hash);
    try {
      const hasil = await keluar();
      if (hasil?.error) throw hasil.error;
      navigate('/masuk?sesi=habis', { replace: true, state: { dari } });
    } catch {
      setGagalKeluar(true);
    }
  }, [navigate]);

  useEffect(() => {
    const durasi = menit * 60_000;
    const peringatan = 60_000;
    let batas = Date.now() + durasi;
    let timer;
    let selesai = false;

    function periksa() {
      clearTimeout(timer);
      if (selesai) return;
      const ms = batas - Date.now();
      if (ms <= 0) {
        selesai = true;
        setSisa(0);
        akhiri();
      } else if (ms > peringatan) {
        setSisa(null);
        timer = setTimeout(periksa, ms - peringatan);
      } else {
        setSisa(Math.ceil(ms / 1000));
        timer = setTimeout(periksa, ms % 1000 || 1000);
      }
    }

    function aktivitas() {
      const kini = Date.now();
      if (batas - kini > peringatan) batas = kini + durasi;
      else if (kini >= batas) periksa();
    }

    lanjut.current = () => {
      if (Date.now() < batas) batas = Date.now() + durasi;
      periksa();
    };
    const peristiwa = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    peristiwa.forEach((e) => window.addEventListener(e, aktivitas, { passive: true }));
    document.addEventListener('visibilitychange', periksa);
    window.addEventListener('focus', periksa);
    periksa();
    return () => {
      clearTimeout(timer);
      lanjut.current = null;
      peristiwa.forEach((e) => window.removeEventListener(e, aktivitas));
      document.removeEventListener('visibilitychange', periksa);
      window.removeEventListener('focus', periksa);
    };
  }, [menit, akhiri]);

  return { sisa, lanjutkan: () => lanjut.current?.(), gagalKeluar, akhiri };
}

// Aturan kata sandi baru (sejak 11 Des 2026), sama dengan server/rules.js. Hanya dicek saat kata sandi dibuat atau diganti
// (daftar, atur ulang, ubah, akun dosen baru), tidak saat masuk, jadi akun lama dengan kata sandi lama tetap bisa masuk.
export const ATURAN_SANDI = 'minimal 8 karakter, dengan huruf kapital, angka, dan simbol';
export function kekuranganSandi(s) {
  const p = String(s ?? '');
  return [
    [[...p].length >= 8, 'minimal 8 karakter'],
    [/[A-Z]/.test(p), '1 huruf kapital (A-Z)'],
    [/[0-9]/.test(p), '1 angka (0-9)'],
    [/[^\p{L}\p{N}\s]/u.test(p), '1 simbol (misalnya ! @ # $ %)'],
  ].filter(([ok]) => !ok).map(([, kurang]) => kurang);
}

// Bila kata sandi belum memenuhi aturan: tampilkan popup peringatan dan kembalikan pesannya (untuk ditampilkan di form). null = lolos.
export function tolakSandiLemah(s) {
  const kurang = kekuranganSandi(s);
  if (!kurang.length) return null;
  const teks = `Masih kurang: ${kurang.join(', ')}.`;
  beritahu({ jenis: 'galat', judul: 'Kata sandi belum memenuhi syarat', teks });
  return `Kata sandi belum memenuhi syarat. ${teks}`;
}

// Pesan galat Supabase Auth → bahasa Indonesia yang jelas.
export function pesanAuth(error) {
  const m = error?.message ?? '';
  if (/invalid login credentials/i.test(m)) return 'Email atau kata sandi salah.';
  if (/email not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Periksa kotak masuk Anda.';
  if (/already registered|already been registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (/password should (be at least|contain)|weak.?password/i.test(m)) return `Kata sandi belum memenuhi syarat: ${ATURAN_SANDI}.`;
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'Masuk dengan Google belum tersedia. Gunakan email dan kata sandi atau hubungi Program Studi.';
  if (/access_denied|user denied|cancel/i.test(m)) return 'Login Google dibatalkan.';
  if (/identity.*already|email.*exists/i.test(m)) return 'Email ini sudah terhubung dengan metode masuk lain.';
  if (/rate limit|too many/i.test(m)) return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
  if (/fetch|network/i.test(m)) return 'Tidak dapat terhubung. Periksa koneksi internet Anda.';
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

export function ambilGalatOAuth(search, hash) {
  const q = new URLSearchParams(search || '');
  const h = new URLSearchParams((hash || '').replace(/^#/, ''));
  const kode = q.get('error') ?? h.get('error');
  const ket = q.get('error_description') ?? h.get('error_description');
  if (!kode && !ket) return null;
  return pesanAuth({ message: `${kode ?? ''} ${ket ?? ''}` });
}

// Beranda tiap peran. Peran dibaca dari server (tabel users), bukan dari token, supaya tidak bisa dipalsukan di klien.
const BERANDA = { mahasiswa: '/dashboard', admin: '/admin', dosen: '/dosen' };
export const arahDari = (peran) => BERANDA[peran] ?? '/';

export function usePeran(sesi) {
  const idPengguna = sesi?.user?.id ?? null;
  const [state, setState] = useState({ untuk: null, memuat: !!idPengguna, peran: null, galat: null });
  useEffect(() => {
    if (!idPengguna) return;
    let batal = false;
    api('/saya').then(
      (d) => !batal && setState({ untuk: idPengguna, memuat: false, peran: d.peran, galat: null }),
      (galat) => !batal && setState({ untuk: idPengguna, memuat: false, peran: null, galat }),
    );
    return () => { batal = true; };
  }, [idPengguna]);
  if (!idPengguna) return { memuat: false, peran: null, galat: null };
  if (state.untuk !== idPengguna) return { memuat: true, peran: null, galat: null };
  return state;
}

// Pengaman rute per peran: status 'memuat' | 'galat' | 'tolak' (alihkan ke `ke`) | 'ok'.
export function useAkses(peran) {
  const { memuat, sesi } = useSesi();
  const { pathname, search, hash } = useLocation();
  const p = usePeran(sesi);
  if (memuat || (sesi && p.memuat)) return { status: 'memuat' };
  if (!sesi) return { status: 'tolak', ke: '/masuk', state: { dari: tujuanInternal(pathname + search + hash) } };
  if (p.galat) return { status: 'galat', galat: p.galat };
  if (p.peran !== peran) return { status: 'tolak', ke: arahDari(p.peran) };
  return { status: 'ok' };
}
