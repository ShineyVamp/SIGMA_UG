import { useRef, useState } from 'react';
import './keputusan.css';

export function useTindakan() {
  const terkunci = useRef(false);
  const [aktif, setAktif] = useState(null);
  const [galat, setGalat] = useState('');

  async function jalankan(aksi, proses) {
    if (terkunci.current) return;
    terkunci.current = true;
    setAktif(aksi);
    setGalat('');
    try {
      await proses();
    } catch (err) {
      setGalat(err.message || 'Tindakan gagal. Silakan coba lagi.');
    } finally {
      terkunci.current = false;
      setAktif(null);
    }
  }

  return { aktif, sibuk: aktif !== null, galat, jalankan, hapusGalat: () => setGalat('') };
}

export function GagalMuat({ judul, muat, memuat }) {
  return (
    <div className="admin-gagal" role="alert">
      <span>{judul}</span>
      <button type="button" className="btn garis kecil" disabled={memuat} onClick={muat}>
        {memuat ? 'Memuat…' : 'Coba lagi'}
      </button>
    </div>
  );
}

export function Identitas({ mahasiswa, perusahaan }) {
  return (
    <div className="admin-identitas">
      <strong>{mahasiswa.nama}</strong>
      <span>NPM {mahasiswa.npm}{perusahaan && ` · ${perusahaan}`}</span>
    </div>
  );
}
