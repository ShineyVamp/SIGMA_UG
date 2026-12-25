import { useCallback, useEffect, useRef, useState } from 'react';
import { simpanTujuan } from './auth/tujuan';
import { supabase } from './supabase';
import { beritahu } from './components/Pemberitahuan.jsx';

async function header() {
  const { data } = (await supabase?.auth.getSession()) ?? {};
  return data?.session ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

// Akun sedang dipakai di perangkat lain: keluar dari sesi ini saja (akun milik perangkat lain tidak dilepas), lalu beri tahu di halaman masuk.
async function akunDipakaiLain() {
  await supabase?.auth.signOut({ scope: 'local' });
  window.location.assign('/masuk?sesi=lain');
}

// Sesi sudah tidak berlaku di server (masuk di perangkat lain, keluar dari perangkat lain, atau kedaluwarsa): bersihkan sesi lokal lalu jelaskan di halaman masuk.
async function sesiBerakhir() {
  try { await supabase?.auth.signOut({ scope: 'local' }); } catch { /* sesi sudah hilang */ }
  window.location.assign('/masuk?sesi=berakhir');
}

// Satu pintu ke API. `berkas` mengirim PDF mentah (nama asli lewat header X-Filename).
export async function api(path, { method = 'GET', body, berkas, signal } = {}) {
  const headers = await header();
  let payload;
  if (berkas) {
    headers['Content-Type'] = 'application/pdf';
    headers['X-Filename'] = encodeURIComponent(berkas.name);
    payload = berkas;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, { method, headers, body: payload, signal });
  const data = await res.json().catch(() => null);
  const sesiLain = res.status === 409 && data?.kode === 'SESI_LAIN';
  if (sesiLain || (res.status === 401 && headers.Authorization)) {
    const { pathname, search, hash } = window.location;
    if (pathname !== '/arah' && pathname !== '/masuk') simpanTujuan(pathname + search + hash);
    await (sesiLain ? akunDipakaiLain() : sesiBerakhir());
  }
  if (!res.ok) throw new Error(data?.error ?? (res.status >= 500 ? 'Server tidak merespons. Pastikan server API berjalan, lalu muat ulang halaman.' : 'Terjadi kesalahan.'));
  return data;
}

// Berkas dilindungi token, jadi tidak bisa dibuka lewat <a href>: ambil dulu, lalu tampilkan di tab baru.
// `body` (opsional) dikirim sebagai POST JSON, mis. pratinjau surat dengan isian admin.
export async function bukaBerkas(path, body) {
  const tab = window.open('', '_blank'); // dibuka sekarang agar tidak diblokir pemblokir popup
  try {
    const res = await fetch(`/api${path}`, body === undefined
      ? { headers: await header() }
      : { method: 'POST', headers: { ...(await header()), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Berkas tidak dapat dibuka.');
    const url = URL.createObjectURL(await res.blob());
    tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

// Untuk pratinjau (iframe) dan unduhan: ambil PDF dengan token lalu jadikan blob lokal. Pemanggil wajib URL.revokeObjectURL bila sudah selesai.
export async function ambilBlobUrl(path) {
  const res = await fetch(`/api${path}`, { headers: await header() });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Berkas tidak dapat dibuka.');
  return URL.createObjectURL(await res.blob());
}

export async function unduhBerkas(path, nama) {
  const url = await ambilBlobUrl(path);
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// `muat` mengambil ulang data setelah perubahan.
export function useApi(path) {
  const [state, setState] = useState({ path, data: null, error: null, memuat: Boolean(path) });
  const aktif = useRef(null);

  const muat = useCallback(async () => {
    if (!path || aktif.current?.path !== path) return;
    aktif.current.permintaan?.abort();
    const permintaan = new AbortController();
    aktif.current.permintaan = permintaan;
    const { signal } = permintaan;
    setState((s) => s.memuat ? s : { ...s, memuat: true });
    try {
      const data = await api(path, { signal });
      if (!signal.aborted) setState({ path, data, error: null, memuat: false });
    } catch (error) {
      if (!signal.aborted) setState((s) => ({ ...s, error, memuat: false }));
    }
  }, [path]);

  useEffect(() => {
    aktif.current = { path };
    setState({ path, data: null, error: null, memuat: Boolean(path) });
    muat();
    return () => {
      aktif.current.permintaan?.abort();
      aktif.current = null;
    };
  }, [path, muat]);

  function perbarui(data) {
    if (!path || aktif.current?.path !== path) return;
    aktif.current.permintaan?.abort();
    setState({ path, data, error: null, memuat: false });
  }

  if (state.path !== path) return { data: null, error: null, memuat: Boolean(path), muat, perbarui };
  return { data: state.data, error: state.error, memuat: state.memuat, muat, perbarui };
}

// Menjalankan aksi (kirim ke server) dengan status sibuk/galat; `muat` mengambil ulang data setelah berhasil.
// `pesan` (opsional) = { judul, teks } atau fungsi(hasil) → pemberitahuan mengambang di tengah layar; galatnya ikut ditampilkan.
export function useAksi(muat) {
  const [state, setState] = useState({ sibuk: false, galat: null });
  async function jalan(fn, pesan) {
    setState({ sibuk: true, galat: null });
    try {
      const hasil = await fn();
      await muat?.();
      setState({ sibuk: false, galat: null });
      if (pesan) beritahu(typeof pesan === 'function' ? pesan(hasil) : pesan);
      return hasil;
    } catch (e) {
      setState({ sibuk: false, galat: e.message });
      if (pesan) beritahu({ jenis: 'galat', judul: 'Tindakan gagal', teks: e.message });
    }
  }
  return { ...state, jalan };
}
