import { useState } from 'react';
import { api, useAksi, useApi } from '../api';
import Dialog from './Dialog.jsx';
import { NomorTelepon, StatusEmail } from './Kontak.jsx';
import Muat from './Muat.jsx';
import UbahPassword from './UbahPassword.jsx';
import './profil-staf.css';

function UbahTelepon({ path, nomor, muat, tutup }) {
  const { jalan, sibuk, galat } = useAksi(muat);

  async function simpan(e) {
    e.preventDefault();
    if (sibuk) return;
    const body = { no_telepon: new FormData(e.currentTarget).get('no_telepon') };
    const hasil = await jalan(() => api(path, { method: 'PUT', body }), { judul: 'Nomor telepon diperbarui' });
    if (hasil) tutup();
  }

  return (
    <Dialog judul="Ubah nomor telepon" sibuk={sibuk} onTutup={tutup}>
      <form className="staf-telepon" onSubmit={simpan}>
        <NomorTelepon autoComplete="tel" defaultValue={nomor} disabled={sibuk} />
        {galat && <p className="pesan galat" role="alert">{galat}</p>}
        <div className="dialog-aksi">
          <button type="button" className="btn garis" disabled={sibuk} onClick={tutup}>Batal</button>
          <button type="submit" className="btn isi" disabled={sibuk}>{sibuk ? 'Menyimpan…' : 'Simpan nomor'}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function ProfilStaf({ peran, inisial, children }) {
  const path = `/${peran}/profil`;
  const { data: p, error, muat } = useApi(path);
  const [dialog, setDialog] = useState('');
  const tutup = () => setDialog('');
  const admin = peran === 'admin';

  if (error) return (
    <div className="banner-galat" role="alert">
      <p>Profil belum bisa dimuat. {error.message}</p>
      <button className="btn garis" onClick={muat}>Coba lagi</button>
    </div>
  );
  if (!p) return <Muat />;

  return (
    <div className="halaman staf">
      <header>
        <span className="avatar-besar" aria-hidden="true">{inisial(p.nama)}</span>
        <div>
          <h1 className="judul">{p.nama}</h1>
          <p>{admin ? `${p.jabatan || 'Admin Prodi'} · NIP ${p.nip}` : `Dosen Pendamping · NIDN ${p.nidn}`}</p>
        </div>
        <span className="badge hijau">Akun aktif</span>
      </header>
      <section>
        <h2>Kontak dan akses</h2>
        <p className="sub">{admin
          ? 'Hubungi administrator sistem untuk memperbaiki nama, NIP, jabatan atau email.'
          : 'Hubungi Admin Prodi untuk memperbaiki nama, NIDN atau email.'}</p>
        <dl>
          <div>
            <dt>Nomor telepon</dt>
            <dd>{p.no_telepon || 'Belum diisi'}<button className="btn isi" onClick={() => setDialog('telepon')}>Ubah nomor telepon</button></dd>
          </div>
          <div>
            <dt>Email akun</dt>
            <dd>{p.email}<StatusEmail terverifikasi={p.email_terverifikasi} /></dd>
          </div>
          <div>
            <dt>Kata sandi</dt>
            <dd><button className="btn garis" onClick={() => setDialog('sandi')}>Ubah kata sandi</button></dd>
          </div>
        </dl>
      </section>
      <div className="staf-akademik">
        <section>
          <h2>Unit akademik</h2>
          <p>Program Studi Sistem Informasi</p>
          <p className="sub">Fakultas Ilmu Komputer dan Teknologi Informasi</p>
        </section>
        {children}
      </div>
      {dialog === 'sandi' && <UbahPassword onTutup={tutup} />}
      {dialog === 'telepon' && <UbahTelepon path={path} nomor={p.no_telepon} muat={muat} tutup={tutup} />}
    </div>
  );
}
