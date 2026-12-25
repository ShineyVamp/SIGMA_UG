import { useEffect } from 'react';
import { createRoutesFromElements, matchRoutes, Navigate, Route, useLocation, useRoutes } from 'react-router-dom';
import { tujuanInternal } from './auth/tujuan';
import Pemberitahuan from './components/Pemberitahuan.jsx';
import Landing from './pages/Landing.jsx';
import { ArahPeran, AturUlangPassword, Daftar, LupaPassword, Masuk } from './auth/Auth.jsx';
import MahasiswaShell from './mahasiswa/MahasiswaShell.jsx';
import Dashboard from './mahasiswa/Dashboard.jsx';
import Profile from './mahasiswa/Profile.jsx';
import { AjukanRekomendasi } from './mahasiswa/SuratRekomendasi.jsx';
import { DetailRekomendasi, RiwayatRekomendasi } from './mahasiswa/RiwayatRekomendasi.jsx';
import KonversiSks, { AjukanKonversi, DetailKonversi, LaporMandiri, RiwayatKonversi } from './mahasiswa/KonversiSks.jsx';
import DokumenMagang from './mahasiswa/DokumenMagang.jsx';
import RiwayatMagang from './mahasiswa/RiwayatMagang.jsx';
import AdminShell from './admin/AdminShell.jsx';
import DashboardAdmin from './admin/Dashboard.jsx';
import { DaftarRekomendasi, DetailRekomendasiAdmin } from './admin/Rekomendasi.jsx';
import { DaftarKonversi, DetailKonversiAdmin, PemetaanKonversi } from './admin/Konversi.jsx';
import { DaftarPenugasan, DetailPenugasan } from './admin/Penugasan.jsx';
import { DetailMahasiswa } from './admin/DataMahasiswa.jsx';
import { DaftarPeriode, DetailPeriode, FormPeriode } from './admin/Periode.jsx';
import { DaftarMonitoring, DetailMonitoring } from './admin/Monitoring.jsx';
import Akun from './admin/Akun.jsx';
import MataKuliah from './admin/MataKuliah.jsx';
import NotifikasiEmail from './admin/NotifikasiEmail.jsx';
import ProfilAdmin from './admin/Profil.jsx';
import KategoriPerusahaan from './admin/KategoriPerusahaan.jsx';
import TemplateSurat from './admin/TemplateSurat.jsx';
import DosenShell from './dosen/DosenShell.jsx';
import { DashboardDosen, DaftarBimbingan, DetailBimbingan } from './dosen/Bimbingan.jsx';
import DetailDokumen from './dosen/DetailDokumen.jsx';
import { DaftarMonitoring as MonitoringDosen, RiwayatMonitoring } from './dosen/Monitoring.jsx';
import ProfilDosen from './dosen/Profil.jsx';

const rute = createRoutesFromElements(
  <>
    <Route path="/" handle="Program Magang Akademik" element={<Landing />} />
    <Route path="/masuk" handle="Masuk" element={<Masuk />} />
    <Route path="/daftar" handle="Daftar akun" element={<Daftar />} />
    <Route path="/lupa-password" handle="Lupa kata sandi" element={<LupaPassword />} />
    <Route path="/atur-ulang-password" handle="Atur ulang kata sandi" element={<AturUlangPassword />} />
    <Route path="/arah" handle="Mengalihkan akun" element={<ArahPeran tujuanPeran={tujuanPeran} />} />
    <Route id="mahasiswa" handle="Mahasiswa" element={<MahasiswaShell />}>
      <Route path="/dashboard" handle="Dashboard" element={<Dashboard />} />
      <Route path="/profil" handle="Profil" element={<Profile />} />
      <Route path="/surat-rekomendasi" handle="Ajukan surat rekomendasi" element={<AjukanRekomendasi />} />
      <Route path="/surat-rekomendasi/riwayat" handle="Riwayat surat rekomendasi" element={<RiwayatRekomendasi />} />
      <Route path="/surat-rekomendasi/riwayat/:id" handle="Detail surat rekomendasi" element={<DetailRekomendasi />} />
      <Route path="/konversi-sks" handle="Konversi SKS" element={<KonversiSks />} />
      <Route path="/konversi-sks/ajukan" handle="Ajukan konversi SKS" element={<AjukanKonversi />} />
      <Route path="/konversi-sks/ajukan/:id" handle="Perbarui pengajuan konversi SKS" element={<AjukanKonversi />} />
      <Route path="/konversi-sks/mandiri" handle="Lapor magang mandiri" element={<LaporMandiri />} />
      <Route path="/konversi-sks/mandiri/:id" handle="Detail magang mandiri" element={<LaporMandiri />} />
      <Route path="/konversi-sks/riwayat" handle="Riwayat konversi SKS" element={<RiwayatKonversi />} />
      <Route path="/konversi-sks/riwayat/:id" handle="Detail konversi SKS" element={<DetailKonversi />} />
      <Route path="/dokumen-magang/:tab?" handle="Dokumen magang" element={<DokumenMagang />} />
      <Route path="/riwayat-magang" handle="Riwayat magang" element={<RiwayatMagang />} />
    </Route>
    <Route id="admin" handle="Admin" element={<AdminShell />}>
      <Route path="/admin" handle="Dashboard" element={<DashboardAdmin />} />
      <Route path="/admin/rekomendasi" handle="Pengajuan surat rekomendasi" element={<DaftarRekomendasi />} />
      <Route path="/admin/rekomendasi/:id" handle="Detail surat rekomendasi" element={<DetailRekomendasiAdmin />} />
      <Route path="/admin/konversi" handle="Penerimaan konversi SKS" element={<DaftarKonversi />} />
      <Route path="/admin/konversi/:id" handle="Detail konversi SKS" element={<DetailKonversiAdmin />} />
      <Route path="/admin/konversi/:id/pemetaan" handle="Pemetaan mata kuliah" element={<PemetaanKonversi />} />
      <Route path="/admin/penugasan" handle="Penugasan dosen" element={<DaftarPenugasan />} />
      <Route path="/admin/penugasan/:id" handle="Detail penugasan dosen" element={<DetailPenugasan />} />
      <Route path="/admin/akun" handle="Manajemen akun" element={<Akun />} />
      <Route path="/admin/monitoring" handle="Monitoring magang" element={<DaftarMonitoring />} />
      <Route path="/admin/monitoring/:id" handle="Detail monitoring magang" element={<DetailMonitoring />} />
      <Route path="/admin/mahasiswa/:id" handle="Data mahasiswa" element={<DetailMahasiswa />} />
      <Route path="/admin/periode" handle="Informasi periode" element={<DaftarPeriode />} />
      <Route path="/admin/periode/baru" handle="Tambah periode" element={<FormPeriode />} />
      <Route path="/admin/periode/:id" handle="Detail periode" element={<DetailPeriode />} />
      <Route path="/admin/periode/:id/ubah" handle="Ubah periode" element={<FormPeriode />} />
      <Route path="/admin/mata-kuliah" handle="Mata kuliah" element={<MataKuliah />} />
      <Route path="/admin/notifikasi-email" handle="Notifikasi email" element={<NotifikasiEmail />} />
      <Route path="/admin/profil" handle="Profil" element={<ProfilAdmin />} />
      <Route path="/admin/kategori-perusahaan" handle="Kategori perusahaan" element={<KategoriPerusahaan />} />
      <Route path="/admin/template-surat" handle="Templat surat" element={<TemplateSurat />} />
    </Route>
    <Route id="dosen" handle="Dosen Pendamping" element={<DosenShell />}>
      <Route path="/dosen" handle="Dashboard" element={<DashboardDosen />} />
      <Route path="/dosen/bimbingan" handle="Mahasiswa bimbingan" element={<DaftarBimbingan />} />
      <Route path="/dosen/bimbingan/:id" handle="Detail mahasiswa bimbingan" element={<DetailBimbingan />} />
      <Route path="/dosen/monitoring" handle="Monitoring magang" element={<MonitoringDosen />} />
      <Route path="/dosen/monitoring/:id/:jenis" handle="Pemeriksaan dokumen" element={<DetailDokumen />} />
      <Route path="/dosen/riwayat" handle="Riwayat monitoring" element={<RiwayatMonitoring />} />
      <Route path="/dosen/profil" handle="Profil" element={<ProfilDosen />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </>
);

function tujuanPeran(dari, peran) {
  const tujuan = tujuanInternal(dari);
  return tujuan && matchRoutes(rute, tujuan)?.some(({ route }) => route.id === peran) ? tujuan : null;
}

export default function App() {
  const lokasi = useLocation();
  const halaman = useRoutes(rute);
  const judul = matchRoutes(rute, lokasi).map(({ route }) => route.handle).filter(Boolean).reverse().join(' · ');
  useEffect(() => {
    document.title = judul ? `${judul} · SIGMA UG` : 'SIGMA UG';
  }, [judul]);
  return <><Pemberitahuan />{halaman}</>;
}
