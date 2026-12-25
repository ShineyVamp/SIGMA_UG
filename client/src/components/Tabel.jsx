import { useLayoutEffect, useRef, useState } from 'react';

export default function Tabel({ children, className = '', style }) {
  const wadah = useRef(null);
  const [lebar, setLebar] = useState(false);

  useLayoutEffect(() => {
    const area = wadah.current;
    const tabel = area.querySelector('table');
    const judul = Array.from(tabel.tHead.rows[0].cells, (th) => th.textContent.trim());
    const utama = judul.findIndex((teks) => teks && teks !== 'No');
    for (const baris of tabel.tBodies[0].rows) {
      for (const sel of baris.cells) {
        sel.dataset.kolom = judul[sel.cellIndex];
        sel.toggleAttribute('data-utama', sel.cellIndex === utama);
      }
    }

    const ukur = () => setLebar(area.scrollWidth > area.clientWidth + 1);
    ukur();
    const ukuran = new ResizeObserver(ukur);
    ukuran.observe(area);
    ukuran.observe(tabel);
    return () => ukuran.disconnect();
  }, [children]);

  return (
    <div className={`tabel-wrap ${className}`} style={style} ref={wadah} tabIndex={lebar ? 0 : undefined}>
      {lebar && <p className="petunjuk-tabel">Geser tabel ke samping untuk melihat seluruh kolom.</p>}
      {children}
    </div>
  );
}
