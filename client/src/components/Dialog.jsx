import { useLayoutEffect, useRef } from 'react';

function kontrolDialog(panel) {
  return [...panel.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length);
}

export default function Dialog({ judul, children, onTutup, lebar = 460, sibuk = false }) {
  const dialog = useRef(null);
  const pemicu = useRef(null);

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel.contains(document.activeElement)) pemicu.current = document.activeElement;
    const fokusAwal = () => (kontrolDialog(panel)[0] ?? panel).focus();
    const jagaFokus = (event) => {
      if (!panel.contains(event.target)) fokusAwal();
    };
    fokusAwal();
    document.addEventListener('focusin', jagaFokus);
    return () => {
      document.removeEventListener('focusin', jagaFokus);
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        const tombol = pemicu.current;
        if (tombol?.isConnected && tombol !== document.body && !tombol.disabled) tombol.focus({ preventScroll: true });
        if (document.activeElement !== document.body) return;
        const judulHalaman = document.querySelector('main h1');
        if (judulHalaman) {
          judulHalaman.tabIndex = -1;
          judulHalaman.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (sibuk) panel.focus();
    else if (document.activeElement === panel || !panel.contains(document.activeElement)) {
      (kontrolDialog(panel)[0] ?? panel).focus();
    }
  }, [sibuk]);

  function navigasi(event) {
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
