import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
// PERAN: ADMIN PRODI — konversi SKS (FR-06, FR-07, FR-08).
// Alur: periksa berkas (diajukan → ditinjau) → pemetaan mata kuliah dan SKS → "Setujui Konversi" menerbitkan surat konversi (→ diterbitkan).
// Dosen pendamping ditetapkan terpisah di Penugasan Dosen (admin/Penugasan.jsx).
import { useState } from 'react';
import EditorPemetaan from './PemetaanKonversi.jsx';
import './konversi.css';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, unduhBerkas, useAksi, useApi } from '../api';
import Badge from '../components/Badge.jsx';
import Dialog from '../components/Dialog.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import DaftarPratinjau from '../components/Pratinjau.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { tanggalAngka, tanggalPanjang } from '../format';

const FILTER = [['semua', 'Semua Status'], ['diajukan', 'Menunggu Pemeriksaan'], ['ditinjau', 'Pemetaan'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak']];
const LABEL = { diajukan: 'Menunggu Pemeriksaan', ditinjau: 'Pemetaan', diproses: 'Pemetaan', diterbitkan: 'Disetujui', selesai: 'Disetujui' };
const BADGE = { diproses: 'ditinjau', diterbitkan: 'disetujui', selesai: 'disetujui' };
const Status = ({ nilai }) => <Badge nilai={BADGE[nilai] ?? nilai} label={LABEL[nilai]} />;

function Ringkasan() {
  const { data: r } = useApi('/admin/konversi/ringkasan');
  const kartu = [['Total Pengajuan', r?.total], ['Menunggu Pemeriksaan', r?.menunggu], ['Tahap Pemetaan', r?.pemetaan], ['Disetujui', r?.disetujui], ['Ditolak', r?.ditolak]];
  return (
    <section className="stat-admin">
      {kartu.map(([label, angka]) => <div key={label} className="stat-kartu"><span className="angka">{angka ?? '–'}</span><span>{label}</span></div>)}
    </section>
  );
}

export function DaftarKonversi() {
  const [params, setParams] = useSearchParams();
  const status = FILTER.some(([k]) => k === params.get('status')) ? params.get('status') : 'semua';
  const [cari, setCari] = useState('');
  const { data, error } = useApi(`/admin/konversi?status=${status}&q=${encodeURIComponent(cari)}`);

  return (
    <div className="halaman admin-lebar">
      <header className="halaman-kepala masuk">
        <div>
          <h1 className="judul">Penerimaan Konversi SKS</h1>
          <p className="sub">Periksa berkas penerimaan dan silabus, petakan mata kuliah, lalu setujui konversi.</p>
        </div>
        <div className="aksi-keputusan" style={{ marginTop: 0 }}>
          <Link to="/admin/mata-kuliah" className="btn garis kecil">Mata Kuliah</Link>
          <Link to="/admin/template-surat?jenis=konversi" className="btn garis kecil">Template Surat</Link>
        </div>
      </header>
      <Ringkasan />
      <section className="kartu">
        <div className="alat-tabel">
          <input type="search" placeholder="Cari nama, NPM, atau perusahaan…" aria-label="Cari pengajuan" value={cari} onChange={(e) => setCari(e.target.value)} />
          <select aria-label="Status pengajuan" value={status} onChange={(e) => setParams({ status: e.target.value })}>
            {FILTER.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        {error ? <p className="pesan galat" role="alert">{error.message}</p> : !data ? <Muat /> : data.length === 0 ? (
          <p className="kosong">Tidak ada pengajuan konversi yang cocok.</p>
        ) : (
          <Tabel>
            <table>
              <thead><tr><th>No</th><th>Nama Mahasiswa</th><th>NPM</th><th>Perusahaan</th><th>Tanggal Pengajuan</th><th>Status</th><th><span className="sr">Aksi</span></th></tr></thead>
              <tbody>
                {data.map((k, i) => (
                  <tr key={k.id}>
                    <td>{i + 1}</td><td>{k.mahasiswa.nama}</td><td>{k.mahasiswa.npm}</td>
                    <td>{k.nama_perusahaan}</td>
                    <td>{tanggalAngka(k.diajukan_pada)}</td>
                    <td><Status nilai={k.status} /></td>
                    <td><Link className="btn garis kecil" to={`/admin/konversi/${k.id}`}>{k.status === 'diajukan' ? 'Periksa' : 'Detail'}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tabel>
        )}
      </section>
    </div>
  );
}

// Kartu "Kuota Konversi Magang": berapa konversi yang sudah disetujui dari batas dua kali (BR-03).
function Kuota({ kuota }) {
  const sisa = Math.max(0, kuota.batas - kuota.disetujui);
  return (
    <section className="kartu kuota">
      <h2>Kuota Konversi Magang</h2>
      <p className="isi">Konversi disetujui: <strong>{kuota.disetujui} dari {kuota.batas}</strong> · Sisa kuota: <strong>{sisa}</strong></p>
      <div className="progres" role="progressbar" aria-valuenow={kuota.disetujui} aria-valuemax={kuota.batas}><span style={{ width: `${Math.min(100, (kuota.disetujui / kuota.batas) * 100)}%` }} /></div>
    </section>
  );
}

const InfoMahasiswa = ({ k }) => (
  <section className="kartu">
    <h2>Informasi Mahasiswa</h2>
    <dl className="kv-polos">
      <div><dt>Nama</dt><dd>{k.mahasiswa.nama}</dd></div>
      <div><dt>NPM</dt><dd>{k.mahasiswa.npm}</dd></div>
      <div><dt>Program Studi</dt><dd>Sistem Informasi</dd></div>
      <div><dt>Fakultas</dt><dd>FIKTI</dd></div>
      <div><dt>Semester</dt><dd>{k.mahasiswa.semester}</dd></div>
      <div><dt>No. Telepon</dt><dd>{k.mahasiswa.no_telepon}</dd></div>
      <div className="lebar"><dt>Email</dt><dd>{k.mahasiswa.email}</dd></div>
    </dl>
  </section>
);

const InfoPerusahaan = ({ k }) => (
  <section className="kartu">
    <h2>Informasi Perusahaan</h2>
    <dl className="kv-polos">
      <div><dt>Perusahaan</dt><dd>{k.nama_perusahaan}</dd></div>
      <div><dt>Posisi / divisi</dt><dd>{k.posisi}</dd></div>
      <div><dt>Tahun Akademik</dt><dd>{k.tahun_akademik ?? '–'}</dd></div>
      <div className="lebar"><dt>Periode magang</dt><dd>{tanggalPanjang(k.tgl_mulai)} s.d. {tanggalPanjang(k.tgl_selesai)}</dd></div>
      <div className="lebar"><dt>Alamat</dt><dd>{k.alamat_perusahaan}</dd></div>
    </dl>
  </section>
);

// Satu berkas = satu kartu (desain: "Surat Penerimaan" dan "Silabus Magang" terpisah, masing-masing berlencana Lengkap).
function KartuBerkas({ judul, kunci, berkas, path }) {
  return (
    <section className="kartu">
      <div className="kartu-kepala"><h2>{judul}</h2>{berkas ? <span className="badge hijau">Lengkap</span> : <span className="badge merah">Belum ada</span>}</div>
      <DaftarPratinjau berkas={[{ kunci, label: judul, nama: berkas?.nama, path: berkas ? path : null }]} />
    </section>
  );
}

const TabelMatkul = ({ matkul }) => (
  <Tabel>
    <table>
      <thead><tr><th>No</th><th>Kode</th><th>Mata Kuliah</th><th>SKS Diakui</th><th>Keterangan</th></tr></thead>
      <tbody>
        {matkul.map((x, i) => <tr key={x.id_matkul}><td>{i + 1}</td><td>{x.kode_mk}</td><td>{x.nama_mk}</td><td>{x.sks_diakui}</td><td>{x.keterangan}</td></tr>)}
        <tr><td /><td /><td><strong>Total SKS</strong></td><td><strong>{matkul.reduce((t, x) => t + x.sks_diakui, 0)}</strong></td><td /></tr>
      </tbody>
    </table>
  </Tabel>
);

export function DetailKonversiAdmin() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: k, error, muat } = useApi(`/admin/konversi/${id}`);
  const [alasan, setAlasan] = useState('');
  const [tolak, setTolak] = useState(false);
  const { sibuk, galat, jalan } = useAksi(muat);
  const periksa = (body) => jalan(() => api(`/admin/konversi/${id}/periksa`, { method: 'POST', body }), body.lengkap ? { judul: 'Berkas dinyatakan lengkap', teks: 'Lanjut ke pemetaan mata kuliah.' } : { judul: 'Pengajuan konversi ditolak', teks: 'Alasan penolakan dikirim ke mahasiswa.' });

  if (error) return <p className="sub" role="alert">{error.message}</p>;
  if (!k) return <Muat />;
  const disetujui = ['diterbitkan', 'selesai'].includes(k.status);

  return (
    <div className="halaman admin-lebar">
      <header className="masuk">
        <h1 className="judul">{disetujui ? 'Detail Hasil Konversi' : 'Detail Pemeriksaan Konversi SKS'}</h1>
        <p className="sub">Pengajuan {k.mahasiswa.nama} · {tanggalAngka(k.diajukan_pada)} · {k.nomor}</p>
      </header>
      <Link to="/admin/konversi" className="kembali">← Kembali ke daftar</Link>
      {galat && <p className="banner-galat" role="alert">{galat}</p>}
      {k.status === 'ditolak' && <p className="banner-galat" role="status"><strong>Pengajuan ditolak</strong>{k.alasan_penolakan} Mahasiswa dapat memperbaiki dan mengajukan ulang.</p>}

      <div className="dua-kolom-admin rata">
        <InfoMahasiswa k={k} />
        <InfoPerusahaan k={k} />
      </div>

      {disetujui ? (
        <div className="dua-kolom-admin">
          <section className="kartu">
            <div className="kartu-kepala"><h2>Hasil Pemetaan Mata Kuliah</h2><Status nilai={k.status} /></div>
            <TabelMatkul matkul={k.matkul} />
          </section>
          <div className="kolom-samping">
            <section className="kartu">
              <h2>Status Persetujuan</h2>
              <dl className="kv-polos satu-kolom">
                <div><dt>Tanggal persetujuan</dt><dd>{k.disetujui_pada ? tanggalPanjang(k.disetujui_pada) : '–'}</dd></div>
                <div><dt>Diperiksa oleh</dt><dd>{k.admin_pemeriksa ?? '–'}</dd></div>
                <div><dt>Nomor surat</dt><dd>{k.surat?.nomor_surat ?? '–'}</dd></div>
                <div><dt>Dosen pendamping</dt><dd>{k.dosen?.nama ?? <Link to={`/admin/penugasan/${k.id}`} className="aksi-kecil">Belum ditugaskan — Tugaskan</Link>}</dd></div>
              </dl>
            </section>
            {k.surat && (
              <section className="kartu">
                <h2>Preview Surat Konversi</h2>
                <div className="aksi-keputusan" style={{ marginTop: 0 }}>
                  <TautanBerkas className="btn isi" path={`/admin/konversi/${k.id}/surat`}>Preview Surat</TautanBerkas>
                  <button type="button" className="btn garis" onClick={() => unduhBerkas(`/admin/konversi/${k.id}/surat`, `${k.surat.nomor_surat.replaceAll('/', '-')}.pdf`)}>Unduh</button>
                </div>
              </section>
            )}
            <section className="kartu"><h2>Riwayat Perubahan Status</h2><RiwayatStatus item={k.riwayat.map((x) => ({ judul: { diajukan: 'Pengajuan dikirim mahasiswa', ditinjau: 'Berkas diperiksa', diproses: 'Pemetaan disetujui', diterbitkan: 'Konversi disetujui dan surat diterbitkan', selesai: 'Dokumen akhir disetujui (Magang Selesai)' }[x.status] ?? x.status, pada: x.pada }))} /></section>
          </div>
        </div>
      ) : (
        <>
          <div className="dua-kolom-admin rata">
            <KartuBerkas judul="Surat Penerimaan" kunci="sp" berkas={k.surat_penerimaan} path={`/admin/konversi/${k.id}/surat-penerimaan`} />
            <KartuBerkas judul="Silabus Magang" kunci="sil" berkas={k.silabus} path={`/admin/konversi/${k.id}/silabus`} />
          </div>
          <div className="dua-kolom-admin">
            <section className="kartu">
              <h2>Langkah Berikutnya</h2>
              {k.status === 'diajukan' && (
                <>
                  <p className="isi">Pastikan kedua berkas lengkap dan sesuai. Batas dua kali magang sudah diperiksa saat validasi surat rekomendasi.</p>
                  <div className="aksi-keputusan">
                    <button className="btn isi" disabled={sibuk || !k.surat_penerimaan || !k.silabus} onClick={async () => { if (await periksa({ lengkap: true })) navigate(`/admin/konversi/${id}/pemetaan`); }}>Lanjut ke Pemetaan Mata Kuliah</button>
                    <button className="btn garis bahaya" disabled={sibuk} onClick={() => setTolak(true)}>Tolak</button>
                  </div>
                </>
              )}
              {['ditinjau', 'diproses'].includes(k.status) && (
                <>
                  <p className="isi">Berkas sudah diperiksa. Petakan mata kuliah dan SKS yang diakui, lalu setujui konversi.</p>
                  <Link className="btn isi" style={{ marginTop: 12 }} to={`/admin/konversi/${id}/pemetaan`}>Lanjut ke Pemetaan Mata Kuliah</Link>
                </>
              )}
              {k.status === 'ditolak' && <p className="isi">Pengajuan ini sudah ditolak.</p>}
            </section>
            <Kuota kuota={k.kuota} />
          </div>
        </>
      )}

      {tolak && (
        <Dialog judul="Tolak Konversi" onTutup={() => setTolak(false)}>
          <form className="aksi-form" style={{ marginTop: 0 }} onSubmit={async (e) => { e.preventDefault(); await periksa({ lengkap: false, alasan }); setTolak(false); }}>
            <label>Alasan penolakan *
              <textarea rows={3} required minLength={5} maxLength={500} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="Ditampilkan kepada mahasiswa" />
            </label>
            <div className="dialog-aksi">
              <button className="btn garis" type="button" onClick={() => setTolak(false)}>Batal</button>
              <button className="btn garis bahaya" type="submit" disabled={sibuk}>Tolak Konversi</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

function Kembali({ to, children }) {
  const { state } = useLocation();
  return (
    <Link className="knv-kembali" to={to} state={state}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 12H4m7-7-7 7 7 7" />
      </svg>
      {children}
    </Link>
  );
}

export function PemetaanKonversi() {
  const { id } = useParams();
  const { data: k, error, muat } = useApi(`/admin/konversi/${id}`);
  return (
    <div className="halaman admin-lebar konversi">
      <Kembali to={`/admin/konversi/${id}`}>Kembali ke pemeriksaan</Kembali>
      <header className="knv-kepala">
        <h1>Pemetaan mata kuliah</h1>
        {k && <span>Kuota magang terpakai <strong>{k.kuota.disetujui} dari {k.kuota.batas}</strong></span>}
      </header>
      {error ? (
        <div role="alert" className="banner-galat">{error.message} <button className="btn garis kecil" onClick={muat}>Coba lagi</button></div>
      ) : !k ? <Muat /> : k.status !== 'ditinjau' ? (
        <p className="banner-info">Pemetaan hanya bisa diubah saat pengajuan sedang ditinjau. Kembali ke pemeriksaan untuk melihat status terbaru.</p>
      ) : <EditorPemetaan key={id} pengajuan={k} />}
    </div>
  );
}
