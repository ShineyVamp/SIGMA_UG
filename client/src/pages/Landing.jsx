import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { icon, logo } from '../assets';
import Maskot from '../components/Maskot.jsx';
import MaskotHero from './MaskotHero.jsx';
import { useApi } from '../api';
import { labelBulan, rentang, rentangOpsional, sisaHari, tanggalPanjang } from '../format';
import './landing.css';

const navigasi = [
  ['periode', 'Periode Magang'],
  ['tahapan', 'Tahapan'],
  ['syarat', 'Syarat'],
  ['tanya', 'Tanya Jawab'],
];

const kartuPeriode = {
  pengajuan: {
    judul: 'Periode Pengajuan Surat Permohonan Magang',
    isi: 'Mahasiswa dapat mengajukan surat permohonan magang kepada Program Studi sesuai dengan ketentuan yang berlaku.',
  },
  konversi: {
    judul: 'Periode Pengajuan Konversi Mata Kuliah Magang',
    isi: 'Mahasiswa yang telah diterima magang dapat mengajukan konversi SKS.',
  },
};

const statusPeriode = {
  dibuka: 'Sedang dibuka',
  akan_dibuka: 'Akan dibuka',
  ditutup: 'Ditutup',
};

const langkah = [
  ['step-doc', 'Ajukan Surat Rekomendasi', 'Isi formulir online dan pilih perusahaan tujuan.'],
  ['step-verified', 'Validasi Kelayakan', 'Persyaratan akademik diperiksa oleh pengelola.'],
  ['step-send-1', 'Surat Terbit Otomatis', 'Unduh surat rekomendasi langsung dari akunmu.'],
  ['step-send-2', 'Surat Perusahaan', 'Kirim surat penerimaan dan silabus perusahaan.'],
  ['step-reg', 'Konversi SKS', 'Pantau hasil konversi dan unduh surat final.'],
];

const syarat = (tahunAkademik) => [
  'Mahasiswa aktif semester 5 atau lebih',
  tahunAkademik ? `Aktif di semester ${tahunAkademik}` : 'Aktif pada semester berjalan',
  'Tidak memiliki nilai E',
  'IPK minimal 3.00',
  'Tidak pernah cuti kuliah',
  'Maksimal telah mengikuti magang 2 kali',
];

const tanya = [
  ['Siapa yang boleh mengajukan surat rekomendasi?', 'Mahasiswa Sistem Informasi yang aktif di semester berjalan, minimal semester 5, IPK minimal 3.00, tidak memiliki nilai E, dan tidak pernah cuti. Admin Prodi memeriksa kelengkapannya.'],
  ['Berapa kali saya boleh magang?', 'Maksimal dua kali, termasuk magang mandiri. Pengajuan ketiga akan ditolak saat validasi.'],
  ['Bagaimana mendapatkan surat rekomendasi?', 'Ajukan lewat SIGMA UG selama periode dibuka. Setelah Admin Prodi menyetujui, surat PDF terbit otomatis dan bisa Anda unduh dari akun.'],
  ['Apa itu konversi SKS?', 'Pengakuan kegiatan magang sebagai mata kuliah. Setelah diterima perusahaan, unggah surat penerimaan dan silabus, lalu Admin Prodi menentukan mata kuliah dan SKS yang diakui.'],
  ['Surat konversi perlu ditandatangani?', 'Ya. Surat konversi diunduh dalam bentuk PDF, dicetak, lalu ditandatangani basah di luar sistem.'],
];

// Daftar cadangan jika kategori dari API kosong.
const MITRA_UMUM = ['Kementerian / Instansi Pemerintah', 'BUMN', 'Program MAGENTA', 'Perusahaan Terbuka (Tbk.)'];

const kontak = { alamat: 'Kampus Depok, Universitas Gunadarma', telepon: '0821-2745-3186', email: 'esurket@gunadarma.ac.id' };

function Merek({ onClick }) {
  function kembaliKeAtas() {
    onClick?.();
    window.scrollTo({ top: 0 });
  }

  return (
    <Link to="/" className="merek" onClick={kembaliKeAtas}>
      <img src={logo} alt="" width="48" height="48" />
      <span>
        <span className="merek-nama">SIGMA</span>
        <span className="merek-sub">Universitas Gunadarma</span>
      </span>
    </Link>
  );
}

function Header() {
  const [terbuka, setTerbuka] = useState(false);
  const [menempel, setMenempel] = useState(false);
  const [aktif, setAktif] = useState('');
  const header = useRef(null);
  const tombolMenu = useRef(null);

  useEffect(() => {
    const bagian = navigasi.map(([id]) => document.getElementById(id));
    function perbarui() {
      const batas = Math.max(header.current.offsetHeight + 24, window.innerHeight / 4);
      const akhir = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
      const terlihat = akhir ? bagian.at(-1) : bagian.find((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return top <= batas && bottom > batas;
      });
      setMenempel(window.scrollY > 8);
      setAktif(terlihat?.id ?? '');
    }

    const ukuran = 'ResizeObserver' in window ? new ResizeObserver(perbarui) : null;
    bagian.forEach((el) => ukuran?.observe(el));
    window.addEventListener('scroll', perbarui, { passive: true });
    window.addEventListener('resize', perbarui);
    perbarui();
    return () => {
      ukuran?.disconnect();
      window.removeEventListener('scroll', perbarui);
      window.removeEventListener('resize', perbarui);
    };
  }, []);

  useEffect(() => {
    if (!terbuka) return;
    const desktop = window.matchMedia('(min-width: 901px)');
    const tutup = () => setTerbuka(false);
    const klikLuar = (e) => {
      if (!header.current.contains(e.target)) tutup();
    };
    const escape = (e) => {
      if (e.key === 'Escape') {
        tutup();
        tombolMenu.current.focus();
      }
    };
    desktop.addEventListener('change', tutup);
    document.addEventListener('pointerdown', klikLuar);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', tutup);
      document.removeEventListener('pointerdown', klikLuar);
      document.removeEventListener('keydown', escape);
    };
  }, [terbuka]);

  return (
    <header
      ref={header}
      className={`lp-header${menempel || terbuka ? ' menempel' : ''}`}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTerbuka(false); }}
    >
      <div className="wrap lp-header-isi">
        <Merek onClick={() => setTerbuka(false)} />
        <button
          ref={tombolMenu}
          className="tombol-menu"
          type="button"
          aria-label={terbuka ? 'Tutup navigasi' : 'Buka navigasi'}
          aria-expanded={terbuka}
          aria-controls="menu-utama"
          onClick={() => setTerbuka(!terbuka)}
        >
          <span /><span /><span />
        </button>
        <nav id="menu-utama" className={terbuka ? 'terbuka' : ''} aria-label="Navigasi utama">
          {navigasi.map(([id, judul]) => (
            <a key={id} href={`#${id}`} aria-current={aktif === id ? 'location' : undefined} onClick={() => setTerbuka(false)}>
              {judul}
            </a>
          ))}
        </nav>
        <Link to="/masuk" className="btn-masuk">Masuk</Link>
      </div>
    </header>
  );
}

function KartuPeriode({ jadwal }) {
  const { jenis, buka, tutup, status } = jadwal;
  const { judul, isi } = kartuPeriode[jenis];
  return (
    <article className="kartu-periode">
      <div className="kartu-atas">
        <span className="bulan">{labelBulan(buka, tutup)}</span>
        <span className={`status-periode ${status}`}>{statusPeriode[status]}</span>
      </div>
      <h3>{judul}</h3>
      <p>{isi}</p>
      <div className="kartu-kaki">
        <strong><img src={icon('calendar')} alt="" width="20" height="20" />{rentang(buka, tutup)}</strong>
        {status === 'dibuka' && <span>{sisaHari(tutup)} hari lagi</span>}
      </div>
    </article>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="judul-hero">
      <div className="hero-isi">
        <div className="wrap hero-teks">
          <h1 id="judul-hero">Program <span>Magang Akademik</span></h1>
          <p className="hero-lead">
            SIGMA UG menginformasikan syarat mahasiswa, periode pengajuan surat permohonan magang, konfirmasi penerimaan, hingga konversi mata kuliah magang bagi seluruh mahasiswa Prodi Sistem Informasi.
          </p>
          <div className="hero-aksi">
            <Link to="/masuk" className="btn-utama">
              Ajukan Surat Rekomendasi
              <img src={icon('arrow-right')} alt="" width="22" height="22" />
            </Link>
            <a href="#periode" className="btn-garis">
              <img src={icon('calendar-lg')} alt="" width="20" height="20" />
              Lihat Periode Magang
            </a>
          </div>
          <ul className="hero-poin">
            <li>Satu pintu</li>
            <li>Surat terbit otomatis</li>
            <li>Status bisa dipantau</li>
          </ul>
        </div>
        <MaskotHero />
      </div>
    </section>
  );
}

function JadwalRinci({ periode }) {
  const { tgl_pengumuman, tgl_mulai_pelaksanaan, tgl_selesai_pelaksanaan, tgl_buka_dokumen, batas_laporan } = periode;
  const pelaksanaan = tgl_mulai_pelaksanaan || tgl_selesai_pelaksanaan;
  if (!tgl_pengumuman && !pelaksanaan && !batas_laporan) return null;

  return (
    <dl className="jadwal-rinci">
      {tgl_pengumuman && (
        <div>
          <dt>Pengumuman / Konfirmasi</dt>
          <dd>{tanggalPanjang(tgl_pengumuman)}</dd>
        </div>
      )}
      {pelaksanaan && (
        <div>
          <dt>Pelaksanaan Magang</dt>
          <dd>{rentangOpsional(tgl_mulai_pelaksanaan, tgl_selesai_pelaksanaan)}</dd>
        </div>
      )}
      {batas_laporan && (
        <div>
          <dt>Pengumpulan Laporan &amp; Sertifikat</dt>
          <dd>{tgl_buka_dokumen ? rentang(tgl_buka_dokumen, batas_laporan) : `Maks. ${tanggalPanjang(batas_laporan)}`}</dd>
        </div>
      )}
    </dl>
  );
}

function Pengumuman({ periode, galat }) {
  const memuat = !periode && !galat;
  return (
    <section id="periode" className="pengumuman wrap" aria-busy={memuat}>
      <h2>Pengumuman Periode Magang</h2>
      {memuat && <div className="muat-periode" aria-label="Memuat periode magang" role="progressbar" />}
      {periode?.tersedia && (
        <>
          <div className="kartu-grid">
            {periode.jadwal.map((j) => <KartuPeriode key={j.jenis} jadwal={j} />)}
          </div>
          <JadwalRinci periode={periode} />
        </>
      )}
      {(galat || (periode && !periode.tersedia)) && (
        <div className="belum-periode" role="status">
          <img src={icon('announcement')} alt="" width="36" height="36" />
          <div>
            <strong>Belum ada pengumuman periode magang</strong>
            <p>
              {galat
                ? 'Informasi periode belum dapat dimuat saat ini. Silakan muat ulang halaman beberapa saat lagi.'
                : 'Program Studi belum mengumumkan jadwal pengajuan surat rekomendasi dan konversi SKS. Pengumuman akan tampil di sini begitu periode dibuka, jadi silakan cek kembali secara berkala.'}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function gambarJalur(daftar, jalur) {
  const radius = 24;
  const batas = daftar.getBoundingClientRect();
  const titik = Array.from(daftar.querySelectorAll('.tanda-langkah'), (ikon) => {
    const kotak = ikon.getBoundingClientRect();
    return { x: kotak.left - batas.left + kotak.width / 2, y: kotak.top - batas.top + kotak.height / 2 };
  });

  let garis = `M ${titik[0].x} ${titik[0].y}`;
  for (let i = 1; i < titik.length; i++) {
    const dari = titik[i - 1];
    const ke = titik[i];
    if (ke.y > dari.y + 1) {
      // Belok di tepi luar agar garis tidak memotong teks.
      const kanan = dari.x > batas.width / 2;
      const tepi = kanan ? batas.width + 6 : -6;
      const belok = tepi + (kanan ? -radius : radius);
      garis += ` H ${belok} Q ${tepi} ${dari.y} ${tepi} ${dari.y + radius}`;
      garis += ` V ${ke.y - radius} Q ${tepi} ${ke.y} ${belok} ${ke.y}`;
    }
    garis += ` H ${ke.x}`;
  }
  jalur.setAttribute('d', garis);
}

function Tahapan() {
  const daftar = useRef(null);
  const jalur = useRef(null);

  useEffect(() => {
    const perbarui = () => gambarJalur(daftar.current, jalur.current);
    perbarui();
    if (!('ResizeObserver' in window)) {
      window.addEventListener('resize', perbarui);
      return () => window.removeEventListener('resize', perbarui);
    }
    const ukuran = new ResizeObserver(perbarui);
    for (const tahap of daftar.current.children) ukuran.observe(tahap);
    return () => ukuran.disconnect();
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entri]) => {
      if (entri.isIntersecting) {
        entri.target.classList.add('tampil');
        observer.disconnect();
      }
    });
    observer.observe(jalur.current.ownerSVGElement);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="tahapan" className="tahapan wrap">
      <h2>Tahapan Program Magang</h2>
      <p className="tahapan-sub">Lima langkah dari pengajuan surat sampai surat konversi di tangan Anda.</p>
      <div className="alur">
        <svg className="jalur" aria-hidden="true">
          <path ref={jalur} pathLength="1" />
        </svg>
        <ol ref={daftar} className="langkah">
          {langkah.map(([ikon, judul, isi], i) => (
            <li key={judul}>
              <div className="tanda-langkah">
                <img src={icon(ikon)} alt="" width="32" height="32" />
                <span>{String(i + 1).padStart(2, '0')}</span>
              </div>
              <h3>{judul}</h3>
              <p>{isi}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Syarat({ periode }) {
  const kategori = periode?.kategori_diizinkan;
  const mitra = kategori?.length ? kategori : MITRA_UMUM;
  return (
    <section id="syarat" className="syarat">
      <div className="wrap syarat-grid">
        <div>
          <h2>SYARAT MAHASISWA</h2>
          <h3>Yang diperlukan untuk mengikuti magang</h3>
          <ul className="daftar-syarat">
            {syarat(periode?.tahun_akademik).map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
        <div>
          <h2>MITRA MAGANG</h2>
          <h3>Jenis perusahaan penerima magang</h3>
          <ul className="daftar-mitra">
            {mitra.map((nama) => <li key={nama}><img src={icon('enterprise')} alt="" width="22" height="22" />{nama}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function TanyaJawab() {
  return (
    <section id="tanya" className="tanya wrap">
      <h2>Pertanyaan yang sering diajukan</h2>
      <div className="tanya-daftar">
        {tanya.map(([pertanyaan, jawaban]) => (
          <details key={pertanyaan}>
            <summary>{pertanyaan}</summary>
            <p>{jawaban}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Ajakan() {
  return (
    <section className="ajakan">
      <div className="wrap ajakan-isi">
        <Maskot pose="laptop" className="maskot-cta" />
        <div>
          <h2>Siap mengajukan surat rekomendasi?</h2>
          <p>Masuk ke SIGMA UG, lengkapi data diri, dan ajukan dalam beberapa menit.</p>
        </div>
        <Link to="/masuk" className="btn-kuning-besar">Masuk Mahasiswa</Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-footer">
      <div className="wrap footer-isi">
        <Merek />
        <div className="footer-desk">
          <p>Sistem Informasi Gerbang Magang Akademik</p>
          <p>Program Studi Sistem Informasi</p>
        </div>
        <div className="footer-kol">
          <p className="footer-judul">TAUTAN</p>
          <a href="#periode">Periode Magang</a>
          <a href="#tahapan">Tahapan</a>
          <a href="#syarat">Syarat &amp; Ketentuan</a>
          <Link to="/masuk">Masuk Mahasiswa</Link>
        </div>
        <div className="footer-kol kontak">
          <p className="footer-judul">KONTAK LAYANAN MAGANG</p>
          <p><img src={icon('location')} alt="" width="20" height="20" />{kontak.alamat}</p>
          <p><img src={icon('phone')} alt="" width="16" height="16" />{kontak.telepon}</p>
          <p><img src={icon('mail')} alt="" width="19" height="19" />{kontak.email}</p>
        </div>
      </div>
      <p className="hak-cipta">© 2026 Program Studi Sistem Informasi · Fakultas Ilmu Komputer dan Teknologi Informasi · Universitas Gunadarma</p>
    </footer>
  );
}

export default function Landing() {
  const { data: periode, error } = useApi('/publik/periode');

  return (
    <div className="lp">
      <Header />
      <main>
        <Hero />
        <Pengumuman periode={periode} galat={error} />
        <Tahapan />
        <Syarat periode={periode} />
        <TanyaJawab />
        <Ajakan />
      </main>
      <Footer />
    </div>
  );
}
