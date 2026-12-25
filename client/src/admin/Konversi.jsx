import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
import { useLayoutEffect, useRef, useState } from 'react';
import EditorPemetaan from './PemetaanKonversi.jsx';
import './konversi.css';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import Badge from '../components/Badge.jsx';
import Dialog from '../components/Dialog.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import DaftarPratinjau from '../components/Pratinjau.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { tanggalAngka, tanggalPanjang } from '../format';

const FILTER = [
  ['semua', 'Semua', 'total'],
  ['diajukan', 'Menunggu pemeriksaan', 'menunggu'],
  ['ditinjau', 'Pemetaan', 'pemetaan'],
  ['disetujui', 'Disetujui', 'disetujui'],
  ['ditolak', 'Ditolak', 'ditolak'],
];
const LABEL = { diajukan: 'Menunggu Pemeriksaan', ditinjau: 'Pemetaan', diproses: 'Pemetaan', diterbitkan: 'Disetujui', selesai: 'Disetujui' };
const BADGE = { diproses: 'ditinjau', diterbitkan: 'disetujui', selesai: 'disetujui' };
const Status = ({ nilai }) => <Badge nilai={BADGE[nilai] ?? nilai} label={LABEL[nilai]} />;

function Ringkasan({ status, pilih }) {
  const { data, error, muat } = useApi('/admin/konversi/ringkasan');
  return (
    <>
      <div className="knv-filter" role="group" aria-label="Filter status konversi">
        {FILTER.map(([nilai, label, jumlah]) => (
          <button key={nilai} aria-pressed={status === nilai} onClick={() => pilih(nilai)}>
            {label} <span>{data?.[jumlah] ?? (error ? '–' : '…')}</span>
          </button>
        ))}
      </div>
      {error && (
        <div className="knv-aksi" role="alert">
          <p className="pesan galat">Jumlah pengajuan per status gagal dimuat. Daftar tetap bisa ditelusuri.</p>
          <button className="btn garis kecil" onClick={muat}>Coba lagi</button>
        </div>
      )}
    </>
  );
}

let posisiDaftar;

export function DaftarKonversi() {
  const [params, setParams] = useSearchParams();
  const { key, state } = useLocation();
  const status = FILTER.some(([nilai]) => nilai === params.get('status')) ? params.get('status') : 'semua';
  const cari = state?.cari ?? '';
  const { data, error, muat } = useApi(`/admin/konversi?status=${status}&q=${encodeURIComponent(cari)}`);
  const pulihkan = useRef(state?.asal ?? key);

  useLayoutEffect(() => {
    if (!data || !pulihkan.current) return;
    if (posisiDaftar?.key === pulihkan.current) {
      const tombol = document.getElementById(posisiDaftar.aksi);
      tombol?.focus({ preventScroll: true });
      window.scrollTo({ top: posisiDaftar.y, behavior: 'instant' });
    }
    pulihkan.current = null;
  }, [data]);

  function saring(nilai, kata) {
    pulihkan.current = null;
    setParams({ status: nilai }, { replace: true, state: { cari: kata } });
  }

  return (
    <div className="halaman admin-lebar konversi">
      <header className="knv-kepala">
        <div>
          <h1>Penerimaan konversi SKS</h1>
          <p className="knv-catatan">Periksa berkas penerimaan dan silabus, petakan mata kuliah, lalu setujui konversi.</p>
        </div>
        <div className="knv-aksi">
          <Link to="/admin/mata-kuliah" className="btn garis">Mata Kuliah</Link>
          <Link to="/admin/template-surat?jenis=konversi" className="btn garis">Templat Surat</Link>
        </div>
      </header>
      <section className="knv-daftar" aria-label="Pengajuan konversi">
        <div className="knv-alat">
          <input type="search" placeholder="Cari nama, NPM, atau perusahaan" aria-label="Cari pengajuan"
            value={cari} onChange={(e) => saring(status, e.target.value)} />
          <span role="status">{error ? 'Gagal memuat' : data ? `${data.length} pengajuan` : 'Mencari…'}</span>
        </div>
        <Ringkasan status={status} pilih={(nilai) => saring(nilai, cari)} />
        {error ? (
          <div className="knv-aksi" role="alert">
            <p className="pesan galat">{error.message}</p>
            <button className="btn garis" onClick={muat}>Muat ulang daftar</button>
          </div>
        ) : !data ? <Muat /> : !data.length ? (
          <div className="knv-aksi">
            {cari || status !== 'semua' ? (
              <>
                <p>Tidak ada pengajuan yang sesuai dengan pencarian dan status ini.</p>
                <button className="btn garis" onClick={() => saring('semua', '')}>Hapus filter</button>
              </>
            ) : <p>Belum ada pengajuan konversi SKS.</p>}
          </div>
        ) : (
          <Tabel>
            <table>
              <thead><tr><th>No</th><th>Mahasiswa</th><th>Perusahaan</th><th>Tanggal pengajuan</th><th>Status</th><th><span className="sr">Aksi</span></th></tr></thead>
              <tbody>
                {data.map((k, i) => {
                  const aksi = k.status === 'diajukan' ? 'Periksa' : 'Detail';
                  return (
                    <tr key={k.id}>
                      <td>{i + 1}</td>
                      <td><strong>{k.mahasiswa.nama}</strong><small>NPM {k.mahasiswa.npm}</small></td>
                      <td>{k.nama_perusahaan}</td>
                      <td>{tanggalAngka(k.diajukan_pada)}</td>
                      <td><Status nilai={k.status} /></td>
                      <td>
                        <Link id={`pengajuan-${k.id}`} className="btn garis" to={`/admin/konversi/${k.id}`}
                          aria-label={`${aksi} pengajuan ${k.mahasiswa.nama}, ${k.mahasiswa.npm}`}
                          state={{ asal: key, status, cari }}
                          onClick={(e) => { posisiDaftar = { key, y: window.scrollY, aksi: e.currentTarget.id }; }}>
                          {aksi}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Tabel>
        )}
      </section>
    </div>
  );
}

const InfoMahasiswa = ({ k }) => (
  <section className="knv-info">
    <h2>Mahasiswa</h2>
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
  <section className="knv-info">
    <h2>Perusahaan</h2>
    <dl className="kv-polos">
      <div><dt>Perusahaan</dt><dd>{k.nama_perusahaan}</dd></div>
      <div><dt>Posisi / divisi</dt><dd>{k.posisi}</dd></div>
      <div><dt>Tahun Akademik</dt><dd>{k.tahun_akademik ?? '–'}</dd></div>
      <div className="lebar"><dt>Periode magang</dt><dd>{tanggalPanjang(k.tgl_mulai)} s.d. {tanggalPanjang(k.tgl_selesai)}</dd></div>
      <div className="lebar"><dt>Alamat</dt><dd>{k.alamat_perusahaan}</dd></div>
    </dl>
  </section>
);

function KartuBerkas({ judul, kunci, berkas, id }) {
  return (
    <section className="knv-panel knv-berkas">
      <div className="knv-judul">
        <h2>{judul}</h2>
        <span className={berkas ? 'badge hijau' : 'badge merah'}>{berkas ? 'Tersedia' : 'Belum ada'}</span>
      </div>
      {berkas && (
        <>
          <p className="knv-catatan">{berkas.nama}</p>
          <DaftarPratinjau ringkas judulPanel="Pratinjau" berkas={[{
            kunci, label: judul, nama: berkas.nama, path: `/admin/konversi/${id}/${kunci}`,
          }]} />
        </>
      )}
    </section>
  );
}

const TabelMatkul = ({ matkul }) => (
  <Tabel>
    <table>
      <thead><tr><th>No</th><th>Kode</th><th>Mata Kuliah</th><th>SKS Diakui</th><th>Keterangan</th></tr></thead>
      <tbody>
        {matkul.map((x, i) => <tr key={x.id_matkul}><td>{i + 1}</td><td>{x.kode_mk}</td><td>{x.nama_mk}</td><td>{x.sks_diakui}</td><td>{x.keterangan}</td></tr>)}
      </tbody>
    </table>
  </Tabel>
);

const RIWAYAT = {
  diajukan: 'Pengajuan dikirim mahasiswa',
  ditinjau: 'Berkas diperiksa',
  diproses: 'Pemetaan disetujui',
  diterbitkan: 'Konversi disetujui dan surat diterbitkan',
  selesai: 'Dokumen akhir disetujui (magang selesai)',
};

function HasilKonversi({ k }) {
  return (
    <div className="knv-ruang">
      <section className="knv-panel">
        <div className="knv-judul">
          <h2>Hasil pemetaan</h2>
          <strong>{k.matkul.reduce((t, m) => t + Number(m.sks_diakui), 0)} SKS</strong>
        </div>
        <TabelMatkul matkul={k.matkul} />
      </section>
      <div className="knv-kolom">
        <section className="knv-panel">
          <h2>Surat konversi</h2>
          <dl className="kv-polos satu-kolom">
            <div><dt>Nomor surat</dt><dd>{k.surat?.nomor_surat ?? '–'}</dd></div>
            <div><dt>Tanggal persetujuan</dt><dd>{k.disetujui_pada ? tanggalPanjang(k.disetujui_pada) : '–'}</dd></div>
            <div><dt>Diperiksa oleh</dt><dd>{k.admin_pemeriksa ?? '–'}</dd></div>
            <div><dt>Dosen pendamping</dt><dd>{k.dosen?.nama ?? <Link to={`/admin/penugasan/${k.id}`}>Belum ditugaskan — Tugaskan</Link>}</dd></div>
          </dl>
          {k.surat && (
            <div className="knv-aksi">
              <TautanBerkas className="btn garis" path={`/admin/konversi/${k.id}/surat`}>Pratinjau surat</TautanBerkas>
              <UnduhBerkas className="btn isi" path={`/admin/konversi/${k.id}/surat`} nama={`${k.surat.nomor_surat.replaceAll('/', '-')}.pdf`} />
            </div>
          )}
        </section>
        <section>
          <h2>Riwayat perubahan status</h2>
          <RiwayatStatus item={k.riwayat.map((x) => ({ judul: RIWAYAT[x.status] ?? x.status, pada: x.pada }))} />
        </section>
      </div>
    </div>
  );
}

function Pemeriksaan({ k, muat }) {
  const navigate = useNavigate();
  const mengirim = useRef(false);
  const { state } = useLocation();
  const [alasan, setAlasan] = useState('');
  const [tolak, setTolak] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const lengkap = k.surat_penerimaan && k.silabus;
  const pemetaan = `/admin/konversi/${k.id}/pemetaan`;

  async function periksa(terima) {
    if (mengirim.current) return;
    mengirim.current = true;
    setSibuk(true);
    setGalat('');
    try {
      await api(`/admin/konversi/${k.id}/periksa`, {
        method: 'POST', body: terima ? { lengkap: true } : { lengkap: false, alasan: alasan.trim() },
      });
      if (terima) navigate(pemetaan, { state });
      else {
        setTolak(false);
        await muat();
      }
    } catch (e) {
      setGalat(e.message);
    } finally {
      mengirim.current = false;
      setSibuk(false);
    }
  }

  return (
    <>
      <div className="knv-pasangan">
        <KartuBerkas judul="Surat penerimaan" kunci="surat-penerimaan" berkas={k.surat_penerimaan} id={k.id} />
        <KartuBerkas judul="Silabus magang" kunci="silabus" berkas={k.silabus} id={k.id} />
      </div>
      <section className="knv-keputusan">
        <div className="knv-kepala">
          <h2>Keputusan pemeriksaan</h2>
          <span>Kuota magang terpakai <strong>{k.kuota.disetujui} dari {k.kuota.batas}</strong> · Sisa {Math.max(0, k.kuota.batas - k.kuota.disetujui)}</span>
        </div>
        {k.status === 'diajukan' && (
          <>
            <p>{lengkap ? 'Pastikan kedua berkas sesuai. Menyatakan berkas lengkap akan mengubah status pengajuan ke tahap pemetaan.'
              : 'Kedua berkas harus tersedia sebelum pengajuan dapat dinyatakan lengkap.'} Batas dua kali magang sudah diperiksa saat validasi surat rekomendasi.</p>
            {galat && !tolak && <p role="alert" className="pesan galat">{galat}</p>}
            <div className="knv-aksi">
              <button className="btn isi" disabled={sibuk || !lengkap} onClick={() => periksa(true)}>
                {sibuk && !tolak ? 'Memproses…' : 'Nyatakan lengkap dan lanjutkan'}
              </button>
              <button className="btn garis bahaya" disabled={sibuk} onClick={() => { setGalat(''); setTolak(true); }}>Tolak</button>
            </div>
          </>
        )}
        {k.status === 'ditinjau' && (
          <>
            <p>Berkas sudah diperiksa. Petakan mata kuliah dan SKS yang diakui sebelum menyetujui konversi.</p>
            <Link className="btn isi" to={pemetaan} state={state}>Lanjutkan pemetaan</Link>
          </>
        )}
        {k.status === 'diproses' && <p role="status">Pemetaan sudah disetujui. Surat sedang diproses.</p>}
        {k.status === 'ditolak' && <p role="status"><strong>Pengajuan ditolak.</strong> {k.alasan_penolakan}</p>}
      </section>
      {tolak && (
        <Dialog judul="Tolak pengajuan konversi?" sibuk={sibuk} onTutup={() => { setTolak(false); setGalat(''); }}>
          <form className="aksi-form" onSubmit={(e) => { e.preventDefault(); periksa(false); }}>
            <strong>{k.mahasiswa.nama} · {k.mahasiswa.npm}</strong>
            <label>Alasan penolakan untuk mahasiswa (5–500 karakter)
              <textarea rows={3} required minLength={5} maxLength={500} value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} />
            </label>
            {galat && <p className="pesan galat" role="alert">{galat}</p>}
            <div className="dialog-aksi">
              <button className="btn garis" type="button" disabled={sibuk} onClick={() => { setTolak(false); setGalat(''); }}>Batal</button>
              <button className="btn garis bahaya" disabled={sibuk || alasan.trim().length < 5}>{sibuk ? 'Memproses…' : 'Tolak Konversi'}</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

export function DetailKonversiAdmin() {
  const { id } = useParams();
  const { data: k, error, muat } = useApi(`/admin/konversi/${id}`);
  const disetujui = k && ['diterbitkan', 'selesai'].includes(k.status);

  return (
    <div className="halaman admin-lebar konversi">
      <Kembali to="/admin/konversi">Kembali ke daftar</Kembali>
      <header className="knv-kepala">
        <h1>{disetujui ? 'Hasil konversi SKS' : 'Pemeriksaan konversi SKS'}</h1>
        {k && <Status nilai={k.status} />}
      </header>
      {error ? (
        <div role="alert" className="banner-galat">{error.message} <button className="btn garis kecil" onClick={muat}>Coba lagi</button></div>
      ) : !k ? <Muat /> : (
        <>
          <div className="knv-identitas">
            <div className="knv-kepala">
              <strong>{k.nomor}</strong>
              <span>Diajukan {tanggalAngka(k.diajukan_pada)}</span>
            </div>
            <div className="knv-pasangan">
              <InfoMahasiswa k={k} />
              <InfoPerusahaan k={k} />
            </div>
          </div>
          {disetujui ? <HasilKonversi k={k} /> : <Pemeriksaan key={k.id} k={k} muat={muat} />}
        </>
      )}
    </div>
  );
}

function Kembali({ to, children }) {
  const { state } = useLocation();
  const tujuan = to === '/admin/konversi' && state?.status ? `${to}?status=${encodeURIComponent(state.status)}` : to;
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [to]);
  return (
    <Link className="knv-kembali" to={tujuan} state={state}>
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
