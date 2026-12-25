import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
// PERAN: MAHASISWA (FR-06, FR-07, FR-08). Pemeriksaan, pemetaan SKS, dan penerbitan surat konversi dikerjakan Admin Prodi (src/admin/).
import TautanBerkas from '../components/Berkas.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { api, unduhBerkas, useApi } from '../api';
import { beritahu } from '../components/Pemberitahuan.jsx';
import Badge from '../components/Badge.jsx';
import Berhasil from '../components/Berhasil.jsx';
import { Kendala } from './Penerimaan.jsx';
export { default as AjukanKonversi } from './AjukanKonversi.jsx';
import Tabs from '../components/Tabs.jsx';
import Timeline from '../components/Timeline.jsx';
import Upload from '../components/Upload.jsx';
import { rentang, sisaHari, tanggalAngka, tanggalPanjang } from '../format';
import './mahasiswa.css';
import './konversi-sks.css';

// Surat sudah dibuat Admin Prodi; mahasiswa cukup mengunduh berkas PDF-nya.
const unduhSurat = (path, nama) => unduhBerkas(path, nama).catch((e) => beritahu({ jenis: 'galat', judul: 'Surat tidak dapat diunduh', teks: e.message }));


// Tiga langkah seperti desain. Persetujuan admin langsung menerbitkan surat konversi, jadi tidak ada langkah terpisah untuk surat.
const langkahKonversi = (ditolak) => [
  { judul: 'Pengajuan dikirim', kunci: 'diajukan' },
  { judul: 'Divalidasi Admin Prodi', kunci: 'ditinjau' },
  { judul: ditolak ? 'Tidak Disetujui' : 'Disetujui', kunci: ditolak ? 'ditolak' : 'diterbitkan' },
];
const SUDAH = { draft: 0, diajukan: 1, ditinjau: 1, diproses: 2, diterbitkan: 3, selesai: 3, ditolak: 2 };
const tanggalStatus = (k, status) => k.riwayat.find((r) => r.status === status)?.pada;

function Kepala({ judul, sub }) {
  return (
    <>
      <header className="masuk">
        <h1 className="judul">{judul}</h1>
        <p className="sub">{sub}</p>
      </header>
      <Tabs items={[['/konversi-sks', 'Pilihan Jalur', true], ['/konversi-sks/riwayat', 'Riwayat Pengajuan']]} />
    </>
  );
}

function useProses() {
  const [galat, setGalat] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  async function jalan(fn) {
    setGalat(null);
    setSibuk(true);
    try {
      return await fn();
    } catch (e) {
      setGalat(e.message);
      return null;
    } finally {
      setSibuk(false);
    }
  }
  return { galat, setGalat, sibuk, jalan };
}

export default function KonversiSks() {
  const { periode, infoPeriode } = useOutletContext();
  const { data, error, muat, memuat } = useApi('/mahasiswa/konversi');
  const jadwal = periode?.jadwal?.find((x) => x.jenis === 'konversi');
  const dibuka = !infoPeriode.pesan && jadwal?.status === 'dibuka';
  const sisa = dibuka ? sisaHari(jadwal.tutup) : 0;
  const batas = infoPeriode.pesan || (!jadwal ? 'Belum diumumkan' : dibuka ? (sisa <= 0 ? 'Ditutup hari ini' : `${sisa} hari lagi`)
    : jadwal.status === 'akan_dibuka' ? `Dibuka ${tanggalPanjang(jadwal.buka)}` : 'Periode ditutup');

  if (memuat) return <Muat />;
  if (error) return <Kendala judul="Penerimaan dan Konversi SKS" pesan={error.message} coba={muat} tujuan="/dashboard" label="Ke Dashboard" />;

  const { konversi, mandiri, siap_diajukan: siap } = data;
  const draf = [
    ...konversi.filter((k) => ['draft', 'ditolak'].includes(k.status)).map((k) => ({ ...k, jalur: 'ajukan' })),
    ...mandiri.filter((n) => n.status === 'draft').map((n) => ({ ...n, jalur: 'mandiri' })),
  ];
  const riwayat = konversi.length > 0 || mandiri.length > 0;

  return (
    <div className="halaman sks">
      <Kepala judul="Penerimaan dan Konversi SKS" sub="Gunakan surat rekomendasi yang sudah terbit untuk mengajukan konversi SKS atau mencatat magang mandiri." />
      <section className="sks-jadwal sks-baris">
        <div>
          <h2>Batas pengajuan konversi SKS</h2>
          <strong role="status">{batas}</strong>
        </div>
        {jadwal && (
          <div>
            <p>Gelombang {periode.gelombang} · {rentang(jadwal.buka, jadwal.tutup)}</p>
            <p>Unggah surat penerimaan dan silabus paling lambat {tanggalPanjang(jadwal.tutup)}.</p>
          </div>
        )}
        {infoPeriode.gagal && <button className="btn garis kecil" onClick={infoPeriode.muat}>Muat ulang jadwal</button>}
      </section>

      <div className="sks-ruang">
        {riwayat && (
          <section className="sks-panduan sks-ringkasan">
            <h2>Status tiap jalur</h2>
            <StatusJalur data={konversi[0]} />
            <StatusJalur data={mandiri[0]} mandiri />
            <Link className="sks-link" to="/konversi-sks/riwayat">Lihat seluruh riwayat</Link>
          </section>
        )}
        <div className="sks-utama">
          {draf.length > 0 && (
            <section>
              <h2>Lanjutkan pengajuan</h2>
              <ul className="sks-daftar">
                {draf.map((d) => (
                  <li className="sks-baris" key={`${d.jalur}-${d.id}`}>
                    <div>
                      <p className="sks-keterangan">{d.jalur === 'mandiri' ? 'Magang mandiri' : 'Konversi SKS'} · {d.nomor ?? d.nomor_rekomendasi}</p>
                      <h3>{d.nama_perusahaan}</h3>
                      <p className="sks-keterangan">
                        Surat penerimaan {d.surat_penerimaan ? 'tersimpan' : 'belum diunggah'}
                        {d.jalur === 'ajukan' && ` · Silabus ${d.silabus ? 'tersimpan' : 'belum diunggah'}`}
                      </p>
                    </div>
                    <div className="sks-aksi">
                      {d.status === 'ditolak' ? <Link className="sks-link" to={`/konversi-sks/riwayat/${d.id}`}>Lihat alasan penolakan</Link> : <Badge nilai="draft" label="Draf" />}
                      <Link className="btn garis kecil" to={`/konversi-sks/${d.jalur}/${d.id}`}>
                        {d.status === 'ditolak' ? 'Perbaiki' : 'Lanjutkan'}<span className="sr"> {d.nama_perusahaan}</span>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2>Pilih jalur magang</h2>
            {siap.length > 0 ? (
              <>
                <p className="sks-keterangan">Pilih satu jalur untuk setiap surat rekomendasi yang sudah terbit.</p>
                {siap.map((p) => (
                  <div key={p.id} className="sks-pilihan">
                    <div><h3>{p.nama_perusahaan}</h3><p className="sks-keterangan">{p.nomor}</p></div>
                    <div className="sks-jalur">
                      <div>
                        <h3>Konversi SKS</h3>
                        <p>Ajukan pengakuan mata kuliah dengan surat penerimaan dan silabus.</p>
                        {dibuka ? <Link className="btn isi" to={`/konversi-sks/ajukan?pengajuan=${p.id}`}>Ajukan Konversi</Link>
                          : <span className="sks-keterangan">{infoPeriode.pesan || 'Tersedia saat periode konversi dibuka.'}</span>}
                      </div>
                      <div>
                        <h3>Magang mandiri</h3>
                        <p>Catat magang tanpa konversi SKS dengan surat penerimaan. Bisa diisi kapan saja.</p>
                        <Link className="btn garis" to={`/konversi-sks/mandiri?pengajuan=${p.id}`}>Lapor tanpa konversi</Link>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="sks-kosong">
                <p>{riwayat ? 'Belum ada surat rekomendasi lain yang bisa digunakan.' : 'Belum ada pengajuan. Mulailah dengan mengajukan surat rekomendasi.'}</p>
                <Link className="sks-link" to="/surat-rekomendasi">Ajukan surat rekomendasi</Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function StatusJalur({ data, mandiri }) {
  return (
    <div className="sks-status">
      <h3>{mandiri ? 'Magang mandiri' : 'Konversi SKS'}</h3>
      {!data ? <p className="sks-keterangan">Belum ada pengajuan.</p> : (
        <>
          <Badge nilai={data.status} label={data.status === 'draft' ? 'Draf' : undefined} />
          <p>{data.nama_perusahaan}</p>
          <p className="sks-keterangan">{mandiri ? data.nomor_rekomendasi : data.nomor}</p>
          <Link className="sks-link" to={`/konversi-sks/${mandiri ? 'mandiri' : 'riwayat'}/${data.id}`}>{mandiri ? 'Lihat laporan' : 'Lihat detail konversi'}</Link>
        </>
      )}
    </div>
  );
}

// ---------- Lapor Magang Mandiri Tanpa Konversi (UC-11) ----------
export function LaporMandiri() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: daftar } = useApi('/mahasiswa/konversi');
  const formRef = useRef(null);
  const [n, setN] = useState(null);
  const [form, setForm] = useState({ posisi: '', tgl_mulai: '', tgl_selesai: '' });
  const [yakin, setYakin] = useState(false);
  const [confirmHapus, setConfirmHapus] = useState(false);
  const [berhasil, setBerhasil] = useState(false);
  const { galat, setGalat, sibuk, jalan } = useProses();

  useEffect(() => {
    if (!id) return;
    api(`/mahasiswa/penerimaan/${id}`).then((x) => {
      setN(x);
      setForm({ posisi: x.posisi, tgl_mulai: x.tgl_mulai, tgl_selesai: x.tgl_selesai });
    }, (e) => setGalat(e.message));
  }, [id, setGalat]);

  const idPengajuan = n?.id_pengajuan ?? Number(params.get('pengajuan'));
  const perusahaan = n?.nama_perusahaan ?? daftar?.siap_diajukan.find((p) => p.id === idPengajuan)?.nama_perusahaan ?? '';
  const ubah = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function simpan() {
    if (!formRef.current.reportValidity()) throw new Error('Lengkapi informasi magang terlebih dahulu.');
    const x = await api(n ? `/mahasiswa/penerimaan/${n.id}` : '/mahasiswa/penerimaan', { method: n ? 'PUT' : 'POST', body: { ...form, id_pengajuan: idPengajuan } });
    setN(x);
    return x;
  }
  const unggah = async (file) => {
    const x = await simpan();
    setN(await api(`/mahasiswa/penerimaan/${x.id}/surat-penerimaan`, { method: 'POST', berkas: file }));
  };

  if (!id && !idPengajuan) return <p className="sub">Pilih surat rekomendasi dari <Link to="/konversi-sks">halaman konversi</Link>.</p>;
  if (id && !n) return galat ? <p className="sub" role="alert">{galat}</p> : <Muat />;

  const terkunci = n && n.status !== 'draft';

  return (
    <div className="halaman" style={{ maxWidth: 980 }}>
      <Kepala judul="Magang Mandiri (Tanpa Konversi SKS)" sub="Laporkan surat penerimaan magang dari perusahaan tanpa mengajukan konversi SKS." />
      <Link to="/konversi-sks/riwayat" className="kembali">← Kembali ke Riwayat</Link>

      {terkunci ? (
        <div className="dua-kolom">
          <section className="kartu masuk">
            <div className="kartu-kepala">
              <h2>Detail Magang Mandiri</h2>
              <Badge nilai={n.status} />
            </div>
            <dl className="kv-grid" style={{ marginTop: 14 }}>
              <div className="kv"><dt>Surat Rekomendasi</dt><dd>{n.nomor_rekomendasi}</dd></div>
              <div className="kv"><dt>Perusahaan</dt><dd>{n.nama_perusahaan}</dd></div>
              <div className="kv"><dt>Posisi / Divisi</dt><dd>{n.posisi}</dd></div>
              <div className="kv"><dt>Periode Magang</dt><dd>{rentang(n.tgl_mulai, n.tgl_selesai)}</dd></div>
            </dl>
            <p className="banner-info" style={{ marginTop: 16 }}>
              <strong>Magang Mandiri Tercatat</strong>
              Penerimaan magang ini telah dicatat pada riwayat magang Anda tanpa pengajuan konversi SKS.
            </p>
          </section>
          <section className="kartu masuk">
            <h2>Surat Penerimaan Perusahaan</h2>
            {n.surat_penerimaan ? (
              <div className="baris-dok" style={{ marginTop: 12 }}>
                <span>{n.surat_penerimaan.nama}</span>
                <TautanBerkas className="btn isi kecil" path={`/mahasiswa/penerimaan/${n.id}/surat-penerimaan`}>Lihat PDF</TautanBerkas>
              </div>
            ) : <p className="kosong">Belum ada berkas.</p>}
          </section>
        </div>
      ) : (
        <div className="dua-kolom">
          <form ref={formRef} className="kartu" onSubmit={(e) => { e.preventDefault(); jalan(async () => { await simpan(); beritahu({ judul: 'Draft tersimpan', teks: 'Anda dapat melanjutkannya kapan saja.' }); navigate('/konversi-sks'); }); }}>
            <h2>Informasi Magang Mandiri</h2>
            <div className="grid-form">
              <label>Nama Perusahaan<input readOnly value={perusahaan} /></label>
              <label>Posisi / Divisi Magang *<input required maxLength={100} value={form.posisi} onChange={ubah('posisi')} /></label>
              <label>Tanggal Mulai Magang *<input type="date" required value={form.tgl_mulai} onChange={ubah('tgl_mulai')} /></label>
              <label>Tanggal Selesai Magang *<input type="date" required min={form.tgl_mulai} value={form.tgl_selesai} onChange={ubah('tgl_selesai')} /></label>
            </div>
            <div className="syarat-dok">
              <div>
                <div className="judul-dok">Unggah Surat Penerimaan (PDF)<span className="pil wajib">Wajib</span></div>
                <Upload label="Surat penerimaan" nonaktif={sibuk} berkas={n?.surat_penerimaan} tautan={n && `/mahasiswa/penerimaan/${n.id}/surat-penerimaan`} onPilih={unggah} />
              </div>
            </div>
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontWeight: 400, color: 'var(--blue-17)', marginTop: 16 }}>
              <input type="checkbox" checked={yakin} onChange={(e) => setYakin(e.target.checked)} style={{ marginTop: 3 }} />
              Saya melaporkan penerimaan magang mandiri tanpa mengajukan konversi SKS untuk surat rekomendasi ini.
            </label>
            {galat && <p className="pesan galat" role="alert" style={{ marginTop: 12 }}>{galat}</p>}
            <div className="baris-aksi">
              <div className="kanan">
                <button type="button" className="btn garis" onClick={() => navigate('/konversi-sks')}>Kembali</button>
                {n && (!confirmHapus
                  ? <button type="button" className="btn garis" style={{ color: 'var(--red-fg)', borderColor: 'var(--red-fg)' }} disabled={sibuk} onClick={() => setConfirmHapus(true)}>Hapus Draft</button>
                  : <button type="button" className="btn garis" style={{ color: 'var(--red-fg)', borderColor: 'var(--red-fg)' }} disabled={sibuk} onClick={() => jalan(async () => { await api(`/mahasiswa/penerimaan/${n.id}`, { method: 'DELETE' }); beritahu({ judul: 'Draft dihapus', teks: 'Anda dapat memilih konversi SKS atau mengisi ulang.' }); navigate('/konversi-sks'); })}>Konfirmasi Hapus</button>)}
              </div>
              <div className="kanan">
                <button type="submit" className="btn garis" disabled={sibuk}>Simpan Draft</button>
                <button type="button" className="btn kuning" disabled={!n?.surat_penerimaan || !yakin || sibuk} onClick={() => jalan(async () => { const x = await simpan(); setN(await api(`/mahasiswa/penerimaan/${x.id}/kirim`, { method: 'POST' })); setBerhasil(true); })}>Kirim Laporan</button>
              </div>
            </div>
          </form>

          <section className="kartu">
            <h2>Catatan Magang Mandiri</h2>
            <p className="isi">Pilihan ini untuk mahasiswa yang diterima magang tetapi <strong>tidak mengajukan konversi SKS</strong>. Data tetap tercatat pada riwayat magang untuk penghitungan batas maksimal 2 kali magang.</p>
          </section>
        </div>
      )}

      {berhasil && <Berhasil judul="Magang Mandiri Tercatat" aksi={[{ to: '/dashboard', label: 'Ke Dashboard' }, { to: `/konversi-sks/mandiri/${n.id}`, label: 'Lihat Detail', utama: true }]} />}
    </div>
  );
}

// ---------- Riwayat ----------
export function RiwayatKonversi() {
  const { data, error } = useApi('/mahasiswa/konversi');
  return (
    <div className="halaman">
      <Kepala judul="Riwayat Pengajuan Konversi SKS" sub="Seluruh pengajuan konversi SKS dan laporan magang mandiri Anda." />
      <section className="kartu masuk">
        <h2>Pengajuan Konversi SKS</h2>
        {error ? <p className="pesan galat" role="alert">{error.message}</p> : !data ? <Muat /> : data.konversi.length === 0 ? (
          <p className="kosong">Belum ada pengajuan konversi.</p>
        ) : (
          <Tabel>
            <table>
              <thead><tr><th>Nomor Pengajuan</th><th>Tanggal</th><th>Perusahaan</th><th>Status</th><th>Tgl Persetujuan</th><th>Aksi</th></tr></thead>
              <tbody>
                {data.konversi.map((k) => (
                  <tr key={k.id}>
                    <td>{k.nomor}</td>
                    <td>{tanggalAngka(tanggalStatus(k, 'diajukan') ?? k.dibuat_pada)}</td>
                    <td>{k.nama_perusahaan}</td>
                    <td><Badge nilai={k.status} /></td>
                    <td>{tanggalStatus(k, 'diterbitkan') ? tanggalAngka(tanggalStatus(k, 'diterbitkan')) : '–'}</td>
                    <td className="td-aksi">
                      {['draft', 'ditolak'].includes(k.status)
                        ? <Link className="btn kuning kecil" to={`/konversi-sks/ajukan/${k.id}`}>{k.status === 'draft' ? 'Lanjutkan' : 'Perbaiki'}</Link>
                        : <Link className="btn garis kecil" to={`/konversi-sks/riwayat/${k.id}`}>Lihat Detail</Link>}
                      {k.surat_tersedia && <button type="button" className="btn isi kecil" onClick={() => unduhSurat(`/mahasiswa/konversi/${k.id}/surat`, `Surat Konversi SKS ${k.nomor ?? k.id}.pdf`)}>Unduh Surat</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tabel>
        )}
      </section>

      {data?.mandiri?.length > 0 && (
        <section className="kartu masuk">
          <h2>Magang Mandiri (Tanpa Konversi)</h2>
          <Tabel>
            <table>
              <thead><tr><th>Surat Rekomendasi</th><th>Perusahaan</th><th>Posisi</th><th>Periode</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {data.mandiri.map((m) => (
                  <tr key={m.id}>
                    <td>{m.nomor_rekomendasi}</td>
                    <td>{m.nama_perusahaan}</td>
                    <td>{m.posisi}</td>
                    <td>{tanggalAngka(m.tgl_mulai)} – {tanggalAngka(m.tgl_selesai)}</td>
                    <td><Badge nilai={m.status} /></td>
                    <td className="td-aksi">
                      <Link className={`btn kecil ${m.status === 'draft' ? 'kuning' : 'garis'}`} to={`/konversi-sks/mandiri/${m.id}`}>{m.status === 'draft' ? 'Lanjutkan' : 'Lihat Detail'}</Link>
                      {m.surat_penerimaan && <TautanBerkas className="btn isi kecil" path={`/mahasiswa/penerimaan/${m.id}/surat-penerimaan`}>Lihat Surat</TautanBerkas>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tabel>
        </section>
      )}
    </div>
  );
}

export function DetailKonversi() {
  const { id } = useParams();
  const { me } = useOutletContext();
  const { data: k, error } = useApi(`/mahasiswa/konversi/${id}`);
  if (error) return <p className="sub" role="alert">{error.message}</p>;
  if (!k) return <Muat />;
  const total = k.hasil?.matkul.reduce((t, m) => t + m.sks_diakui, 0);

  return (
    <div className="halaman">
      <Kepala judul="Riwayat Pengajuan Konversi SKS" sub="Seluruh pengajuan konversi SKS Anda." />
      <Link to="/konversi-sks/riwayat" className="kembali">← Kembali</Link>

      {k.status === 'ditolak' && (
        <p className="banner-galat" role="status">
          <strong>Pengajuan konversi SKS ditolak</strong>{k.alasan_penolakan ?? 'Hubungi Admin Prodi untuk keterangan lebih lanjut.'}
          <br /><Link to={`/konversi-sks/ajukan/${k.id}`} style={{ fontWeight: 600, textDecoration: 'underline' }}>Perbaiki dan ajukan ulang</Link>
        </p>
      )}
      {k.hasil && (
        <p className="banner-ok" role="status"><strong>Pengajuan Konversi SKS Disetujui</strong>Lihat hasil konversi di bawah{k.surat_tersedia ? ' dan unduh surat konversi.' : '.'}<br />
          <button type="button" className="btn kuning kecil" style={{ marginTop: 8 }} onClick={() => document.getElementById('hasil-konversi')?.scrollIntoView({ behavior: 'smooth' })}>Lihat Hasil Konversi</button>
        </p>
      )}

      <section className="kartu masuk">
        <div className="kartu-kepala"><h2>Pengajuan Konversi SKS</h2><Badge nilai={k.status} /></div>
        <dl className="kv-grid" style={{ marginTop: 12 }}>
          <div className="kv"><dt>Nomor pengajuan</dt><dd>{k.nomor}</dd></div>
          <div className="kv"><dt>Perusahaan</dt><dd>{k.nama_perusahaan}</dd></div>
          <div className="kv"><dt>Tanggal pengajuan</dt><dd>{tanggalPanjang(tanggalStatus(k, 'diajukan') ?? k.dibuat_pada)}</dd></div>
        </dl>
      </section>

      <div className="dua-kolom">
        <section className="kartu">
          <h2>Status Pengajuan</h2>
          <Timeline langkah={langkahKonversi(k.status === 'ditolak')} sudah={SUDAH[k.status]} riwayat={k.riwayat} ditolak={k.status === 'ditolak'} alasan={k.alasan_penolakan} />
        </section>
        <section className="kartu">
          <h2>Dokumen Terkirim</h2>
          <ul className="daftar-dok">
            {[['Surat Penerimaan Perusahaan', k.surat_penerimaan, 'surat-penerimaan'], ['Silabus Magang', k.silabus, 'silabus']].map(([label, b, rute]) => (
              <li key={rute}><span>{label}</span>{b ? <TautanBerkas className="aksi-kecil" path={`/mahasiswa/konversi/${k.id}/${rute}`}>Lihat</TautanBerkas> : <span className="badge abu">Belum</span>}</li>
            ))}
          </ul>
        </section>
      </div>

      {k.hasil && (
        <section className="kartu masuk" id="hasil-konversi">
          <h2>Hasil Konversi</h2>
          <dl className="kv-grid"><div className="kv"><dt>Dosen Pendamping</dt><dd>{k.hasil.dosen_pendamping ?? 'Belum ditetapkan'}</dd></div></dl>
          <Tabel className="tabel-hasil" style={{ marginTop: 14 }}>
            <table>
              <thead><tr><th>No</th><th>Kode</th><th>Mata Kuliah</th><th>SKS</th><th>Semester</th></tr></thead>
              <tbody>
                {k.hasil.matkul.map((m, i) => <tr key={m.kode_mk}><td>{i + 1}</td><td>{m.kode_mk}</td><td>{m.nama_mk}</td><td>{m.sks_diakui}</td><td>{me.semester}</td></tr>)}
                <tr className="total"><td /><td>Total</td><td /><td>{total}</td><td /></tr>
              </tbody>
            </table>
          </Tabel>
          <div className="baris-aksi">
            <Link className="btn garis" to="/konversi-sks/riwayat">Lihat Riwayat</Link>
            {k.surat_tersedia
              ? <button type="button" className="btn isi" onClick={() => unduhSurat(`/mahasiswa/konversi/${k.id}/surat`, `Surat Konversi SKS ${k.nomor ?? k.id}.pdf`)}>Unduh Surat Konversi SKS (PDF)</button>
              : <button className="btn isi" disabled>Surat konversi belum diterbitkan</button>}
          </div>
        </section>
      )}
    </div>
  );
}
