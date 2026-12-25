import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApi } from '../api';
import Steps from '../components/Steps.jsx';
import Upload from '../components/Upload.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import { rentang } from '../format';
import { SumberMagang, IsianMagang, usePenerimaan } from './Penerimaan.jsx';

const JUDUL = ['Surat Penerimaan Perusahaan', 'Silabus Magang', 'Konfirmasi Pengajuan'];
const SILABUS = 'Form_Magang_Mitra_2026.docx';

export default function AjukanKonversi() {
  return <SumberMagang Formulir={FormKonversi} />;
}

function FormKonversi(props) {
  const { me } = useOutletContext();
  const proses = usePenerimaan(props);
  const { data: k, aktif, sibuk, galat, formRef, yakin, setYakin, setGalat, berhasil } = proses;
  const [tahap, setTahap] = useState(0);
  const judul = useRef(null);

  useEffect(() => {
    judul.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [tahap, berhasil]);

  function pindah(tujuan) {
    setYakin(false);
    setGalat('');
    setTahap(tujuan);
  }

  function keSilabus(e) {
    e.preventDefault();
    if (!k?.surat_penerimaan) return;
    proses.jalankan('lanjut', async () => {
      await proses.simpan();
      pindah(1);
    });
  }

  if (berhasil) {
    return (
      <div className="halaman sks">
        <h1 tabIndex={-1} ref={judul}>Pengajuan Berhasil Dikirim</h1>
        <p>{k.nomor} · {k.nama_perusahaan}. Admin Prodi akan memeriksa data dan kedua dokumen Anda.</p>
        <div className="sks-aksi">
          <Link className="btn isi" to={`/konversi-sks/riwayat/${k.id}`} replace>Lihat Status</Link>
          <Link className="btn garis" to="/dashboard" replace>Ke Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="halaman sks">
      <div className="sks-baris">
        <Link className="kembali" to="/konversi-sks">← Kembali ke pilihan jalur</Link>
        <span className="sks-keterangan">Konversi SKS · {k?.nomor ?? props.surat.nomor}</span>
      </div>
      <Steps langkah={['Surat penerimaan', 'Silabus', 'Konfirmasi']} aktif={tahap} />
      <header>
        <h1 ref={judul} tabIndex={-1}>{JUDUL[tahap]}</h1>
        <p className="sub">{[
          'Surat ini membuktikan bahwa perusahaan menerima Anda untuk magang. Admin Prodi akan memeriksanya.',
          `Lengkapi silabus untuk ${proses.perusahaan}.`,
          'Periksa kembali data dan dokumen sebelum mengirimnya ke Admin Prodi.',
        ][tahap]}</p>
      </header>
      {props.awal?.status === 'ditolak' && (
        <section className="sks-revisi">
          <h2>Alasan penolakan</h2>
          <p>{props.awal.alasan_penolakan || 'Hubungi Admin Prodi untuk keterangan lebih lanjut.'}</p>
          <div className="sks-aksi">
            {tahap !== 0 && <button className="btn garis kecil" disabled={sibuk} onClick={() => pindah(0)}>Periksa surat penerimaan</button>}
            {tahap !== 1 && k.surat_penerimaan && (
              <button className="btn garis kecil" disabled={sibuk} onClick={() => tahap === 0 ? formRef.current.requestSubmit() : pindah(1)}>Periksa silabus</button>
            )}
          </div>
        </section>
      )}
      {tahap === 0 && (
        <div className="sks-ruang">
          <form ref={formRef} className="sks-form" onSubmit={keSilabus}>
            <IsianMagang proses={proses} />
            {galat && <p role="alert" className="pesan galat">{galat}</p>}
            {!k?.surat_penerimaan && <p className="sks-keterangan" id="perlu-surat">Anda bisa menyimpan draf tanpa surat. Unggah PDF untuk melanjutkan ke silabus.</p>}
            <div className="sks-aksi">
              <button type="button" className="btn garis" disabled={sibuk} onClick={proses.simpanDraf}>{aktif === 'simpan' ? 'Menyimpan…' : 'Simpan draf'}</button>
              <button className="btn isi" disabled={!k?.surat_penerimaan || sibuk} aria-describedby={!k?.surat_penerimaan ? 'perlu-surat' : undefined}>{aktif === 'lanjut' ? 'Menyimpan…' : 'Lanjut ke Tahap 2'}</button>
            </div>
          </form>
          <aside className="sks-panduan">
            <h2>Sebelum mengunggah</h2>
            <p>Pastikan perusahaan, posisi, dan periode magang sesuai dengan surat penerimaan.</p>
            <p>Gunakan satu PDF berukuran maksimal 2 MB. Pada tahap selanjutnya Anda perlu melampirkan silabus.</p>
          </aside>
        </div>
      )}

      {tahap === 1 && (
        <div className="sks-ruang">
          <section className="sks-form">
            <FormSilabus />
            <div className="sks-lampiran">
              <h2>Unggah silabus</h2>
              <p>Wajib dalam format PDF, maksimal 2 MB.</p>
              <Upload label="Silabus magang" nonaktif={sibuk} berkas={k.silabus}
                tautan={`${proses.path}/silabus`} onPilih={proses.unggah('silabus')} />
            </div>
            <div className="sks-aksi">
              <button className="btn garis" disabled={sibuk} onClick={() => pindah(0)}>Kembali</button>
              <button className="btn isi" disabled={!k.silabus || sibuk} onClick={() => pindah(2)}>Lanjut ke Tahap 3</button>
            </div>
          </section>
          <aside className="sks-panduan">
            <h2>Isi silabus</h2>
            <p>Jelaskan pekerjaan, tanggung jawab, dan kegiatan selama magang. Pertahankan struktur formulir dari kampus.</p>
            <p>Surat penerimaan sudah tersimpan. Anda dapat melanjutkan draf dari halaman pilihan jalur.</p>
          </aside>
        </div>
      )}

      {tahap === 2 && (
        <div className="sks-ruang">
          <section className="sks-form">
            <h2>Data mahasiswa dan magang</h2>
            <dl className="sks-data">
              <div><dt>Nama lengkap</dt><dd>{me.nama}</dd></div>
              <div><dt>NPM</dt><dd>{me.npm}</dd></div>
              <div><dt>Semester saat ini</dt><dd>{me.semester}</dd></div>
              <div><dt>Perusahaan</dt><dd>{k.nama_perusahaan}</dd></div>
              <div><dt>Posisi atau divisi</dt><dd>{k.posisi}</dd></div>
              <div><dt>Periode magang</dt><dd>{rentang(k.tgl_mulai, k.tgl_selesai)}</dd></div>
            </dl>
            <div className="sks-lampiran">
              <h2>Dokumen pengajuan</h2>
              {[['Surat penerimaan', k.surat_penerimaan, 'surat-penerimaan'], ['Silabus magang', k.silabus, 'silabus']].map(([label, b, rute]) => (
                <div key={rute} className="sks-baris">
                  <div><strong>{label}</strong><p>{b.nama}</p></div>
                  <TautanBerkas className="btn garis kecil" path={`${proses.path}/${rute}`}>Lihat {label.toLowerCase()}</TautanBerkas>
                </div>
              ))}
            </div>
          </section>
          <section className="sks-panduan">
            <h2>Pernyataan</h2>
            <label className="sks-setuju">
              <input type="checkbox" checked={yakin} disabled={sibuk} onChange={(e) => setYakin(e.target.checked)} />
              Saya telah memastikan bahwa data dan dokumen yang dikirim sudah benar.
            </label>
            {galat && <p className="pesan galat" role="alert">{galat}</p>}
            <div className="sks-aksi">
              <button className="btn garis" disabled={sibuk} onClick={() => pindah(1)}>Kembali</button>
              <button className="btn isi" disabled={!yakin || sibuk} onClick={proses.kirim}>{sibuk ? 'Mengirim…' : 'Kirim Pengajuan'}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function FormSilabus() {
  const { data, memuat, error, muat } = useApi('/mahasiswa/konversi');
  return (
    <div>
      <h2>Formulir dari kampus</h2>
      <ol className="sks-langkah">
        <li>Unduh formulir DOCX dan isi sesuai tugas magang.</li>
        <li>Ekspor formulir yang sudah diisi menjadi PDF.</li>
        <li>Unggah PDF maksimal 2 MB di bawah ini.</li>
      </ol>
      <div className="sks-baris">
        <span className="sks-keterangan">{SILABUS}</span>
        {memuat ? <span role="status">Memeriksa formulir…</span> : error ? (
          <button className="btn garis kecil" onClick={muat}>Coba lagi memuat formulir</button>
        ) : data?.template_tersedia ? (
          <UnduhBerkas className="btn garis kecil" path="/mahasiswa/konversi/template-silabus" nama={SILABUS}>Unduh DOCX</UnduhBerkas>
        ) : <span role="status">Formulir belum disediakan prodi.</span>}
      </div>
    </div>
  );
}
