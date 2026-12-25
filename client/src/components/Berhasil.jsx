import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function Berhasil({ judul, tujuan, children }) {
  const hasil = useRef(null);
  useEffect(() => {
    hasil.current.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="halaman hasil-kirim">
      <h1 ref={hasil} tabIndex={-1} className="judul">{judul}</h1>
      <p>{children}</p>
      <div>
        <Link className="btn isi" to={tujuan} replace>Lihat status</Link>
        <Link className="btn garis" to="/dashboard" replace>Ke dasbor</Link>
      </div>
    </div>
  );
}
