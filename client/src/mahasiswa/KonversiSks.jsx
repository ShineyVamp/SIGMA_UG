import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
import { useRef } from 'react';
import TautanBerkas from '../components/Berkas.jsx';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { useApi } from '../api';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import Badge from '../components/Badge.jsx';
import { Kendala } from './Penerimaan.jsx';
import Tabs from '../components/Tabs.jsx';
import Timeline from '../components/Timeline.jsx';
import { rentang, sisaHari, tanggalAngka, tanggalPanjang } from '../format';
import './mahasiswa.css';
import './konversi-sks.css';

export { default as AjukanKonversi } from './AjukanKonversi.jsx';
export { default as LaporMandiri } from './LaporMandiri.jsx';

const langkahKonversi = (ditolak) => [
  { judul: 'Pengajuan dikirim', kunci: 'diajukan' },
  { judul: 'Divalidasi Admin Prodi', kunci: 'ditinjau' },
  { judul: ditolak ? 'Tidak Disetujui' : 'Disetujui', kunci: ditolak ? 'ditolak' : 'diterbitkan' },
];
const SUDAH = { draft: 0, diajukan: 1, ditinjau: 1, diproses: 2, diterbitkan: 3, selesai: 3, ditolak: 2 };
const tanggalStatus = (k, status) => k.riwayat.findLast((r) => r.status === status)?.pada;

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

function UnduhSurat({ k, ringkas = false }) {
  const nomor = k.nomor.replaceAll('/', '-');
  return (
    <UnduhBerkas className={ringkas ? 'btn garis kecil' : 'btn isi'} path={`/mahasiswa/konversi/${k.id}/surat`}
      nama={`Surat Konversi SKS ${nomor}.pdf`} label={k.nomor}>
      {ringkas ? 'Unduh Surat' : 'Unduh Surat Konversi SKS (PDF)'}
    </UnduhBerkas>
  );
}

function PetunjukCetak() {
  return <p className="sks-keterangan">Setelah mengunduh surat konversi, cetak PDF dan bubuhkan tanda tangan basah di luar sistem.</p>;
}

export function RiwayatKonversi() {
  const { data, error, muat, memuat } = useApi('/mahasiswa/konversi');
  if (memuat) return <Muat />;
  if (error) return <Kendala judul="Riwayat pengajuan" pesan={error.message} coba={muat} />;
  return (
    <div className="halaman sks">
      <Kepala judul="Riwayat Pengajuan" sub="Lihat perkembangan konversi SKS, alasan penolakan, surat yang terbit, dan laporan magang mandiri." />
      <section className="sks-riwayat">
        <div className="sks-baris"><h2>Konversi SKS</h2><span className="sks-keterangan">{data.konversi.length} pengajuan</span></div>
        {!data.konversi.length ? <p className="sks-kosong">Belum ada pengajuan konversi.</p> : (
          <Tabel>
            <table aria-label="Pengajuan konversi SKS">
              <thead><tr><th>Perusahaan dan nomor</th><th>Tanggal</th><th>Status</th><th>Disetujui</th><th>Aksi</th></tr></thead>
              <tbody>
                {data.konversi.map((k) => (
                  <tr key={k.id}>
                    <td><strong>{k.nama_perusahaan}</strong><small>{k.nomor}</small></td>
                    <td>{tanggalAngka(tanggalStatus(k, 'diajukan') ?? k.dibuat_pada)}</td>
                    <td><Badge nilai={k.status} label={k.status === 'draft' ? 'Draf' : undefined} /></td>
                    <td>{tanggalStatus(k, 'diterbitkan') ? tanggalAngka(tanggalStatus(k, 'diterbitkan')) : '–'}</td>
                    <td>
                      <div className="sks-aksi">
                        {k.status !== 'draft' && (
                          <Link className="sks-link" to={`/konversi-sks/riwayat/${k.id}`}>{k.status === 'ditolak' ? 'Lihat alasan' : 'Lihat detail'}</Link>
                        )}
                        {['draft', 'ditolak'].includes(k.status) && (
                          <Link className="btn garis kecil" to={`/konversi-sks/ajukan/${k.id}`}>{k.status === 'draft' ? 'Lanjutkan' : 'Perbaiki'}</Link>
                        )}
                        {k.surat_tersedia && <UnduhSurat k={k} ringkas />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tabel>
        )}
        {data.konversi.some((k) => k.surat_tersedia) && <PetunjukCetak />}
      </section>
      <section className="sks-riwayat">
        <div className="sks-baris"><h2>Magang Mandiri (Tanpa Konversi)</h2><span className="sks-keterangan">{data.mandiri.length} laporan</span></div>
        {!data.mandiri.length ? <p className="sks-kosong">Belum ada laporan magang mandiri.</p> : (
          <Tabel>
            <table aria-label="Laporan magang mandiri">
              <thead><tr><th>Perusahaan dan surat rekomendasi</th><th>Posisi</th><th>Periode</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {data.mandiri.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.nama_perusahaan}</strong><small>{m.nomor_rekomendasi}</small></td>
                    <td>{m.posisi}</td>
                    <td>{tanggalAngka(m.tgl_mulai)} – {tanggalAngka(m.tgl_selesai)}</td>
                    <td><Badge nilai={m.status} label={m.status === 'draft' ? 'Draf' : undefined} /></td>
                    <td>
                      <div className="sks-aksi">
                        <Link className="sks-link" to={`/konversi-sks/mandiri/${m.id}`}>{m.status === 'draft' ? 'Lanjutkan' : 'Lihat detail'}</Link>
                        {m.surat_penerimaan && <TautanBerkas className="btn garis kecil" path={`/mahasiswa/penerimaan/${m.id}/surat-penerimaan`}>Lihat Surat</TautanBerkas>}
                      </div>
                    </td>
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

export function DetailKonversi() {
  const { id } = useParams();
  const fokusHasil = useRef(null);
  const { data: k, error, muat, memuat } = useApi(/^[1-9]\d*$/.test(id) ? `/mahasiswa/konversi/${id}` : null);
  if (memuat) return <Muat />;
  if (error || !k || String(k.id) !== id) {
    return <Kendala judul="Detail konversi belum tersedia" pesan={error?.message ?? 'Pengajuan tidak ditemukan.'}
      coba={error && muat} tujuan="/konversi-sks/riwayat" label="Ke riwayat pengajuan" />;
  }
  const ditolak = k.status === 'ditolak';
  const matkul = k.hasil?.matkul ?? [];
  const total = matkul.reduce((jumlah, m) => jumlah + m.sks_diakui, 0);
  const disetujui = ['diterbitkan', 'selesai'].includes(k.status);

  function lihatHasil() {
    fokusHasil.current.focus({ preventScroll: true });
    fokusHasil.current.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  return (
    <div className="halaman sks">
      <Kepala judul="Detail Konversi SKS" sub={`${k.nama_perusahaan} · ${k.nomor}`} />
      <Link className="kembali" to="/konversi-sks/riwayat">← Kembali ke riwayat pengajuan</Link>

      {ditolak && (
        <section className="sks-revisi">
          <h2>Alasan penolakan</h2>
          <p>{k.alasan_penolakan || 'Hubungi Admin Prodi untuk keterangan lebih lanjut.'}</p>
          <Link className="btn garis kecil" to={`/konversi-sks/ajukan/${k.id}`}>Perbaiki dan ajukan ulang</Link>
        </section>
      )}
      {k.status === 'draft' && <div><Link className="btn isi" to={`/konversi-sks/ajukan/${k.id}`}>Lanjutkan draf</Link></div>}
      {k.hasil && (
        <div className="sks-baris sks-jadwal">
          <div>
            <h2>{disetujui ? 'Pengajuan konversi SKS disetujui' : 'Pemetaan konversi sedang diproses'}</h2>
            <strong>{total} SKS</strong> · {matkul.length} mata kuliah
          </div>
          <button className="btn isi kecil" aria-controls="hasil-konversi" onClick={lihatHasil}>Lihat Hasil Konversi</button>
        </div>
      )}

      <div className="sks-rincian">
        <section>
          <div className="sks-baris"><h2>Status pengajuan</h2><Badge nilai={k.status} /></div>
          <p className="sks-keterangan">{k.status === 'draft' ? 'Dibuat' : 'Diajukan'} {tanggalPanjang(tanggalStatus(k, 'diajukan') ?? k.dibuat_pada)}</p>
          <Timeline langkah={langkahKonversi(ditolak)} sudah={SUDAH[k.status]} riwayat={k.riwayat} ditolak={ditolak} />
        </section>
        <section>
          <h2>{k.status === 'draft' ? 'Dokumen draf' : 'Dokumen terkirim'}</h2>
          <ul className="sks-daftar">
            {[['Surat penerimaan perusahaan', k.surat_penerimaan, 'surat-penerimaan'], ['Silabus magang', k.silabus, 'silabus']].map(([label, b, rute]) => (
              <li key={rute} className="sks-baris">
                <div><strong>{label}</strong>{b && <p className="sks-keterangan">{b.nama}</p>}</div>
                {b ? <TautanBerkas className="btn garis kecil" path={`/mahasiswa/konversi/${k.id}/${rute}`}>Lihat PDF<span className="sr"> {label}</span></TautanBerkas> : <span>Belum diunggah</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {(k.hasil || k.surat_tersedia) && (
        <section className="sks-hasil" aria-labelledby="hasil-konversi">
          <div className="sks-baris">
            <h2 tabIndex={-1} ref={fokusHasil} id="hasil-konversi">Hasil Konversi</h2>
            <p>Dosen pendamping · <strong>{k.dosen_pendamping ?? k.hasil?.dosen_pendamping ?? 'Belum ditetapkan'}</strong></p>
          </div>
          {matkul.length > 0 ? (
            <>
              <Tabel className="tabel-hasil">
                <table aria-label="Mata kuliah hasil konversi">
                  <thead><tr><th>No</th><th>Mata kuliah</th><th>Kode</th><th>Semester</th><th>SKS</th></tr></thead>
                  <tbody>
                    {matkul.map((m, i) => (
                      <tr key={m.kode_mk}>
                        <td>{i + 1}</td><td>{m.nama_mk}</td><td>{m.kode_mk}</td><td>{m.semester ?? '–'}</td><td>{m.sks_diakui}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Tabel>
              <div className="sks-baris">
                <strong>Total {total} SKS</strong>
                {matkul.some((m) => m.semester == null) && <span className="sks-keterangan">Tanda “–” berarti semester mata kuliah belum tersedia pada hasil konversi.</span>}
              </div>
            </>
          ) : <p>Rincian mata kuliah belum tersedia.</p>}
          {k.surat_tersedia ? (
            <div className="sks-baris">
              <UnduhSurat k={k} />
              <PetunjukCetak />
            </div>
          ) : <p className="sks-keterangan">Surat konversi belum diterbitkan.</p>}
          <Link className="sks-link" to="/konversi-sks/riwayat">Lihat Riwayat</Link>
        </section>
      )}
    </div>
  );
}
