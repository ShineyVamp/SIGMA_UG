import { usePeriode } from '../components/StatusPeriode.jsx';
import Muat from '../components/Muat.jsx';
// KERANGKA PERAN ADMIN PRODI (FR-01): beberapa akun admin dengan hak setara. Akun dibuat tim pengembang (server/scripts/buat-akun.js).
import { Navigate, Outlet } from 'react-router-dom';
import { useApi } from '../api';
import Kerangka from '../components/Kerangka.jsx';
import { useAkses } from '../auth/sesi';
import Notifikasi from './Notifikasi.jsx';
import './admin.css';

const menu = [
  { judul: 'Pengajuan', tautan: [
    ['/admin/rekomendasi', 'Surat Rekomendasi', 'surat'],
    ['/admin/konversi', 'Konversi SKS', 'konversi'],
  ] },
  { judul: 'Pelaksanaan', tautan: [
    ['/admin/periode', 'Informasi Periode', 'periode'],
    ['/admin/penugasan', 'Penugasan Dosen', 'penugasan'],
    ['/admin/monitoring', 'Monitoring Magang', 'monitoring'],
  ] },
  { judul: 'Pengaturan prodi', tautan: [
    ['/admin/akun', 'Manajemen Akun', 'akun', '/admin/mahasiswa/:id'],
    ['/admin/mata-kuliah', 'Mata Kuliah', 'matkul'],
    ['/admin/kategori-perusahaan', 'Kategori Perusahaan', 'perusahaan'],
    ['/admin/template-surat', 'Templat Surat', 'dokumen'],
    ['/admin/notifikasi-email', 'Notifikasi Email', 'email'],
  ] },
];

export default function AdminShell() {
  const akses = useAkses('admin');
  if (akses.status === 'memuat') return <Muat penuh />;
  if (akses.status === 'galat') return <p className="sub" role="alert" style={{ padding: 32 }}>{akses.galat.message}</p>;
  if (akses.status === 'tolak') return <Navigate to={akses.ke} replace state={akses.state} />;
  return <Isi />;
}

export const inisial = (nama = '') => nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join('') || 'AD';

function Isi() {
  const { data: saya } = useApi('/saya');
  const infoPeriode = usePeriode();
  return (
    <Kerangka
      peran="Admin Prodi"
      menu={menu}
      beranda="/admin"
      profil="/admin/profil"
      infoPeriode={infoPeriode}
      nama={saya?.nama ?? ' '}
      sub="Admin"
      avatar={inisial(saya?.nama)}
      maskot="papan"
      lonceng={<Notifikasi />}
    >
      <Outlet context={infoPeriode} />
    </Kerangka>
  );
}
