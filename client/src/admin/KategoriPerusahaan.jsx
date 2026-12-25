import { useApi } from '../api';
import Muat from '../components/Muat.jsx';
import { DialogPengaturan, HapusData, KembaliPengaturan, useDataMaster } from './Pengaturan.jsx';
import { GagalMuat } from './Tindakan.jsx';

const path = '/admin/kategori-perusahaan';

function DialogKategori({ dialog, simpan, tutup }) {
  const { aksi, data: k } = dialog;
  if (aksi === 'hapus') return <HapusData jenis="kategori" nama={k.nama_kategori} hapus={simpan} tutup={tutup} />;
  if (aksi === 'izin') {
    const tombol = k.is_diizinkan ? 'Nonaktifkan' : 'Izinkan';
    return (
      <DialogPengaturan judul={`${tombol} kategori?`} tombol={tombol} tutup={tutup}
        simpan={() => simpan({ nama_kategori: k.nama_kategori, is_diizinkan: !k.is_diizinkan })}>
        <p>Kategori <strong>{k.nama_kategori}</strong> {k.is_diizinkan ? 'tidak bisa lagi' : 'bisa kembali'} dipilih untuk pengajuan baru.</p>
        <p>Riwayat pengajuan tetap tersimpan.</p>
      </DialogPengaturan>
    );
  }
  return (
    <DialogPengaturan judul={k ? 'Edit kategori' : 'Tambah kategori'} tombol={k ? 'Simpan perubahan' : 'Tambah kategori'} tutup={tutup}
      simpan={(isi) => simpan({ nama_kategori: isi.get('nama_kategori'), is_diizinkan: isi.has('is_diizinkan') })}>
      <label>Nama kategori
        <input name="nama_kategori" required maxLength={50} defaultValue={k?.nama_kategori} />
      </label>
      <label className="atur-centang">
        <input name="is_diizinkan" type="checkbox" defaultChecked={k?.is_diizinkan ?? true} />
        Izinkan untuk pengajuan surat rekomendasi
      </label>
    </DialogPengaturan>
  );
}

export default function KategoriPerusahaan() {
  const daftar = useApi(path);
  const { dialog, buka, tutup, simpan, hasil, gagal } = useDataMaster(path, daftar.muat);
  const pesan = { tambah: 'ditambahkan', edit: 'diperbarui', hapus: 'dihapus', izin: hasil?.item.is_diizinkan ? 'diizinkan' : 'dinonaktifkan' };

  return (
    <div className="halaman atur">
      <KembaliPengaturan />
      <header className="halaman-kepala">
        <div>
          <h1 className="judul">Kategori Perusahaan</h1>
          <p className="sub">Tentukan kategori instansi dan perusahaan yang bisa dipilih saat mengajukan surat rekomendasi.</p>
        </div>
        <button className="btn isi" onClick={() => buka('tambah')}>Tambah kategori</button>
      </header>
      {hasil && <p className="banner-ok" role="status">Kategori {hasil.item.nama_kategori} berhasil {pesan[hasil.aksi]}.</p>}
      {daftar.error ? <GagalMuat judul="Daftar kategori belum bisa dimuat." {...daftar} /> : !daftar.data ? <Muat /> : !daftar.data.length ? (
        <p className="kosong">Belum ada kategori perusahaan.</p>
      ) : (
        <section>
          <h2>{daftar.data.length} kategori</h2>
          <ol className="atur-daftar">
            {daftar.data.map((k, i) => (
              <li className="atur-baris atur-kategori" key={k.id}>
                <div>
                  <strong>{i + 1}. {k.nama_kategori}</strong>
                  <p>{k.dipakai} pengajuan</p>
                  {k.dipakai > 0 && <p className="sub">Kategori sudah dipakai sehingga tidak bisa dihapus.{k.is_diizinkan && ' Pilih Nonaktifkan untuk menghentikan penggunaan baru.'}</p>}
                </div>
                <span className={`badge ${k.is_diizinkan ? 'hijau' : 'abu'}`}>{k.is_diizinkan ? 'Diizinkan' : 'Tidak diizinkan'}</span>
                <div className="atur-aksi">
                  <button className="btn garis" onClick={() => buka('izin', k)}>
                    {k.is_diizinkan ? 'Nonaktifkan' : 'Izinkan'}<span className="sr"> {k.nama_kategori}</span>
                  </button>
                  <button className="btn garis" onClick={() => buka('edit', k)}>Edit<span className="sr"> {k.nama_kategori}</span></button>
                  {k.dipakai === 0 && <button className="btn garis bahaya" onClick={() => buka('hapus', k)}>Hapus<span className="sr"> {k.nama_kategori}</span></button>}
                </div>
                {gagal?.id === k.id && <p className="pesan galat atur-lebar">{gagal.pesan}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {dialog && <DialogKategori dialog={dialog} simpan={simpan} tutup={tutup} />}
    </div>
  );
}
