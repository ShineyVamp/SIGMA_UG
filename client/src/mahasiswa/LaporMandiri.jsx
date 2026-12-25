import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import TautanBerkas from '../components/Berkas.jsx';
import Dialog from '../components/Dialog.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import { rentang } from '../format';
import { IsianMagang, SumberMagang, usePenerimaan } from './Penerimaan.jsx';

export default function LaporMandiri() {
  return <SumberMagang mandiri Formulir={FormMandiri} />;
}

function FormMandiri(props) {
  const navigate = useNavigate();
  const proses = usePenerimaan(props);
  const { data: n, sibuk, aktif, formRef, galat, setGalat, yakin, setYakin, hapus, setHapus, berhasil } = proses;
  const judul = useRef(null);
  const detail = useRef(null);
  const { hash } = useLocation();
  const terkunci = n && n.status !== 'draft';

  useEffect(() => {
    if (hash === '#detail-mandiri' && terkunci) detail.current?.focus();
    else if (berhasil) judul.current?.focus();
  }, [berhasil, hash, terkunci]);

  function konfirmasi(buka) {
    setGalat('');
    setHapus(buka);
  }

  function hapusDraf() {
    if (!hapus || !n || terkunci) return;
    proses.jalankan('hapus', async () => {
      await api(proses.path, { method: 'DELETE' });
      beritahu({ judul: 'Draf dihapus', teks: 'Surat rekomendasi bisa digunakan kembali.' });
      navigate('/konversi-sks', { replace: true });
    });
  }

  return (
    <div className="halaman sks">
      <div className="sks-baris">
        <Link className="kembali" to="/konversi-sks">← Kembali ke pilihan jalur</Link>
        <Link className="sks-link" to="/konversi-sks/riwayat">Riwayat pengajuan</Link>
      </div>
      <header>
        <h1 tabIndex={-1} ref={judul}>{terkunci ? 'Magang Mandiri Tercatat' : 'Lapor Magang Mandiri'}</h1>
        <p className="sub">Tanpa konversi SKS · Surat rekomendasi {n?.nomor_rekomendasi ?? props.surat?.nomor}</p>
        {berhasil && (
          <div className="sks-aksi">
            <Link className="btn isi" to={`/konversi-sks/mandiri/${n.id}#detail-mandiri`} replace>Lihat detail</Link>
          </div>
        )}
      </header>
      {terkunci ? (
        <div className="sks-ruang">
          <section className="sks-form">
            <h2 ref={detail} id="detail-mandiri" tabIndex={-1}>{n.nama_perusahaan}</h2>
            <dl className="sks-data">
              <div><dt>Posisi atau divisi</dt><dd>{n.posisi}</dd></div>
              <div><dt>Periode magang</dt><dd>{rentang(n.tgl_mulai, n.tgl_selesai)}</dd></div>
              <div><dt>Status</dt><dd>{n.status === 'selesai' ? 'Selesai' : 'Diterima perusahaan'}</dd></div>
            </dl>
            <div className="sks-lampiran">
              <h3>Surat penerimaan perusahaan</h3>
              {n.surat_penerimaan ? (
                <div className="sks-baris">
                  <span>{n.surat_penerimaan.nama}</span>
                  <TautanBerkas className="btn garis kecil" path={`${proses.path}/surat-penerimaan`}>Lihat PDF</TautanBerkas>
                </div>
              ) : <p>Belum ada berkas.</p>}
            </div>
          </section>
          <section className="sks-panduan">
            <h2>Riwayat magang</h2>
            <p role="status">Penerimaan magang Anda telah dicatat tanpa pengajuan konversi SKS.</p>
            <div className="sks-aksi">
              <Link className="btn garis" to="/dashboard">Ke Dashboard</Link>
            </div>
          </section>
        </div>
      ) : (
        <div className="sks-ruang">
          <form ref={formRef} className="sks-form" onSubmit={(e) => { e.preventDefault(); proses.simpanDraf(); }}>
            <IsianMagang proses={proses} />
            <label className="sks-setuju">
              <input type="checkbox" checked={yakin} disabled={sibuk || !n?.surat_penerimaan} onChange={(e) => setYakin(e.target.checked)} />
              Saya melaporkan penerimaan magang mandiri tanpa mengajukan konversi SKS untuk surat rekomendasi ini.
            </label>
            {!n?.surat_penerimaan && <p className="sks-keterangan">Unggah surat penerimaan untuk mengaktifkan pernyataan dan mengirim laporan.</p>}
            {!hapus && galat && <p className="pesan galat" role="alert">{galat}</p>}
            <div className="sks-aksi">
              <button type="submit" className="btn garis" disabled={sibuk}>{aktif === 'simpan' ? 'Menyimpan…' : 'Simpan draf'}</button>
              <button type="button" className="btn isi" disabled={!yakin || !n?.surat_penerimaan || sibuk} onClick={proses.kirim}>
                {aktif === 'kirim' ? 'Mengirim…' : 'Kirim Laporan'}
              </button>
            </div>
          </form>
          <aside className="sks-panduan">
            <h2>Tanpa konversi SKS</h2>
            <p>Laporan ini mencatat penerimaan magang dalam riwayat Anda dan ikut dihitung dalam batas maksimal dua kali magang.</p>
            <p>Satu surat rekomendasi hanya bisa dipakai untuk satu jalur. Selama masih berupa draf, Anda dapat menghapus laporan untuk memilih konversi SKS.</p>
            {n && <button type="button" className="btn garis bahaya kecil" disabled={sibuk} onClick={() => konfirmasi(true)}>Hapus draf</button>}
          </aside>
        </div>
      )}
      {hapus && n && !terkunci && (
        <Dialog judul="Hapus draf magang mandiri?" onTutup={() => konfirmasi(false)} sibuk={sibuk}>
          <p className="isi"><strong>{n.nama_perusahaan}</strong> · {n.nomor_rekomendasi}</p>
          <p className="isi">Data draf{n.surat_penerimaan && ' dan PDF yang diunggah'} akan dihapus. Surat rekomendasi bisa digunakan kembali.</p>
          {galat && <p role="alert" className="pesan galat">{galat}</p>}
          <div className="dialog-aksi">
            <button className="btn garis" disabled={sibuk} onClick={() => konfirmasi(false)}>Batal</button>
            <button className="btn garis bahaya" disabled={sibuk} onClick={hapusDraf}>{sibuk ? 'Menghapus…' : 'Hapus draf'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
