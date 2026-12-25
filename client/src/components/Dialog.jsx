import { useLayoutEffect, useRef } from 'react';
import './dialog.css';

function kontrolDialog(panel) {
  return [...panel.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
}

export function useFokusDialog({ aktif = true, onTutup, sibuk = false, pemicu, awal }) {
  const dialog = useRef(null);
  const sebelumnya = useRef(null);

  useLayoutEffect(() => {
    if (!aktif) return undefined;
    const panel = dialog.current;
    if (!panel.contains(document.activeElement)) sebelumnya.current = pemicu?.current ?? document.activeElement;
    const fokusAwal = () => (awal?.current ?? kontrolDialog(panel)[0] ?? panel).focus();
    const jagaFokus = (event) => {
      if (!panel.contains(event.target) && !event.target.closest('dialog[open]')) fokusAwal();
    };
    fokusAwal();
    document.addEventListener('focusin', jagaFokus);
    return () => {
      document.removeEventListener('focusin', jagaFokus);
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body && !panel.contains(document.activeElement)) return;
        const tombol = sebelumnya.current;
        if (tombol?.isConnected && tombol !== document.body && !tombol.disabled) tombol.focus({ preventScroll: true });
        if (document.activeElement !== document.body) return;
        const judulHalaman = document.querySelector('main h1');
        if (judulHalaman) {
          judulHalaman.tabIndex = -1;
          judulHalaman.focus({ preventScroll: true });
        }
      });
    };
  }, [aktif, awal, pemicu]);

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!aktif) return;
    if (sibuk) panel.focus();
    else if (document.activeElement === panel || !panel.contains(document.activeElement)) {
      (kontrolDialog(panel)[0] ?? panel).focus();
    }
  }, [aktif, sibuk]);

  function navigasi(event) {
    if (!aktif) return;
    if (event.key === 'Escape' && !sibuk) onTutup();
    if (event.key !== 'Tab') return;
    const tombol = kontrolDialog(dialog.current);
    const awal = tombol[0];
    const akhir = tombol.at(-1);
    if (!awal || event.target === dialog.current || event.target === (event.shiftKey ? awal : akhir)) {
      event.preventDefault();
      ((event.shiftKey ? akhir : awal) ?? dialog.current).focus();
    }
  }

  return { dialog, navigasi };
}

export default function Dialog({ judul, children, onTutup, lebar = 460, sibuk = false }) {
  const { dialog, navigasi } = useFokusDialog({ onTutup, sibuk });
  return (
    <div className="dialog-latar" onMouseDown={(e) => !sibuk && e.target === e.currentTarget && onTutup()}>
      <div ref={dialog} tabIndex={-1} className="dialog" role="dialog" aria-modal="true" aria-label={judul}
        style={{ maxWidth: lebar }} onKeyDown={navigasi}>
        <h2>{judul}</h2>
        {children}
      </div>
    </div>
  );
}
