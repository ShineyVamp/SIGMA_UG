import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { ATURAN_SANDI, kekuranganSandi } from '../auth/sesi';
import Badge from '../components/Badge.jsx';
import { useDetailDaftar, useFilterDaftar } from '../components/daftar';
import InputSandi from '../components/InputSandi.jsx';
import { NomorTelepon, StatusEmail } from '../components/Kontak.jsx';
import Muat from '../components/Muat.jsx';
import { TabPanel } from '../components/Tabs.jsx';
import { DialogPengaturan } from './Pengaturan.jsx';
import { GagalMuat } from './Tindakan.jsx';

const TAB = [['dosen', 'Dosen'], ['mahasiswa', 'Mahasiswa']];
const AKSI = { aktifkan: 'Aktifkan akun', nonaktifkan: 'Nonaktifkan akun', hapus: 'Hapus akun permanen', verifikasi: 'Kirim ulang verifikasi' };

function TambahDosen({ tutup, selesai }) {
  const [masalah, setMasalah] = useState('');
  const kurang = (sandi) => kekuranganSandi(sandi).join(', ');

  function validasi(form) {
    const sandi = form.elements.password;
    const syarat = kurang(sandi.value);
    setMasalah(syarat);
    if (syarat) sandi.focus();
    return !syarat;
  }

  async function simpan(isi) {
    const body = Object.fromEntries(isi);
    const hasil = await api('/admin/akun/dosen', { method: 'POST', body });
    const pesan = hasil.email_terkirim
      ? `Akun ${body.nama} dibuat. Tautan verifikasi dikirim ke ${body.email}. Sampaikan kata sandi awal secara pribadi.`
      : `Akun ${body.nama} dibuat, tetapi email verifikasi gagal dikirim. Cari ${body.email} dan pilih Kirim ulang verifikasi. Jika masih gagal, hubungi pengelola sistem.`;
    await selesai(pesan, !hasil.email_terkirim);
  }

  return (
    <DialogPengaturan judul="Tambah akun dosen" tombol="Simpan akun" validasi={validasi} simpan={simpan} tutup={tutup} lebar={560}>
      <label>Nama lengkap<input name="nama" required maxLength={60} autoComplete="off" /></label>
      <label>NIDN<input name="nidn" required maxLength={20} pattern="[0-9A-Za-z]{5,20}" aria-describedby="aturan-nidn" /></label>
      <p id="aturan-nidn" className="sub">Gunakan 5–20 huruf atau angka.</p>
      <NomorTelepon autoComplete="off" />
      <label>Email dosen<input name="email" type="email" autoComplete="off" required maxLength={100} /></label>
      <InputSandi name="password" label="Kata sandi awal" required maxLength={72} autoComplete="new-password"
        aria-invalid={!!masalah} onChange={(e) => { if (masalah) setMasalah(kurang(e.target.value)); }}
        petunjuk={masalah ? <span className="pesan galat" role="alert">Sandi masih memerlukan {masalah}.</span> : `Gunakan ${ATURAN_SANDI}.`} />
      <p className="sub">Dosen harus membuka tautan verifikasi di email sebelum masuk. Sampaikan kata sandi awal secara pribadi. Dosen bisa menggantinya melalui Lupa kata sandi.</p>
    </DialogPengaturan>
  );
}

function KonfirmasiAkun({ akun: a, aksi, tutup, selesai }) {
  const mahasiswa = !!a.npm;
  const hapus = aksi === 'hapus';
  const verifikasi = aksi === 'verifikasi';
  const aktifkan = aksi === 'aktifkan';

  async function proses() {
    const path = `/admin/akun/${a.id_user}`;
    if (hapus) {
      const hasil = await api(path, { method: 'DELETE' });
      if (!hasil.auth_dihapus) {
        return selesai(`Data ${a.nama} sudah dihapus dari SIGMA UG. Akun login belum terhapus. Minta pengelola sistem menuntaskan penghapusan akun login dengan menyertakan email ${a.email} dan ID pengguna ${a.id_user}.`, true);
      }
      return selesai(`Akun login dan data ${a.nama} telah dihapus.`);
    }
    if (verifikasi) {
      try {
        await api(`/admin/akun/dosen/${a.id_user}/verifikasi-ulang`, { method: 'POST' });
      } catch (err) {
        if (/SMTP/i.test(err.message)) throw new Error('Verifikasi gagal dikirim. Periksa email dosen, coba lagi atau laporkan alamat tujuan ke pengelola sistem.');
        throw err;
      }
      return selesai(`Tautan verifikasi dikirim ke ${a.email}.`);
    }
    await api(`${path}/aktif`, { method: 'PUT', body: { aktif: aktifkan } });
    return selesai(`Akun ${a.nama} ${aktifkan ? 'diaktifkan' : 'dinonaktifkan'}.`);
  }

  return (
    <DialogPengaturan judul={AKSI[aksi] + '?'} tombol={AKSI[aksi]} bahaya={hapus} tutup={tutup} simpan={proses}>
      <p><strong>{a.nama}</strong> · {mahasiswa ? `NPM ${a.npm}` : `NIDN ${a.nidn}`}<br />{a.email}</p>
      {hapus ? (
        <>
          <p>Akun login dan data {mahasiswa ? 'mahasiswa' : 'dosen'} ini akan dihapus permanen.</p>
          <p>{mahasiswa
            ? 'Data diri, pengajuan surat dan konversi, dokumen, surat yang sudah terbit serta seluruh riwayatnya ikut terhapus.'
            : 'Dosen dengan mahasiswa bimbingan atau riwayat pemeriksaan tidak dapat dihapus.'}</p>
          <p className="banner-peringatan">Tindakan ini tidak dapat dibatalkan. {a.is_aktif ? 'Pilih Nonaktifkan untuk menutup akses sementara.' : 'Akses akun ini sudah dinonaktifkan.'}</p>
        </>
      ) : verifikasi ? <p>Tautan verifikasi baru akan dikirim ke alamat email dosen di atas.</p>
        : aktifkan ? <p>Akses ke SIGMA UG akan dibuka kembali. Pemilik akun tetap perlu memenuhi syarat masuk.</p>
          : <p>Pemilik akun tidak bisa masuk ke SIGMA UG sampai akun diaktifkan kembali. Data dan riwayat tetap tersimpan.</p>}
    </DialogPengaturan>
  );
}

function Bimbingan({ nama }) {
  if (!nama.length) return <p className="sub">Belum ada mahasiswa bimbingan</p>;
  return (
    <details>
      <summary>{nama.length} mahasiswa bimbingan</summary>
      <ul>{nama.map((m, i) => <li key={i}>{m}</li>)}</ul>
    </details>
  );
}

function DaftarAkun({ dosen, beriKabar }) {
  const [{ cari, status }, saring] = useFilterDaftar({ cari: '', status: 'semua' });
  const [dialog, setDialog] = useState(null);
  const path = dosen ? '/admin/akun/dosen' : '/admin/mahasiswa';
  const daftar = useApi(`${path}?q=${encodeURIComponent(cari)}&status=${status}`);
  const detail = useDetailDaftar(daftar.data);
  const buka = (aksi, akun) => setDialog({ aksi, akun });
  const tutup = () => setDialog(null);
  const pilihan = dosen
    ? { aktif: 'Aktif', nonaktif: 'Nonaktif' }
    : { menunggu: 'Menunggu verifikasi', terverifikasi: 'Terverifikasi', tidak_sesuai: 'Tidak sesuai' };

  async function selesai(teks, peringatan) {
    await daftar.muat();
    tutup();
    beriKabar(teks, peringatan);
  }

  return (
    <>
      <div className="atur-filter">
        <label>{dosen ? 'Cari nama, NIDN atau email' : 'Cari nama, NPM atau email'}
          <input type="search" value={cari} onChange={(e) => saring({ cari: e.target.value })} />
        </label>
        <label>{dosen ? 'Status akun' : 'Verifikasi data diri'}
          <select value={status} onChange={(e) => saring({ status: e.target.value })}>
            <option value="semua">Semua status</option>
            {Object.entries(pilihan).map(([nilai, label]) => <option value={nilai} key={nilai}>{label}</option>)}
          </select>
        </label>
        <button className="btn garis" disabled={!cari && status === 'semua'} onClick={() => saring({ cari: '', status: 'semua' })}>Hapus filter</button>
      </div>
      {daftar.error ? <GagalMuat judul="Daftar akun belum bisa dimuat." {...daftar} /> : !daftar.data ? <Muat /> : (
        <section>
          <div className="atur-antara">
            <h2 aria-live="polite">{daftar.data.length} akun {dosen ? 'dosen' : 'mahasiswa'}</h2>
            {dosen && <button className="btn isi" onClick={() => buka('tambah')}>Tambah akun dosen</button>}
          </div>
          {!daftar.data.length && <p className="kosong">{cari || status !== 'semua' ? 'Tidak ada akun yang cocok. Ubah pencarian atau hapus filter.' : 'Belum ada akun.'}</p>}
          <ul className="atur-daftar">
            {daftar.data.map((a) => (
              <li className="atur-baris atur-akun" key={a.id_user}>
                <div>
                  <strong>{a.nama}</strong>
                  <p>{dosen ? `NIDN ${a.nidn}` : `NPM ${a.npm}`}</p>
                  <p>{a.email}</p>
                  {dosen && <Bimbingan nama={a.bimbingan} />}
                </div>
                <div className="atur-status">
                  <span className={`badge ${a.is_aktif ? 'hijau' : 'abu'}`}>{a.is_aktif ? 'Akun aktif' : 'Akun nonaktif'}</span>
                  {dosen ? (
                    a.email_terverifikasi === null
                      ? <span className="badge merah">Akun login tidak ditemukan</span>
                      : <StatusEmail terverifikasi={a.email_terverifikasi} />
                  ) : <span>Data diri <Badge nilai={a.status_verifikasi} /></span>}
                </div>
                <div className="atur-aksi">
                  {!dosen && (
                    <Link className="btn garis" to={`/admin/mahasiswa/${a.id}`} {...detail(`baris-${a.id}`)}>
                      {a.status_verifikasi === 'menunggu' ? 'Verifikasi' : 'Detail'}<span className="sr"> {a.nama}</span>
                    </Link>
                  )}
                  <button className="btn garis" onClick={() => buka(a.is_aktif ? 'nonaktifkan' : 'aktifkan', a)}>
                    {a.is_aktif ? 'Nonaktifkan' : 'Aktifkan'}<span className="sr"> {a.nama}</span>
                  </button>
                  {dosen && a.email_terverifikasi === false && (
                    <button className="btn garis" onClick={() => buka('verifikasi', a)}>Kirim ulang verifikasi<span className="sr"> {a.nama}</span></button>
                  )}
                  <details>
                    <summary>Tindakan lanjutan<span className="sr"> {a.nama}</span></summary>
                    {dosen && a.bimbingan.length > 0
                      ? <p className="sub">Akun ini tidak dapat dihapus karena masih memiliki mahasiswa bimbingan.{a.is_aktif && ' Gunakan Nonaktifkan untuk menutup akses.'}</p>
                      : <button className="btn garis bahaya" onClick={() => buka('hapus', a)}>Hapus akun permanen<span className="sr"> {a.nama}</span></button>}
                  </details>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog?.aksi === 'tambah' ? <TambahDosen tutup={tutup} selesai={selesai} />
        : dialog && <KonfirmasiAkun {...dialog} tutup={tutup} selesai={selesai} />}
    </>
  );
}

export default function Akun() {
  const [params, setParams] = useSearchParams();
  const [peringatan, setPeringatan] = useState([]);
  const [pesan, setPesan] = useState('');
  const kabar = useRef(null);
  const tab = params.get('tab') === 'mahasiswa' ? 'mahasiswa' : 'dosen';

  function beriKabar(teks, masalah) {
    if (masalah) setPeringatan((lama) => [...lama, teks]);
    setPesan(masalah ? '' : teks);
    requestAnimationFrame(() => kabar.current?.focus());
  }

  return (
    <div className="halaman atur admin-lebar">
      <header>
        <h1 className="judul">Manajemen Akun</h1>
        <p className="sub">Kelola akses dosen dan mahasiswa serta status verifikasi data diri.</p>
      </header>
      <div ref={kabar} tabIndex={-1} className="atur-kabar">
        {peringatan.map((teks, i) => (
          <div className="banner-peringatan atur-antara" key={i}>
            <p role="alert">{teks}</p>
            <button className="btn garis" onClick={() => setPeringatan((semua) => semua.filter((_, n) => i !== n))}>Tutup peringatan</button>
          </div>
        ))}
        {pesan && <p className="banner-ok" role="status">{pesan}</p>}
      </div>
      <section>
        <TabPanel label="Jenis akun" items={TAB} aktif={tab} onPilih={(nilai) => {
          if (nilai !== tab) { setPesan(''); setParams({ tab: nilai }, { replace: true }); }
        }}>
          <DaftarAkun key={tab} dosen={tab === 'dosen'} beriKabar={beriKabar} />
        </TabPanel>
      </section>
    </div>
  );
}
