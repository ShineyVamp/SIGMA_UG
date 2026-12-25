// PERAN: MAHASISWA (FR-16, UI-03/UI-05). Admin Prodi memverifikasi data ini dari halaman admin;
// kolom status_verifikasi dan catatan_verifikasi diisi mereka.
import { SEMESTER_PROFIL } from '../konfigurasi';
import { PESAN_ALAMAT, PESAN_NPM, POLA_NPM, REGEX_ALAMAT, rapikanAlamat } from '../format';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../api';
import { supabase } from '../supabase';
import Dialog from '../components/Dialog.jsx';
import Badge from '../components/Badge.jsx';
import { NomorTelepon, StatusEmail } from '../components/Kontak.jsx';
import UbahPassword from '../components/UbahPassword.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import './profile.css';

const awal = { nama: '', npm: '', email: '', ipk: '', semester: '', no_telepon: '', alamat: '', status_aktif: true, status_cuti: false, ada_nilai_e: false };

function DataDiri({ me, simpan, proses, onBatal }) {
  const baru = !me.terdaftar;
  const [form, setForm] = useState(baru ? { ...awal, nama: me.nama, email: me.email } : { ...me, ipk: me.ipk ?? '' });
  const [periksa, setPeriksa] = useState(false);
  const [galat, setGalat] = useState('');
  const npm = useRef(null);
  const pesanGalat = useRef(null);

  useEffect(() => {
    if (!baru) return;
    supabase?.auth.getSession().then(({ data }) => {
      const m = data?.session?.user?.user_metadata ?? {};
      setForm((f) => ({ ...f, ...Object.fromEntries(['npm', 'semester', 'no_telepon', 'alamat'].filter((k) => m[k] && !f[k]).map((k) => [k, m[k]])) }));
    });
  }, [baru]);
  const ubah = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function kembali() {
    setPeriksa(false);
    requestAnimationFrame(() => npm.current?.focus());
  }

  async function kirim() {
    try {
      await simpan('me', { ...form, nama: form.nama.trim(), alamat: rapikanAlamat(form.alamat) });
    } catch (err) {
      setGalat(err instanceof TypeError ? 'Periksa koneksi Anda dan coba simpan lagi.' : err.message);
      setPeriksa(false);
      requestAnimationFrame(() => pesanGalat.current?.focus());
    }
  }

  function tinjau(e) {
    e.preventDefault();
    if (proses || periksa) return;
    if (!REGEX_ALAMAT.test(rapikanAlamat(form.alamat))) {
      setGalat(PESAN_ALAMAT);
      return;
    }
    setGalat('');
    if (baru) setPeriksa(true);
    else kirim();
  }

  return (
    <>
      <form className="kartu profil-form masuk" onSubmit={tinjau}>
        {me.catatan_verifikasi && <p className="banner-peringatan">Catatan Admin Prodi — {me.catatan_verifikasi}</p>}
        <fieldset disabled={!!proses}>
          <section className="profil-bagian">
            <div>
              <h2>Identitas</h2>
              <p id="aturan-identitas">{baru ? 'Nama dan NPM hanya bisa diisi sekali.' : 'Nama dan NPM sudah terkunci.'} Hubungi Admin Prodi untuk mengoreksinya.</p>
            </div>
            <div className="grid-form">
              <label>Nama lengkap
                <input name="nama" autoComplete="name" required maxLength={60} readOnly={!baru} aria-describedby="aturan-identitas" value={form.nama} onChange={ubah('nama')} />
              </label>
              <label>NPM
                <input name="npm" ref={npm} required inputMode="numeric" pattern={POLA_NPM} title={PESAN_NPM} readOnly={!baru} aria-describedby="aturan-identitas" value={form.npm} onChange={ubah('npm')} />
              </label>
              <label className="penuh">Email akun
                <input name="email" type="email" readOnly value={form.email} />
              </label>
            </div>
          </section>
          <section className="profil-bagian">
            <div>
              <h2>Data akademik</h2>
              {!baru && <Badge nilai={me.status_verifikasi} />}
            </div>
            <div className="grid-form">
              <label>Semester
                <select name="semester" required value={form.semester} onChange={ubah('semester')}><option value="" disabled>Pilih semester</option>{SEMESTER_PROFIL.map((s) => <option key={s} value={s}>{s}</option>)}</select>
              </label>
              {!baru && (
                <label>IPK
                  <input name="ipk" type="number" step="0.01" min="0" max="4" value={form.ipk} onChange={ubah('ipk')} />
                </label>
              )}
              <div className="centang penuh">
                <label><input type="checkbox" checked={form.status_aktif} onChange={ubah('status_aktif')} /> Mahasiswa aktif</label>
                <label><input type="checkbox" checked={form.status_cuti} onChange={ubah('status_cuti')} /> Pernah cuti kuliah</label>
                <label><input type="checkbox" checked={form.ada_nilai_e} onChange={ubah('ada_nilai_e')} /> Memiliki nilai E</label>
              </div>
            </div>
          </section>
          <section className="profil-bagian">
            <div>
              <h2>Kontak</h2>
              <p id="aturan-alamat">Alamat ini akan dicetak pada surat rekomendasi.</p>
            </div>
            <div className="grid-form">
              <NomorTelepon autoComplete="tel" value={form.no_telepon} onChange={ubah('no_telepon')} />
              <label className="penuh">Alamat
                <textarea name="alamat" required rows={3} minLength={10} maxLength={200} aria-describedby="aturan-alamat" title={PESAN_ALAMAT} placeholder="Jalan, nomor, RT/RW, kelurahan, kecamatan, kota" value={form.alamat ?? ''} onChange={ubah('alamat')} />
              </label>
            </div>
          </section>
        </fieldset>
        {galat && <p ref={pesanGalat} tabIndex={-1} className="pesan galat" role="alert">{galat}</p>}
        <div className="baris-aksi">
          {onBatal && <button className="btn garis" type="button" disabled={!!proses} onClick={onBatal}>Batal</button>}
          <button className="btn isi" type="submit" disabled={!!proses}>{baru ? 'Periksa data diri' : proses === 'me' ? 'Menyimpan…' : 'Simpan data diri'}</button>
        </div>
      </form>
      {periksa && (
        <Dialog judul="Periksa nama dan NPM" onTutup={kembali} sibuk={!!proses}>
          <p className="isi">Setelah disimpan, hanya Admin Prodi yang dapat membantu mengoreksi nama dan NPM Anda.</p>
          <dl className="profil-tinjau">
            <div><dt>Nama lengkap</dt><dd>{form.nama.trim()}</dd></div>
            <div><dt>NPM</dt><dd>{form.npm}</dd></div>
            <div><dt>Email akun</dt><dd>{form.email}</dd></div>
          </dl>
          <div className="dialog-aksi">
            <button type="button" className="btn garis" disabled={!!proses} onClick={kembali}>Kembali mengedit</button>
            <button type="button" className="btn isi" disabled={!!proses} onClick={kirim}>{proses ? 'Menyimpan…' : 'Simpan dan mulai'}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Riwayat({ me, simpan, proses }) {
  const [pesan, setPesan] = useState(null);
  const penuh = me.riwayat_magang.length >= me.batas_magang;

  async function tambah(e) {
    e.preventDefault();
    if (proses || penuh) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setPesan(null);
    try {
      await simpan('riwayat', data);
      form.elements.nama_perusahaan.value = '';
      setPesan({ teks: `Riwayat magang di ${data.nama_perusahaan.trim()} ditambahkan.` });
    } catch (err) {
      setPesan({ teks: err instanceof TypeError ? 'Periksa koneksi Anda dan coba lagi.' : err.message, galat: true });
    }
  }

  return (
    <section className="kartu masuk profil-riwayat">
      <div className="kartu-kepala">
        <h2>Riwayat magang</h2>
        <span className="hitung">{me.riwayat_magang.length} dari {me.batas_magang} magang</span>
      </div>
      <p className="isi">Opsional. Tambahkan magang sebelum menggunakan SIGMA UG, termasuk magang mandiri. Admin Prodi memeriksa batas {me.batas_magang} kali magang dari riwayat ini.</p>
      {me.riwayat_magang.length === 0 ? (
        <p className="isi">Belum ada riwayat magang. Anda dapat melewati bagian ini.</p>
      ) : (
        <ul className="riwayat">
          {me.riwayat_magang.map((r) => (
            <li key={r.id}><span>{r.nama_perusahaan}</span><span>{r.tahun}</span></li>
          ))}
        </ul>
      )}
      {penuh ? (
        <p className="banner-peringatan">Batas {me.batas_magang} kali magang sudah tercapai.</p>
      ) : (
        <form onSubmit={tambah}>
          <fieldset className="tambah" disabled={!!proses}>
            <label>Perusahaan<input name="nama_perusahaan" required maxLength={150} /></label>
            <label>Tahun<input name="tahun" type="number" required min="2000" max={new Date().getFullYear()} title="Tidak boleh melebihi tahun ini" defaultValue={new Date().getFullYear()} /></label>
            <button className="btn garis" type="submit">{proses === 'riwayat' ? 'Menambahkan…' : 'Tambah'}</button>
          </fieldset>
        </form>
      )}
      <div role="status">{pesan && <p className={pesan.galat ? 'pesan galat' : 'pesan ok'}>{pesan.teks}</p>}</div>
    </section>
  );
}

const inisial = (nama = '') => nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join('') || 'MH';

function Ringkasan({ me, onEdit }) {
  const akademik = [
    ['Fakultas', 'Ilmu Komputer dan Teknologi Informasi'], ['Program studi', 'Sistem Informasi'],
    ['Semester', me.semester], ['IPK terakhir', me.ipk != null ? Number(me.ipk).toFixed(2) : '–'],
  ];
  const kontak = [['Email', me.email], ['Nomor telepon', me.no_telepon], ['Alamat', me.alamat ?? '–']];
  return (
    <section className="kartu profil-identitas masuk">
      <div className="profil-kepala">
        <span className="avatar-besar" aria-hidden="true">{inisial(me.nama)}</span>
        <div className="profil-nama">
          <h2>{me.nama}</h2>
          <p>Mahasiswa · NPM {me.npm}</p>
          <div className="profil-lencana">
            <span className={`badge ${me.status_aktif ? 'hijau' : 'abu'}`}>{me.status_aktif ? 'Mahasiswa aktif' : 'Mahasiswa tidak aktif'}</span>
            <span>Data diri <Badge nilai={me.status_verifikasi} /></span>
          </div>
        </div>
        <button type="button" className="btn isi" onClick={onEdit}>Edit profil</button>
      </div>
      {me.catatan_verifikasi && <p className="banner-peringatan">Catatan Admin Prodi — {me.catatan_verifikasi}</p>}
      <div className="profil-rincian">
        {[['Data akademik', akademik], ['Kontak', kontak]].map(([judul, data]) => (
          <div key={judul}>
            <h3>{judul}</h3>
            <dl>{data.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        ))}
      </div>
    </section>
  );
}

function Akun({ email, terverifikasi }) {
  const [buka, setBuka] = useState(false);
  return (
    <section className="kartu masuk profil-akun">
      <div>
        <h2>Pengaturan akun</h2>
        <p className="isi">{email} <StatusEmail terverifikasi={terverifikasi} /></p>
      </div>
      <button type="button" className="btn garis" onClick={() => setBuka(true)}>Ubah kata sandi</button>
      {buka && <UbahPassword onTutup={() => setBuka(false)} />}
    </section>
  );
}

export default function Profile() {
  const { me, perbaruiMe } = useOutletContext();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [ubah, setUbah] = useState(false);
  const [proses, setProses] = useState('');
  const berjalan = useRef(false);
  const ringkas = me.terdaftar && !ubah;

  async function simpan(bagian, body) {
    if (berjalan.current) return;
    berjalan.current = true;
    setProses(bagian);
    try {
      const profil = await api(`/mahasiswa/${bagian}`, { method: bagian === 'me' ? 'PUT' : 'POST', body });
      perbaruiMe(profil);
      if (bagian === 'me') {
        setUbah(false);
        beritahu({
          judul: 'Data diri tersimpan',
          teks: me.terdaftar ? 'Menunggu verifikasi Admin Prodi.' : 'Menunggu verifikasi Admin Prodi. Anda bisa menambahkan riwayat magang di Profil.',
        });
        if (!me.terdaftar && state?.dari) navigate('/arah', { replace: true, state: { dari: state.dari } });
      }
    } finally {
      berjalan.current = false;
      setProses('');
    }
  }

  return (
    <div className="halaman profil">
      <header className="masuk">
        <h1 className="judul">{me.terdaftar ? (ubah ? 'Edit profil' : 'Profil saya') : 'Lengkapi data diri'}</h1>
        <p className="sub">
          {me.terdaftar
            ? 'Admin Prodi menggunakan data ini untuk memeriksa persyaratan dan batas magang.'
            : 'Selamat datang di SIGMA UG. Admin Prodi akan memverifikasi data Anda karena SIGMA UG belum terhubung ke StudentSite.'}
        </p>
      </header>
      {ringkas ? <Ringkasan me={me} onEdit={() => setUbah(true)} /> : (
        <DataDiri me={me} simpan={simpan} proses={proses} onBatal={ubah ? () => setUbah(false) : undefined} />
      )}
      {me.terdaftar && <Riwayat me={me} simpan={simpan} proses={proses} />}
      {me.terdaftar && <Akun email={me.email} terverifikasi={me.email_terverifikasi} />}
      {me.terdaftar && <button type="button" className="aksi-kecil" onClick={() => window.dispatchEvent(new Event('sigma-tur'))}>Lihat panduan penggunaan lagi</button>}
    </div>
  );
}
