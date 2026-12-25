import { useKembaliDaftar } from '../components/daftar';
import Muat from '../components/Muat.jsx';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Dialog from '../components/Dialog.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import { GagalMuat, Identitas, useTindakan } from './Tindakan.jsx';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import { tanggalAngka } from '../format';

const ya = (v) => (v ? 'Ya' : 'Tidak');

export function DetailMahasiswa() {
  const asal = useLocation().state?.daftar?.pathname;
  const dariSurat = /^\/admin\/rekomendasi\/\d+$/.test(asal);
  const daftar = useKembaliDaftar(dariSurat ? asal : '/admin/akun?tab=mahasiswa');
  const { id } = useParams();
  const detail = useApi(`/admin/mahasiswa/${id}`);
  return (
    <div className="halaman admin-lebar kerja-admin admin-verifikasi">
      <Link {...daftar} className="kembali">← Kembali ke {dariSurat ? 'detail surat rekomendasi' : 'Manajemen Akun'}</Link>
      {detail.error ? <GagalMuat judul="Data mahasiswa gagal dimuat." {...detail} /> : !detail.data ? <Muat /> : (
        <VerifikasiMahasiswa key={id} id={id} m={detail.data} daftar={daftar} muat={detail.muat} />
      )}
    </div>
  );
}

function VerifikasiMahasiswa({ id, m, daftar, muat }) {
  const [catatan, setCatatan] = useState('');
  const [yakinLepas, setYakinLepas] = useState(false);
  const navigate = useNavigate();
  const { aktif, sibuk, galat, jalankan, hapusGalat } = useTindakan();
  const panjang = catatan.trim().length;

  function verifikasi(status) {
    const sesuai = status === 'terverifikasi';
    if (!sesuai && panjang < 5) return;
    jalankan(status, async () => {
      const body = { status, catatan: sesuai ? '' : catatan.trim() };
      await api(`/admin/mahasiswa/${id}/verifikasi`, { method: 'PUT', body });
      setCatatan('');
      beritahu(sesuai
        ? { judul: 'Data diri terverifikasi', teks: 'Pengajuan mahasiswa kini bisa divalidasi.' }
        : { jenis: 'info', judul: 'Ditandai tidak sesuai', teks: 'Catatan dikirim agar mahasiswa memperbaiki data diri.' });
      await muat();
    });
  }

  function lepasNpm() {
    jalankan('lepas', async () => {
      await api(`/admin/mahasiswa/${id}/lepas-npm`, { method: 'POST' });
      navigate(daftar.to, { state: daftar.state, replace: true });
      beritahu({ judul: 'NPM dilepas', teks: 'Akun dinonaktifkan dan data diri dihapus. Pemilik NPM dapat mendaftar ulang.' });
    });
  }

  function tutup() {
    hapusGalat();
    setYakinLepas(false);
  }

  return (
    <>
      <header>
        <h1>{m.nama}</h1>
        <p className="sub">NPM {m.npm} · {m.email}</p>
      </header>

      <section className="kartu">
        <div className="kartu-kepala"><h2>Data diri</h2><Badge nilai={m.status_verifikasi} /></div>
        {m.catatan_verifikasi && <p className="banner-peringatan" style={{ margin: '12px 0' }}>Catatan sebelumnya · {m.catatan_verifikasi}</p>}
        <dl className="kv-grid" style={{ marginTop: 12 }}>
          <div className="kv"><dt>IPK</dt><dd>{m.ipk != null ? Number(m.ipk).toFixed(2) : '–'}</dd></div>
          <div className="kv"><dt>Semester</dt><dd>{m.semester}</dd></div>
          <div className="kv"><dt>Nomor telepon</dt><dd>{m.no_telepon}</dd></div>
          <div className="kv"><dt>Mahasiswa aktif</dt><dd>{ya(m.status_aktif)}</dd></div>
          <div className="kv"><dt>Pernah cuti</dt><dd>{ya(m.status_cuti)}</dd></div>
          <div className="kv"><dt>Memiliki nilai E</dt><dd>{ya(m.ada_nilai_e)}</dd></div>
        </dl>
      </section>

      <section className="kartu">
        <h2>Verifikasi data diri</h2>
        <p className="isi">Cocokkan data dengan sumber akademik resmi. Jika ada perbedaan, jelaskan apa yang perlu diperbaiki mahasiswa.</p>
        <div className="aksi-form">
          <label>Catatan jika tidak sesuai (minimal 5 karakter)
            <textarea rows={3} maxLength={500} disabled={sibuk} value={catatan} aria-describedby="batas-verifikasi"
              onChange={(e) => { setCatatan(e.target.value); hapusGalat(); }} placeholder="Contoh isian — IPK di sistem akademik 3,21. Mohon sesuaikan data Anda." />
          </label>
          <p className="admin-redup" id="batas-verifikasi" role="status">
            {panjang < 5 ? `Tambahkan ${5 - panjang} karakter lagi untuk menandai data tidak sesuai.` : `${panjang}/500 karakter. Catatan dikirim hanya jika data ditandai tidak sesuai.`}
          </p>
          {galat && !yakinLepas && <p className="pesan galat" role="alert">{galat}</p>}
          <div className="admin-aksi">
            <button className="btn isi" disabled={sibuk} onClick={() => verifikasi('terverifikasi')}>
              {aktif === 'terverifikasi' ? 'Memverifikasi…' : 'Data Sesuai, Verifikasi'}
            </button>
            <button className="btn garis" disabled={sibuk || panjang < 5} aria-describedby="batas-verifikasi" onClick={() => verifikasi('tidak_sesuai')}>
              {aktif === 'tidak_sesuai' ? 'Mengirim…' : 'Tandai Tidak Sesuai'}
            </button>
          </div>
        </div>
      </section>

      <section className="kartu">
        <div className="kartu-kepala"><h2>Riwayat magang</h2><span style={{ fontWeight: 700, color: 'var(--violet-24)' }}>{m.riwayat_magang.length} / {m.batas_magang}</span></div>
        {m.riwayat_magang.length === 0 ? <p className="kosong" style={{ marginTop: 8 }}>Belum ada riwayat magang.</p> : (
          <ul className="daftar-dok" style={{ marginTop: 12 }}>
            {m.riwayat_magang.map((r) => (
              <li key={r.id}>
                <span>
                  {r.nama_perusahaan} · {r.tahun}
                  {r.posisi ? ` · ${r.posisi}` : ''}
                  {r.tgl_mulai && r.tgl_selesai ? ` (${tanggalAngka(r.tgl_mulai)} – ${tanggalAngka(r.tgl_selesai)})` : ''}
                </span>
                <span className="td-aksi" style={{ alignItems: 'center' }}>
                  <span className="badge abu">{r.jenis === 'mandiri' ? 'Magang Mandiri' : r.jenis === 'konversi' ? 'Konversi SKS' : 'Diisi mahasiswa'}</span>
                  {r.surat_penerimaan && <TautanBerkas className="aksi-kecil" path={`/admin/mahasiswa/${id}/penerimaan/${r.id_penerimaan}/surat`}>Lihat Surat</TautanBerkas>}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="catatan-kecil">Batas dua kali magang mencakup magang mandiri. Pastikan riwayat sesuai data akademik.</p>
      </section>

      <details className="verifikasi-khusus">
        <summary>Tindakan khusus untuk NPM yang salah terdaftar</summary>
        <p>Gunakan hanya jika akun yang salah mendaftarkan NPM ini. Akun akan dinonaktifkan dan data diri dihapus agar pemilik NPM dapat mendaftar ulang.</p>
        <p>NPM tidak dapat dilepas jika sudah ada pengajuan atau riwayat magang.</p>
        <button className="btn garis bahaya" disabled={sibuk || m.riwayat_magang.length > 0} onClick={() => { hapusGalat(); setYakinLepas(true); }}>Lepas NPM…</button>
      </details>

      {yakinLepas && (
        <Dialog judul="Lepas NPM dari akun ini?" onTutup={tutup} sibuk={sibuk}>
          <Identitas mahasiswa={m} />
          <p>{m.email}</p>
          <p className="isi">Data diri mahasiswa akan dihapus dan akun dinonaktifkan. Pemilik NPM bisa mendaftar ulang. Tindakan ini tidak bisa dibatalkan.</p>
          {galat && <p className="pesan galat" role="alert">{galat}</p>}
          <div className="dialog-aksi">
            <button className="btn garis" disabled={sibuk} onClick={tutup}>Batal</button>
            <button className="btn garis bahaya" disabled={sibuk} onClick={lepasNpm}>{sibuk ? 'Melepas…' : 'Ya, lepas NPM'}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
