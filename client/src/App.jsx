import { lazy, Suspense, useEffect } from 'react';
import { createRoutesFromElements, matchRoutes, Navigate, Route, useLocation, useRoutes } from 'react-router-dom';
import { tujuanInternal } from './auth/tujuan';
import Muat from './components/Muat.jsx';
import Pemberitahuan from './components/Pemberitahuan.jsx';

function GagalMemuat() {
  return (
    <section className="rute-gagal" role="alert">
      <h1 className="judul">Halaman belum bisa dibuka</h1>
      <p className="sub">Periksa koneksi Anda, lalu coba lagi.</p>
      <button type="button" className="btn isi" onClick={() => window.location.reload()}>Muat ulang halaman</button>
    </section>
  );
}

function halaman(muat, nama = 'default') {
  return lazy(() => muat().then(
    modul => ({ default: modul[nama] }),
    () => ({ default: GagalMemuat }),
  ));
}

const Landing = halaman(() => import('./pages/Landing.jsx'));
const akun = () => import('./auth/Auth.jsx');
const Masuk = halaman(akun, 'Masuk');
const Daftar = halaman(akun, 'Daftar');
const LupaPassword = halaman(akun, 'LupaPassword');
const AturUlangPassword = halaman(akun, 'AturUlangPassword');
const ArahPeran = halaman(akun, 'ArahPeran');

const MahasiswaShell = halaman(() => import('./mahasiswa/MahasiswaShell.jsx'));
const Dashboard = halaman(() => import('./mahasiswa/Dashboard.jsx'));
const Profile = halaman(() => import('./mahasiswa/Profile.jsx'));
const AjukanRekomendasi = halaman(() => import('./mahasiswa/SuratRekomendasi.jsx'), 'AjukanRekomendasi');
const riwayatSurat = () => import('./mahasiswa/RiwayatRekomendasi.jsx');
const RiwayatRekomendasi = halaman(riwayatSurat, 'RiwayatRekomendasi');
const DetailRekomendasi = halaman(riwayatSurat, 'DetailRekomendasi');
const konversi = () => import('./mahasiswa/KonversiSks.jsx');
const KonversiSks = halaman(konversi);
const AjukanKonversi = halaman(konversi, 'AjukanKonversi');
const DetailKonversi = halaman(konversi, 'DetailKonversi');
const LaporMandiri = halaman(konversi, 'LaporMandiri');
const RiwayatKonversi = halaman(konversi, 'RiwayatKonversi');
const DokumenMagang = halaman(() => import('./mahasiswa/DokumenMagang.jsx'));
const RiwayatMagang = halaman(() => import('./mahasiswa/RiwayatMagang.jsx'));

const AdminShell = halaman(() => import('./admin/AdminShell.jsx'));
const DashboardAdmin = halaman(() => import('./admin/Dashboard.jsx'));
const rekomendasi = () => import('./admin/Rekomendasi.jsx');
const DaftarRekomendasi = halaman(rekomendasi, 'DaftarRekomendasi');
const DetailRekomendasiAdmin = halaman(rekomendasi, 'DetailRekomendasiAdmin');
const konversiAdmin = () => import('./admin/Konversi.jsx');
const DaftarKonversi = halaman(konversiAdmin, 'DaftarKonversi');
const DetailKonversiAdmin = halaman(konversiAdmin, 'DetailKonversiAdmin');
const PemetaanKonversi = halaman(konversiAdmin, 'PemetaanKonversi');
const penugasan = () => import('./admin/Penugasan.jsx');
const DaftarPenugasan = halaman(penugasan, 'DaftarPenugasan');
const DetailPenugasan = halaman(penugasan, 'DetailPenugasan');
const DetailMahasiswa = halaman(() => import('./admin/DataMahasiswa.jsx'), 'DetailMahasiswa');
const periode = () => import('./admin/Periode.jsx');
const DaftarPeriode = halaman(periode, 'DaftarPeriode');
const DetailPeriode = halaman(periode, 'DetailPeriode');
const FormPeriode = halaman(periode, 'FormPeriode');
const monitoring = () => import('./admin/Monitoring.jsx');
const DaftarMonitoring = halaman(monitoring, 'DaftarMonitoring');
const DetailMonitoring = halaman(monitoring, 'DetailMonitoring');
const Akun = halaman(() => import('./admin/Akun.jsx'));
const MataKuliah = halaman(() => import('./admin/MataKuliah.jsx'));
const NotifikasiEmail = halaman(() => import('./admin/NotifikasiEmail.jsx'));
const ProfilAdmin = halaman(() => import('./admin/Profil.jsx'));
const KategoriPerusahaan = halaman(() => import('./admin/KategoriPerusahaan.jsx'));
const TemplateSurat = halaman(() => import('./admin/TemplateSurat.jsx'));

const DosenShell = halaman(() => import('./dosen/DosenShell.jsx'));
const bimbingan = () => import('./dosen/Bimbingan.jsx');
const DashboardDosen = halaman(bimbingan, 'DashboardDosen');
const DaftarBimbingan = halaman(bimbingan, 'DaftarBimbingan');
const DetailBimbingan = halaman(bimbingan, 'DetailBimbingan');
const DetailDokumen = halaman(() => import('./dosen/DetailDokumen.jsx'));
const monitoringDosen = () => import('./dosen/Monitoring.jsx');
const MonitoringDosen = halaman(monitoringDosen, 'DaftarMonitoring');
const RiwayatMonitoring = halaman(monitoringDosen, 'RiwayatMonitoring');
const ProfilDosen = halaman(() => import('./dosen/Profil.jsx'));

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
  const isi = useRoutes(rute);
  const cocok = matchRoutes(rute, lokasi);
  const judul = cocok.map(({ route }) => route.handle).filter(Boolean).reverse().join(' · ');
  useEffect(() => {
    document.title = judul ? `${judul} · SIGMA UG` : 'SIGMA UG';
  }, [judul]);
  return (
    <>
      <Pemberitahuan />
      <Suspense key={cocok[0].route.id} fallback={<Muat penuh />}>{isi}</Suspense>
    </>
  );
}
