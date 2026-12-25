import { Link } from 'react-router-dom';
import { useApi } from '../api';
import Muat from '../components/Muat.jsx';
import { GagalMuat, Identitas } from './Tindakan.jsx';
import { rentangOpsional, tanggalAngka, tanggalPanjang } from '../format';
import './dasbor.css';

const TUJUAN = { rekomendasi: 'rekomendasi', konversi: 'konversi', dokumen: 'monitoring' };
const ANTREAN = {
  rekomendasi: { label: 'Surat rekomendasi', to: '/admin/rekomendasi?status=diajukan' },
  konversi: { label: 'Konversi SKS', to: '/admin/konversi?status=diajukan' },
  dokumen: { label: 'Dokumen menunggu pemeriksaan', to: '/admin/monitoring?dokumen=menunggu' },
};

function Ringkasan({ to, angka, children }) {
  return (
    <Link className="dasbor-angka" to={to}>
      <strong>{angka}</strong>
      <span>{children}</span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}

export default function Dashboard() {
  const dasbor = useApi('/admin/dashboard');
  if (dasbor.error) return <GagalMuat judul="Dasbor gagal dimuat." {...dasbor} />;
  if (!dasbor.data) return <Muat />;
  const { ringkasan: r, periode, terbaru } = dasbor.data;
  const tenggat = periode && [
    ['Pengajuan surat rekomendasi', periode.tgl_tutup ? tanggalPanjang(periode.tgl_tutup) : 'Belum ditetapkan', 'kuning'],
    ...(periode.tgl_pengumuman ? [['Pengumuman / konfirmasi penerimaan', tanggalPanjang(periode.tgl_pengumuman), 'kuning']] : []),
    ...(periode.tgl_mulai_pelaksanaan || periode.tgl_selesai_pelaksanaan
      ? [['Pelaksanaan magang', rentangOpsional(periode.tgl_mulai_pelaksanaan, periode.tgl_selesai_pelaksanaan), 'ungu']]
      : []),
    ['Pengajuan konversi SKS', periode.batas_konversi ? tanggalPanjang(periode.batas_konversi) : 'Belum ditetapkan', 'kuning'],
    ['Pengumpulan dokumen akhir', periode.batas_laporan ? tanggalPanjang(periode.batas_laporan) : 'Belum ditetapkan', 'ungu'],
  ];

  return (
    <div className="halaman admin-lebar kerja-admin dasbor-admin">
      <header className="admin-baris">
        <div>
          <h1>Dashboard Admin Prodi</h1>
          <p className="sub">Selamat datang di SIGMA UG. Kelola pengajuan dan pantau seluruh proses administrasi magang mahasiswa.</p>
        </div>
        <Link className="admin-tautan" to="/admin/periode">Informasi periode</Link>
      </header>

      <div className="dasbor-ruang">
        <section>
          <h2>Antrean admin</h2>
          <Ringkasan to={ANTREAN.rekomendasi.to} angka={r.surat_menunggu}>Surat rekomendasi menunggu pemeriksaan</Ringkasan>
          <Ringkasan to={ANTREAN.konversi.to} angka={r.konversi_menunggu}>Konversi SKS menunggu pemeriksaan</Ringkasan>
          <Ringkasan to="/admin/penugasan?tab=belum" angka={r.belum_dosen}>Belum memiliki dosen pendamping</Ringkasan>
        </section>
        <section>
          <h2>Mahasiswa dan pelaksanaan</h2>
          <Ringkasan to="/admin/akun?tab=mahasiswa" angka={r.total_mahasiswa}>Total mahasiswa</Ringkasan>
          <Ringkasan to="/admin/monitoring?magang=berjalan" angka={r.sedang_magang}>Mahasiswa sedang magang</Ringkasan>
          <p className="dasbor-angka"><strong>{r.dokumen_belum_lengkap}</strong><span>Mahasiswa dengan unggahan wajib belum lengkap</span></p>
          <p className="admin-redup">Jumlah ini juga mencakup mahasiswa yang berkasnya sedang diperiksa.</p>
          <Link className="admin-tautan" to="/admin/monitoring?dokumen=belum_lengkap">Lihat status dokumen “Belum Lengkap”</Link>
        </section>
      </div>

      <div className="dasbor-ruang dasbor-bawah">
        <section>
          <h2>Pengajuan Terbaru</h2>
          <p className="admin-redup">Pengajuan berikut menunggu pemeriksaan. Dosen pendamping memeriksa dokumen akhir.</p>
          {terbaru.length === 0 ? <p className="admin-kosong">Belum ada pengajuan yang menunggu pemeriksaan.</p> : (
            <ul className="dasbor-terbaru">
              {terbaru.map((x) => (
                <li key={`${x.jenis}-${x.id}-${x.dokumen}`}>
                  <Link to={`/admin/${TUJUAN[x.jenis]}/${x.id}`}>
                    <Identitas mahasiswa={x} />
                    <div>
                      <p>{x.dokumen}</p>
                      <span className="admin-redup">{tanggalAngka(x.pada)}</span>
                    </div>
                    <span>{x.jenis === 'dokumen' ? 'Pantau' : 'Periksa'} <span aria-hidden="true">→</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <nav aria-label="Antrean per jenis pengajuan" className="admin-aksi">
            {Object.values(ANTREAN).map(({ label, to }) => <Link key={to} className="admin-tautan" to={to}>{label}</Link>)}
          </nav>
        </section>
        <section className="dasbor-periode">
          <h2>Jadwal dan Tenggat Waktu</h2>
          {tenggat ? (
            <>
              <p className="admin-redup">Tahun Akademik {periode.tahun_akademik} · Gelombang {periode.gelombang} · Periode Aktif</p>
              <ol className="tenggat">
                {tenggat.map(([judul, tgl, warna]) => (
                  <li key={judul} className={warna}><strong>{judul}</strong><span>{tgl}</span></li>
                ))}
              </ol>
            </>
          ) : (
            <p className="banner-peringatan"><strong>Belum ada periode magang yang dipublikasikan</strong>Mahasiswa belum bisa mengajukan surat. <Link to="/admin/periode/baru" className="admin-tautan">Buat periode</Link></p>
          )}
        </section>
      </div>
    </div>
  );
}
