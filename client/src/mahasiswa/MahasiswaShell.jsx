import { usePeriode } from '../components/StatusPeriode.jsx';
import Muat from '../components/Muat.jsx';
// KERANGKA PERAN MAHASISWA: menu dan identitas mahasiswa di atas components/Kerangka.jsx.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApi } from '../api';
import Kerangka from '../components/Kerangka.jsx';
import { tujuanInternal } from '../auth/tujuan';
import { useAkses } from '../auth/sesi';
import Notifikasi from '../admin/Notifikasi.jsx';
import Tour from './Tour.jsx';

const riwayat = ['/riwayat-magang', 'Riwayat Magang Mahasiswa', 'riwayat'];
const menu = [
  { judul: 'Pengajuan', tautan: [
    ['/surat-rekomendasi', 'Surat Rekomendasi', 'surat'],
    ['/konversi-sks', 'Konversi SKS', 'konversi'],
  ] },
  { judul: 'Pelaksanaan', tautan: [
    ['/dokumen-magang', 'Dokumen Magang', 'dokumen'],
    riwayat,
  ] },
];
const menuTerkunci = [{ judul: 'Magang', tautan: [riwayat] }];

// Pengaman: hanya mahasiswa yang sudah masuk boleh melihat halaman ini. Server tetap memverifikasi setiap permintaan.
export default function MahasiswaShell() {
  const akses = useAkses('mahasiswa');
  if (akses.status === 'memuat') return <Muat penuh />;
  if (akses.status === 'galat') return <p className="sub" role="alert" style={{ padding: 32 }}>{akses.galat.message}</p>;
  if (akses.status === 'tolak') return <Navigate to={akses.ke} replace state={akses.state} />;
  return <Isi />;
}

function Isi() {
  const { data: me, muat, perbarui, error, memuat } = useApi('/mahasiswa/me');
  const infoPeriode = usePeriode();
  const { pathname, search, hash } = useLocation();
  const terkunci = Boolean(me?.terdaftar && me?.akun_terkunci);

  // Semua fitur butuh data diri (FR-16): mahasiswa baru diarahkan mengisinya dulu.
  if (me && !me.terdaftar && pathname !== '/profil') {
    const dari = tujuanInternal(pathname + search + hash);
    return <Navigate to="/profil" replace state={{ dari }} />;
  }
  // Pasca periode/attempt magang ke-2 selesai: kunci seluruh akses selain Riwayat Magang Mahasiswa (read-only).
  if (terkunci && pathname !== '/riwayat-magang') return <Navigate to="/riwayat-magang" replace />;

  return (
    <Kerangka
      peran="Mahasiswa"
      menu={terkunci ? menuTerkunci : menu}
      beranda={terkunci ? '/riwayat-magang' : '/dashboard'}
      profil={terkunci ? null : '/profil'}
      maskot="laptop"
      lonceng={!terkunci && me?.terdaftar ? <Notifikasi dasar="/mahasiswa" /> : null}
      infoPeriode={infoPeriode}
      nama={me?.terdaftar ? me.nama : me ? 'Lengkapi data diri' : 'Mahasiswa'}
      sub={me?.terdaftar ? `${me.npm} · Sistem Informasi` : null}
    >
      {me ? <Outlet context={{ me, muatMe: muat, perbaruiMe: perbarui, periode: infoPeriode.data, infoPeriode }} /> : error || !memuat ? (
        <section aria-labelledby="profil-gagal">
          <h1 className="judul" id="profil-gagal">Profil belum bisa dimuat</h1>
          <p className="sub" role="alert">Periksa koneksi Anda, lalu coba lagi untuk membuka halaman ini.</p>
          <button type="button" className="btn isi" onClick={muat} disabled={memuat} style={{ marginTop: 20 }}>
            {memuat ? 'Memuat profil…' : 'Coba lagi'}
          </button>
        </section>
      ) : <Muat />}
      {me?.terdaftar && !terkunci && <Tour email={me.email} />}
    </Kerangka>
  );
}
