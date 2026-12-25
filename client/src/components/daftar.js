import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Pencarian bisa memuat nama atau NPM. Simpan hanya pada entri riwayat, di luar URL.
export function useFilterDaftar(awal) {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const filter = { ...awal, ...state?.filter };
  function saring(perubahan) {
    navigate({ pathname, search }, { replace: true, state: { daftar: state?.daftar, filter: { ...filter, ...perubahan } } });
  }
  return [filter, saring];
}

const posisi = new Map();

// Pulihkan draf sekali saat kembali dari pengaturan, tanpa menyimpan isinya di URL.
export function useDrafDaftar() {
  const { key, state } = useLocation();
  const posisiAwal = posisi.get(key) ?? posisi.get(state?.asal);
  const draf = useRef(posisiAwal?.draf);
  useLayoutEffect(() => {
    if (posisiAwal) delete posisiAwal.draf;
  }, [posisiAwal]);
  return draf.current;
}

export function useDetailDaftar(data, simpanDraf) {
  const { key, pathname, search, state } = useLocation();
  const pulihkan = useRef(posisi.get(key) ?? posisi.get(state?.asal));

  useLayoutEffect(() => {
    if (!data || !pulihkan.current) return undefined;
    const { id, y, pengganti } = pulihkan.current;
    const frame = requestAnimationFrame(() => {
      pulihkan.current = null;
      const tombol = document.getElementById(id) ?? (pengganti && document.getElementById(pengganti));
      if (!tombol) {
        document.querySelector('main input[type="search"]')?.focus();
        return;
      }
      window.scrollTo({ top: y, behavior: 'instant' });
      tombol.focus({ preventScroll: true });
      const rect = tombol.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > window.innerHeight) {
        tombol.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [data]);

  return (id, pengganti) => ({
    id,
    state: { daftar: { key, pathname, search, filter: state?.filter, induk: state?.daftar } },
    onClick(event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      posisi.set(key, { id, pengganti, y: window.scrollY, draf: simpanDraf?.() });
      if (posisi.size > 30) posisi.delete(posisi.keys().next().value);
    },
  });
}

export function useKembaliDaftar(defaultTo) {
  const { pathname, state } = useLocation();
  const asal = state?.daftar;
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  if (asal?.pathname !== defaultTo.split('?')[0]) return { to: defaultTo };
  return { to: asal.pathname + asal.search, state: { asal: asal.key, filter: asal.filter, daftar: asal.induk } };
}
