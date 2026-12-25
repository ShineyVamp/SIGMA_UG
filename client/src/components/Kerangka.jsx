// Kerangka aplikasi bersama semua peran (sidebar + header). Tiap peran memberi menu dan identitasnya sendiri:
// mahasiswa/MahasiswaShell.jsx, admin/AdminShell.jsx, dosen/DosenShell.jsx.
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { logo } from '../assets';
import { useFokusDialog } from './Dialog.jsx';
import IkonMenu from './IkonMenu.jsx';
import { api } from '../api';
import { keluar, useKeluarOtomatis } from '../auth/sesi';
import StatusPeriode from './StatusPeriode.jsx';
import Muat from './Muat.jsx';
import Maskot from './Maskot.jsx';
import './shell.css';

function NavItem({ to, label, ikon, end = false, alias, onKlik }) {
  const { pathname } = useLocation();
  const aktif = matchPath({ path: to, end }, pathname) || (alias && matchPath(alias, pathname));
  return (
    <Link to={to} onClick={onKlik} className={`nav-link${aktif ? ' aktif' : ''}`}
      aria-current={aktif ? 'page' : undefined}>
      <IkonMenu nama={ikon} />
      {label}
    </Link>
  );
}

// Menutup popup saat klik di luar atau menekan Escape.
export function useTutupLuar(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const tutup = (e) => {
      if (e.type === 'keydown') {
        if (e.key !== 'Escape') return;
        ref.current?.querySelector('button')?.focus();
      } else if (ref.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', tutup);
    document.addEventListener('keydown', tutup);
    return () => {
      document.removeEventListener('mousedown', tutup);
      document.removeEventListener('keydown', tutup);
    };
  }, [open, setOpen]);
  return ref;
}

function UserMenu({ nama, sub, profil, avatar }) {
  const [open, setOpen] = useState(false);
  const ref = useTutupLuar(open, setOpen);
  const navigate = useNavigate();

  return (
    <div className="user" ref={ref}>
      <button className="user-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {avatar && <span className="avatar" aria-hidden="true">{avatar}</span>}
        <span className="user-teks">
          <strong>{nama}</strong>
          <span>{sub ?? ' '}</span>
        </span>
      </button>
      {open && (
        <div className="menu" role="menu" data-nama={nama}>
          {profil && <Link to={profil} role="menuitem" onClick={() => setOpen(false)}>Profil Saya</Link>}
          <button role="menuitem" onClick={async () => { await keluar(); navigate('/'); }}>Keluar</button>
        </div>
      )}
    </div>
  );
}

function PeringatanDiam({ sisa, lanjutkan, gagalKeluar, akhiri }) {
  const panel = useRef(null);
  useLayoutEffect(() => {
    const dialog = panel.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog className="dialog sesi-diam" ref={panel} role="alertdialog" aria-labelledby="judul-diam"
      aria-describedby="info-diam" onCancel={(e) => e.preventDefault()}>
      <h2 id="judul-diam">{sisa ? 'Sesi Anda akan berakhir' : 'Sesi Anda berakhir'}</h2>
      <p id="info-diam">
        {sisa > 0 && 'Anda akan keluar setelah 30 menit tanpa aktivitas. Lanjutkan sesi untuk menjaga isian yang belum disimpan.'}
        {sisa === 0 && !gagalKeluar && 'Mengalihkan Anda ke halaman masuk…'}
        {gagalKeluar && <span role="alert">Belum bisa keluar dari akun. Periksa koneksi Anda, lalu coba lagi.</span>}
      </p>
      <div className="dialog-aksi">
        {sisa > 0 && <span role="timer">Sisa waktu {sisa} detik</span>}
        {sisa > 0 && <button className="btn isi" type="button" onClick={lanjutkan}>Lanjutkan sesi</button>}
        {gagalKeluar && <button className="btn isi" type="button" autoFocus onClick={akhiri}>Coba keluar lagi</button>}
      </div>
    </dialog>
  );
}

export default function Kerangka({ peran, menu, beranda, infoPeriode, nama, sub, profil, avatar, lonceng, maskot, children }) {
  const sesi = useKeluarOtomatis(30); // NFR-02
  // Denyut: selama halaman terbuka, server tahu perangkat ini masih memegang akun (perangkat lain ditolak). Tutup tanpa keluar = akun bebas setelah 5 menit.
  useEffect(() => {
    const id = setInterval(() => api('/saya').catch(() => {}), 120_000);
    return () => clearInterval(id);
  }, []);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const pemicu = useRef(null);
  const tutup = useRef(null);
  const tutupDrawer = () => setMenuTerbuka(false);
  const { dialog, navigasi } = useFokusDialog({
    aktif: menuTerbuka, onTutup: tutupDrawer, pemicu, awal: tutup,
  });

  useEffect(() => { setMenuTerbuka(false); }, [pathname]);
  useEffect(() => {
    if (!menuTerbuka && window.matchMedia('(max-width: 900px)').matches) return;
    const menuAktif = dialog.current.querySelector('[aria-current="page"]');
    menuAktif?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [pathname, menuTerbuka, dialog]);
  useEffect(() => {
    if (!menuTerbuka) return undefined;
    const layar = window.matchMedia('(max-width: 900px)');
    const sesuaikan = () => { if (!layar.matches) setMenuTerbuka(false); };
    layar.addEventListener('change', sesuaikan);
    return () => layar.removeEventListener('change', sesuaikan);
  }, [menuTerbuka]);

  return (
    <div className="shell">
      {sesi.sisa !== null && <PeringatanDiam {...sesi} />}
      {menuTerbuka && <div className="drawer-latar" aria-hidden="true" onClick={tutupDrawer} />}
      <aside id="menu-utama" ref={dialog} onKeyDown={navigasi} tabIndex={-1}
        role={menuTerbuka ? 'dialog' : undefined} aria-modal={menuTerbuka || undefined}
        aria-label={`Menu ${peran}`} className={`aside${menuTerbuka ? ' terbuka' : ''}`}>
        <div className="aside-atas">
          <Link to={beranda} className="brand" onClick={tutupDrawer}>
            <img src={logo} alt="" width="44" height="44" />
            <span>SIGMA UG<small>{peran}</small></span>
          </Link>
          <button type="button" ref={tutup} className="drawer-tutup" aria-label="Tutup menu navigasi" onClick={tutupDrawer}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <nav className="nav-utama" aria-label={`Navigasi ${peran}`}>
          {profil && <NavItem to={beranda} label="Dashboard" ikon="dashboard" end onKlik={tutupDrawer} />}
          {menu.map(({ judul, tautan }) => (
            <div className="nav-kelompok" key={judul}>
              <h2>{judul}</h2>
              {tautan.map(([to, label, ikon, alias]) => (
                <NavItem key={to} to={to} label={label} ikon={ikon} alias={alias} onKlik={tutupDrawer} />
              ))}
            </div>
          ))}
        </nav>
        {maskot ? <div className="aside-maskot"><Maskot pose={maskot} className="maskot-samping" /></div> : <span className="spacer" />}
        <div className="nav-akun">
          {profil && <NavItem to={profil} label="Profil" ikon="profil" onKlik={tutupDrawer} />}
          <button className="nav-link" onClick={async () => { tutupDrawer(); await keluar(); navigate('/'); }}>
            <IkonMenu nama="keluar" />
            Keluar
          </button>
        </div>
      </aside>
      <div className="kolom" inert={menuTerbuka ? '' : undefined}>
        <header className="header">
          <div className="header-kiri">
            <button
              type="button"
              className="burger-btn"
              ref={pemicu}
              aria-controls="menu-utama"
              aria-haspopup="dialog"
              aria-label="Buka menu navigasi"
              aria-expanded={menuTerbuka}
              onClick={() => setMenuTerbuka(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <StatusPeriode info={infoPeriode} />
          </div>
          <div className="header-kanan">
            {lonceng}
            <UserMenu nama={nama} sub={sub} profil={profil} avatar={avatar} />
          </div>
        </header>
        <main className="main">
          <Suspense fallback={<Muat />}>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
