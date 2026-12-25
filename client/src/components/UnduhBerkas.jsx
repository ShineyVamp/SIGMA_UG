import { useState } from 'react';
import { unduhBerkas } from '../api';

export default function UnduhBerkas({ path, nama, label, className = 'btn garis', children = 'Unduh' }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');

  async function unduh() {
    setSibuk(true);
    setGalat('');
    try {
      await unduhBerkas(path, nama);
    } catch (e) {
      setGalat(`Gagal mengunduh ${label ?? nama}. ${e.message}`);
    } finally {
      setSibuk(false);
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={sibuk} onClick={unduh}
        aria-label={`${galat ? 'Coba lagi mengunduh' : children} ${label ?? nama}`}>
        {sibuk ? 'Mengunduh…' : galat ? 'Coba lagi' : children}
      </button>
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
    </>
  );
}
