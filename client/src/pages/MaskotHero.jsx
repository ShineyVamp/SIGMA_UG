import { useEffect, useRef } from 'react';
import Maskot from '../components/Maskot.jsx';
import menara from '../assets/landing/menara.webp';

const gambar = import.meta.glob('../assets/landing/*/*.webp', { eager: true, query: '?url', import: 'default' });
const lapisan = ['utama', 'gedung', 'pohon', 'tangga', 'taman'];
const batasi = (nilai) => Math.max(0, Math.min(1, nilai));

function Lapisan({ nama }) {
  const sumber = (ukuran) => gambar[`../assets/landing/${ukuran}/${nama}.webp`];
  return (
    <picture className={`lapisan lapisan-${nama}`}>
      <source media="(max-aspect-ratio: 3/5), (min-width: 641px) and (max-aspect-ratio: 4/5)" srcSet={sumber('tegak')} />
      <source media="(max-aspect-ratio: 11/10)" srcSet={sumber('ringkas')} />
      <img src={sumber('lebar')} alt="" width="2700" height="1200" />
    </picture>
  );
}

export default function MaskotHero() {
  const panggung = useRef(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const panorama = panggung.current;
    const hero = panorama.closest('.hero');
    const header = hero.closest('.lp').querySelector('.lp-header');
    const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)');
    let terlihat = false;
    let frame = 0;
    let jarak;

    function ukur() {
      if (!terlihat || kurangiGerak.matches) return;
      // Ujung hero bertemu navigasi tepat di awal bagian periode.
      jarak = Math.max(1, hero.offsetHeight - header.offsetHeight);
      gulir();
    }

    function gambarUlang() {
      frame = 0;
      const progres = batasi(-hero.getBoundingClientRect().top / jarak);
      const sapuan = batasi((progres - .05) / .95);
      const tutup = .65 * sapuan + .35 * sapuan ** 5;

      hero.style.setProperty('--gulir', progres);
      hero.style.setProperty('--tutup', tutup);
      hero.toggleAttribute('data-tertutup', tutup > .68);
    }

    function gulir() {
      if (!frame) frame = requestAnimationFrame(gambarUlang);
    }

    function hentikan() {
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener('scroll', gulir);
      window.removeEventListener('resize', ukur);
      if (kurangiGerak.matches) {
        hero.style.removeProperty('--gulir');
        hero.style.removeProperty('--tutup');
        hero.removeAttribute('data-tertutup');
      }
    }

    function perbarui() {
      if (kurangiGerak.matches || !terlihat) return hentikan();
      ukur();
      window.addEventListener('scroll', gulir, { passive: true });
      window.addEventListener('resize', ukur);
    }

    const observer = new IntersectionObserver(([entri]) => {
      terlihat = entri.isIntersecting;
      perbarui();
    });
    const ukuran = 'ResizeObserver' in window ? new ResizeObserver(ukur) : null;
    ukuran?.observe(hero);
    ukuran?.observe(header);
    observer.observe(hero);
    kurangiGerak.addEventListener('change', perbarui);
    return () => {
      hentikan();
      observer.disconnect();
      // Hentikan unduhan panorama yang masih berjalan setelah pengguna meninggalkan beranda.
      if (!panorama.isConnected) {
        for (const sumber of panorama.querySelectorAll('source')) sumber.removeAttribute('srcset');
        for (const foto of panorama.querySelectorAll('img')) foto.removeAttribute('src');
      }
      ukuran?.disconnect();
      kurangiGerak.removeEventListener('change', perbarui);
    };
  }, []);

  return (
    <>
      <div className="panorama" ref={panggung}>
        <div className="langit" aria-hidden="true" />
        <div className="lanskap" aria-hidden="true">
          <img className="menara" src={menara} alt="" width="1200" height="600" />
          {lapisan.map((nama) => <Lapisan key={nama} nama={nama} />)}
        </div>
        <div className="pelataran">
          <Maskot pose="jas" className="maskot-hero" />
          <span className="percikan" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ '--arah': `${i * 45}deg` }} />)}
          </span>
        </div>
      </div>
      <div className="dedaunan" aria-hidden="true">
        {['kiri', 'kanan'].map((sisi) => (
          <div className={`rumpun ${sisi}`} key={sisi}>
            <i /><i /><i /><i /><i />
          </div>
        ))}
      </div>
    </>
  );
}
