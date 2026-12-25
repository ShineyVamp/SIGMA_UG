import { useId } from 'react';
import { NavLink } from 'react-router-dom';

// items: [[alamat, label, end?]]
export default function Tabs({ items }) {
  return (
    <nav className="tabs" aria-label="Bagian halaman">
      {items.map(([to, label, end]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'aktif' : '')}>{label}</NavLink>
      ))}
    </nav>
  );
}

export function TabPanel({ label, items, aktif, onPilih, children }) {
  const id = useId();

  function pindah(event, indeks) {
    const tujuan = {
      ArrowRight: (indeks + 1) % items.length,
      ArrowLeft: (indeks + items.length - 1) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (tujuan === undefined) return;
    event.preventDefault();
    const [nilai] = items[tujuan];
    document.getElementById(`${id}-${nilai}`).focus();
    onPilih(nilai);
  }

  return (
    <>
      <div className="tab-garis" role="tablist" aria-label={label}>
        {items.map(([nilai, teks], indeks) => (
          <button key={nilai} id={`${id}-${nilai}`} type="button" role="tab" aria-controls={id}
            aria-selected={aktif === nilai} tabIndex={aktif === nilai ? 0 : -1}
            className={aktif === nilai ? 'aktif' : ''}
            onKeyDown={(event) => pindah(event, indeks)} onClick={() => onPilih(nilai)}>
            {teks}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={id} aria-labelledby={`${id}-${aktif}`} tabIndex={0}>
        {children}
      </div>
    </>
  );
}
