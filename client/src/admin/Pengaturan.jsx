import { useState } from 'react';
import { api } from '../api';
import { Link, useLocation } from 'react-router-dom';
import { useKembaliDaftar } from '../components/daftar';
import Dialog from '../components/Dialog.jsx';
import { useTindakan } from './Tindakan.jsx';
import './pengaturan.css';

export function KembaliPengaturan() {
  const asal = useLocation().state?.daftar?.pathname;
  const pemetaan = /^\/admin\/konversi\/\d+\/pemetaan$/.test(asal);
  const [path, label] = pemetaan ? [asal, 'pemetaan mata kuliah'] : [
    ['/admin/rekomendasi', 'pengajuan surat rekomendasi'],
    ['/admin/konversi', 'penerimaan konversi SKS'],
  ].find(([url]) => url === asal) ?? ['/admin/profil', 'profil'];
  const kembali = useKembaliDaftar(path);
  return <Link {...kembali} className="kembali kembali-pengaturan">Kembali ke {label}</Link>;
}

export function DialogPengaturan({ judul, tombol, tutup, simpan, validasi, bahaya = false, lebar = 500, children }) {
  const { jalankan, sibuk, galat, hapusGalat } = useTindakan();

  function kirim(e) {
    e.preventDefault();
    if (validasi && !validasi(e.currentTarget)) return;
    const isi = new FormData(e.currentTarget);
    jalankan('simpan', async () => {
      try {
        await simpan(isi);
      } catch (err) {
        if (err instanceof TypeError) throw new Error('Koneksi terputus. Periksa hasil tindakan sebelum mencoba kembali.');
        throw err;
      }
    });
  }

  return (
    <Dialog judul={judul} onTutup={tutup} sibuk={sibuk} lebar={lebar}>
      <form className="atur-form" onSubmit={kirim} onChange={galat ? hapusGalat : undefined}>
        <fieldset disabled={sibuk}>{children}</fieldset>
        {galat && <p role="alert" className="pesan galat">{galat}</p>}
        <div className="dialog-aksi">
          <button type="button" className="btn garis" disabled={sibuk} onClick={tutup}>Batal</button>
          <button type="submit" className={bahaya ? 'btn garis bahaya' : 'btn isi'} disabled={sibuk}>
            {sibuk ? 'Memproses…' : tombol}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function HapusData({ jenis, nama, hapus, tutup }) {
  return (
    <DialogPengaturan judul={`Hapus ${jenis}?`} tombol={`Hapus ${jenis}`} bahaya simpan={() => hapus()} tutup={tutup}>
      <p><strong>{nama}</strong> akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.</p>
    </DialogPengaturan>
  );
}

export function useDataMaster(path, muat) {
  const [dialog, setDialog] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [gagal, setGagal] = useState(null);
  const tutup = () => setDialog(null);

  function buka(aksi, data) {
    setHasil(null);
    setDialog({ aksi, data });
  }

  async function simpan(body) {
    const { aksi, data } = dialog;
    const method = aksi === 'tambah' ? 'POST' : aksi === 'hapus' ? 'DELETE' : 'PUT';
    try {
      const terbaru = await api(data ? `${path}/${data.id}` : path, { method, body });
      setGagal(null);
      setHasil({ aksi, item: method === 'DELETE' ? data : terbaru });
      await muat();
      tutup();
    } catch (err) {
      if (aksi === 'hapus') setGagal({ id: data.id, pesan: err instanceof TypeError ? 'Periksa koneksi dan muat ulang daftar untuk memastikan hasil penghapusan.' : err.message });
      throw err;
    }
  }

  return { dialog, hasil, gagal, buka, simpan, tutup };
}
