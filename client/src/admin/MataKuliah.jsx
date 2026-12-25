import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApi } from '../api';
import Muat from '../components/Muat.jsx';
import { DialogPengaturan, HapusData, KembaliPengaturan, useDataMaster } from './Pengaturan.jsx';
import { GagalMuat } from './Tindakan.jsx';

const path = '/admin/mata-kuliah';
const semester = Array.from({ length: 8 }, (_, i) => <option key={i} value={i + 1}>Semester {i + 1}</option>);

function FormKuliah({ awal, filter, simpan, tutup }) {
  function kirim(isi) {
    const { kode_mk, semester, nama_mk, sks } = Object.fromEntries(isi);
    return simpan(awal ? { kode_mk, semester } : { kode_mk, semester, nama_mk, sks });
  }

  return (
    <DialogPengaturan judul={awal ? 'Edit mata kuliah' : 'Tambah mata kuliah'}
      tombol={awal ? 'Simpan perubahan' : 'Tambah mata kuliah'} tutup={tutup} simpan={kirim}>
      {awal && <p>Nama dan jumlah SKS sudah ditetapkan. Anda hanya dapat mengubah kode dan semester.</p>}
      <label>Nama mata kuliah
        <input name="nama_mk" required maxLength={70} defaultValue={awal?.nama_mk} readOnly={!!awal} />
      </label>
      <label>Kode mata kuliah
        <input name="kode_mk" required pattern="[A-Za-z0-9\-]{3,15}" maxLength={15} defaultValue={awal?.kode_mk} aria-describedby="aturan-kode" />
      </label>
      <p id="aturan-kode" className="sub">Gunakan 3–15 karakter berupa huruf, angka atau tanda hubung.</p>
      <div className="grid-form">
        <label>Semester
          <select name="semester" required defaultValue={awal?.semester ?? filter}>
            <option disabled value="">Pilih semester</option>
            {semester}
          </select>
        </label>
        <label>SKS
          <input name="sks" type="number" required min="1" max="6" defaultValue={awal?.sks ?? 3} readOnly={!!awal} />
        </label>
      </div>
    </DialogPengaturan>
  );
}

export default function MataKuliah() {
  const asal = useLocation().state?.semester;
  const [filter, setFilter] = useState(asal ? String(asal) : '');
  const daftar = useApi(filter ? `${path}?semester=${filter}` : path);
  const { dialog, buka, tutup, simpan, hasil, gagal } = useDataMaster(path, daftar.muat);
  const bedaSemester = hasil && hasil.aksi !== 'hapus' && filter && filter !== String(hasil.item.semester);

  return (
    <div className="halaman atur">
      <KembaliPengaturan />
      <header className="halaman-kepala">
        <div>
          <h1 className="judul">Mata Kuliah</h1>
          <p className="sub">Mata kuliah yang sudah digunakan dalam konversi SKS tidak bisa dihapus.</p>
        </div>
        <button className="btn isi" onClick={() => buka('tambah')}>Tambah mata kuliah</button>
      </header>
      {hasil && (
        <div className="banner-ok atur-antara" role="status">
          <p>{hasil.item.kode_mk} · {hasil.item.nama_mk} (semester {hasil.item.semester ?? 'belum ditetapkan'})
            {' '}berhasil {{ tambah: 'ditambahkan', edit: 'diperbarui', hapus: 'dihapus' }[hasil.aksi]}.</p>
          {bedaSemester && <button className="btn garis" onClick={() => setFilter(String(hasil.item.semester))}>Tampilkan semester {hasil.item.semester}</button>}
        </div>
      )}
      <section>
        <div className="atur-antara">
          <h2 aria-live="polite">{daftar.data ? `${daftar.data.length} mata kuliah` : 'Daftar mata kuliah'}</h2>
          <select aria-label="Filter semester" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Semua semester</option>
            {semester}
          </select>
        </div>
        {daftar.error ? <GagalMuat judul="Daftar mata kuliah belum bisa dimuat." {...daftar} /> : !daftar.data ? <Muat /> : daftar.data.length === 0 ? (
          <p className="kosong">Belum ada mata kuliah{filter && ` pada semester ${filter}`}.</p>
        ) : (
          <ul className="atur-daftar">
            {daftar.data.map((m) => (
              <li className="atur-baris atur-mk" key={m.id}>
                <div><strong>{m.nama_mk}</strong><p>{m.kode_mk}</p></div>
                <span>Semester {m.semester ?? 'belum ditetapkan'} · {m.sks} SKS</span>
                <div className="atur-aksi">
                  <button className="btn garis" onClick={() => buka('edit', m)}>Edit<span className="sr"> {m.nama_mk}</span></button>
                  <button className="btn garis bahaya" onClick={() => buka('hapus', m)}>Hapus<span className="sr"> {m.nama_mk}</span></button>
                </div>
                {gagal?.id === m.id && <p className="pesan galat atur-lebar">{gagal.pesan}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
      {dialog && (dialog.aksi === 'hapus' ? (
        <HapusData jenis="mata kuliah" nama={`${dialog.data.kode_mk} · ${dialog.data.nama_mk}`} hapus={simpan} tutup={tutup} />
      ) : <FormKuliah awal={dialog.data} filter={filter} simpan={simpan} tutup={tutup} />)}
    </div>
  );
}
