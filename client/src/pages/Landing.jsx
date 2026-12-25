import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { icon, logo } from '../assets';
import Maskot from '../components/Maskot.jsx';
import MaskotHero from './MaskotHero.jsx';
import { usePeriode } from '../components/StatusPeriode.jsx';
import { EMAIL_PRODI, NAMA_SIGMA, SEMESTER_PROFIL, WA_GROUP_URL } from '../konfigurasi';
import { labelBulan, syaratPeriode, rentang, rentangOpsional, sisaHari, tanggalPanjang } from '../format';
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

function ketentuan(periode) {
  const profil = `Pendaftaran akun tersedia untuk semester ${new Intl.ListFormat('id').format(SEMESTER_PROFIL.map(String))}.`;
  return { profil, syarat: syaratPeriode(periode) };
}

function ajakanPeriode(periode, gagal) {
  const surat = periode?.jadwal?.find(j => j.jenis === 'pengajuan');
  const konversi = periode?.jadwal?.find(j => j.jenis === 'konversi');
  if (surat?.status === 'dibuka') {
    return {
      judul: 'Siap mengajukan surat rekomendasi?',
      isi: 'Masuk ke SIGMA UG, lengkapi data diri, dan ajukan surat rekomendasi.',
      tombol: 'Ajukan Surat Rekomendasi', tujuan: '/masuk',
    };
  }
  if (konversi?.status === 'dibuka') {
    return {
      judul: 'Pengajuan konversi SKS dibuka',
      isi: 'Sudah diterima magang? Siapkan surat penerimaan dan silabus untuk mengajukan konversi SKS.',
      tombol: 'Ajukan Konversi SKS', tujuan: '/konversi-sks',
    };
  }
  if (gagal) return { judul: 'Jadwal belum dapat dimuat', isi: 'Buka bagian periode untuk mencoba lagi.' };
  if (surat?.status === 'akan_dibuka') {
    return { judul: 'Pengajuan surat segera dibuka', isi: `Anda bisa mengajukan surat rekomendasi mulai ${tanggalPanjang(surat.buka)}.` };
  }
  if (surat?.status === 'ditutup') {
    return { judul: 'Pengajuan surat sudah ditutup', isi: 'Periksa jadwal konversi SKS dan pengumpulan dokumen magang.' };
  }
  return { judul: 'Pantau periode magang', isi: 'Jadwal pengajuan akan tampil setelah Program Studi mengumumkannya.' };
}

const tanya = ({ profil, syarat }) => [
  ['Siapa yang boleh mengajukan surat rekomendasi?', `Mahasiswa Sistem Informasi yang aktif, tidak memiliki nilai E, dan tidak pernah cuti. ${profil} ${syarat} Admin Prodi memeriksa kelengkapannya.`],
  ['Berapa kali saya boleh magang?', 'Maksimal dua kali, termasuk magang mandiri. Pengajuan ketiga akan ditolak saat validasi.'],
  ['Bagaimana mendapatkan surat rekomendasi?', 'Ajukan lewat SIGMA UG selama periode dibuka. Setelah Admin Prodi menyetujui, surat PDF terbit otomatis dan bisa Anda unduh dari akun.'],
  ['Apa itu konversi SKS?', 'Pengakuan kegiatan magang sebagai mata kuliah. Setelah diterima perusahaan, unggah surat penerimaan dan silabus, lalu Admin Prodi menentukan mata kuliah dan SKS yang diakui.'],
  ['Surat konversi perlu ditandatangani?', 'Ya. Surat konversi diunduh dalam bentuk PDF, dicetak, lalu ditandatangani basah di luar sistem.'],
];

// Daftar cadangan jika kategori dari API kosong.
const MITRA_UMUM = ['Kementerian / Instansi Pemerintah', 'BUMN', 'Program MAGENTA', 'Perusahaan Terbuka (Tbk.)'];

const kontak = { alamat: 'Kampus Depok, Universitas Gunadarma', telepon: '0821-2745-3186', email: EMAIL_PRODI };

function IkonWA({ ukuran = 22 }) {
  return (
    <svg className="ikon-wa" viewBox="0 0 24 24" width={ukuran} height={ukuran} fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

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

  useLayoutEffect(() => {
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

function useSaatTerlihat(aktif = true) {
  const elemen = useRef(null);

  useEffect(() => {
    if (!aktif || !('IntersectionObserver' in window)) return;
    const target = elemen.current;
    const observer = new IntersectionObserver(([entri]) => {
      if (entri.isIntersecting) {
        target.classList.add('tampil');
        observer.disconnect();
      }
    });
    observer.observe(target);
    return () => {
      observer.disconnect();
      target.classList.remove('tampil');
    };
  }, [aktif]);

  return elemen;
}

function KartuPeriode({ jadwal }) {
  const { jenis, buka, tutup, status } = jadwal;
  const { judul, isi } = kartuPeriode[jenis];
  const dibuka = status === 'dibuka';
  const kartu = useSaatTerlihat(dibuka);
  const sisa = dibuka && sisaHari(tutup);
  return (
    <article ref={kartu} className={dibuka ? 'kartu-periode periode-aktif' : 'kartu-periode'}>
      <div className="kartu-atas">
        <span className="bulan">{labelBulan(buka, tutup)}</span>
        <span className={`status-periode ${status}`}>{statusPeriode[status]}</span>
      </div>
      <h3>{judul}</h3>
      <p>{isi}</p>
      <div className="kartu-kaki">
        <strong><img src={icon('calendar')} alt="" width="20" height="20" />{rentang(buka, tutup)}</strong>
        {dibuka && <span>{sisa <= 0 ? 'Ditutup hari ini' : `${sisa} hari lagi`}</span>}
      </div>
    </article>
  );
}

function Hero({ ajakan }) {
  return (
    <section className="hero" aria-labelledby="judul-hero">
      <div className="hero-isi">
        <div className="wrap hero-teks">
          <h1 id="judul-hero">Program <span>Magang Akademik</span></h1>
          <p className="hero-lead">
            SIGMA UG menginformasikan syarat mahasiswa, periode pengajuan surat permohonan magang, konfirmasi penerimaan, hingga konversi mata kuliah magang bagi seluruh mahasiswa Prodi Sistem Informasi.
          </p>
          <div className="hero-aksi">
            {ajakan.tujuan ? (
              <>
                <Link to={ajakan.tujuan} className="btn-utama">
                  {ajakan.tombol}
                  <img src={icon('arrow-right')} alt="" width="22" height="22" />
                </Link>
                <a href="#periode" className="btn-garis">
                  <img src={icon('calendar-lg')} alt="" width="20" height="20" />
                  Lihat Periode Magang
                </a>
              </>
            ) : (
              <>
                <a href="#periode" className="btn-utama">
                  Lihat Periode Magang
                  <img src={icon('arrow-right')} alt="" width="22" height="22" />
                </a>
                <Link to="/masuk" className="btn-garis">Masuk Mahasiswa</Link>
              </>
            )}
            <a href={WA_GROUP_URL} target="_blank" rel="noopener noreferrer" className="btn-garis btn-wa">
              <IkonWA />
              Gabung Grup WhatsApp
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

function Pengumuman({ periode, info }) {
  const { memuat, gagal, muat } = info;
  return (
    <section id="periode" className="pengumuman wrap" aria-busy={memuat}>
      <h2>Pengumuman Periode Magang</h2>
      {memuat && <div className="muat-periode" aria-label="Memuat periode magang" role="progressbar" />}
      {periode?.tersedia && (
        <>
          <p className="periode-identitas">{[periode.nama_periode, periode.tahun_akademik, periode.semester, periode.gelombang && `Gelombang ${periode.gelombang}`].filter(Boolean).join(' · ')}</p>
          <div className="kartu-grid">
            {periode.jadwal.map((j) => <KartuPeriode key={j.jenis} jadwal={j} />)}
          </div>
          {periode.jadwal.length === 1 && <p className="periode-identitas">Jadwal konversi SKS belum diumumkan.</p>}
          <JadwalRinci periode={periode} />
        </>
      )}
      {!memuat && !periode?.tersedia && (
        <div className="belum-periode" role="status">
          <img src={icon('announcement')} alt="" width="36" height="36" />
          <div>
            <strong>{gagal ? 'Jadwal belum dapat dimuat' : 'Belum ada pengumuman periode magang'}</strong>
            <p>{gagal
              ? 'Periksa koneksi Anda, lalu coba muat kembali jadwal magang.'
              : 'Program Studi belum mengumumkan jadwal pengajuan surat rekomendasi dan konversi SKS. Silakan cek kembali secara berkala.'}</p>
            {gagal && <button type="button" className="btn-garis" onClick={muat}>Coba lagi</button>}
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
  const alur = useSaatTerlihat();

  useLayoutEffect(() => {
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

  return (
    <section id="tahapan" className="tahapan wrap">
      <h2>Tahapan Program Magang</h2>
      <p className="tahapan-sub">Lima langkah dari pengajuan surat sampai surat konversi di tangan Anda.</p>
      <div className="alur">
        <svg ref={alur} className="jalur" aria-hidden="true">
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

function Syarat({ periode, aturan }) {
  const kategori = periode?.kategori_diizinkan;
  const mitra = kategori?.length ? kategori : MITRA_UMUM;
  return (
    <section id="syarat" className="syarat">
      <div className="wrap syarat-grid">
        <div>
          <h2>SYARAT MAHASISWA</h2>
          <h3>Yang diperlukan untuk mengikuti magang</h3>
          <ul className="daftar-syarat">
            <li>Mahasiswa Sistem Informasi yang aktif pada semester berjalan</li>
            <li>{aturan.profil}</li>
            <li>{aturan.syarat}</li>
            <li>Tidak memiliki nilai E</li>
            <li>Tidak pernah cuti kuliah</li>
            <li>Maksimal dua kali magang, termasuk magang mandiri</li>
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

function TanyaJawab({ aturan }) {
  return (
    <section id="tanya" className="tanya wrap">
      <h2>Pertanyaan yang sering diajukan</h2>
      <div className="tanya-daftar">
        {tanya(aturan).map(([pertanyaan, jawaban]) => (
          <details key={pertanyaan}>
            <summary>{pertanyaan}</summary>
            <p>{jawaban}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Ajakan({ ajakan }) {
  return (
    <section className="ajakan">
      <div className="wrap ajakan-isi">
        <Maskot pose="laptop" className="maskot-cta" />
        <div>
          <h2>{ajakan.judul}</h2>
          <p>{ajakan.isi}</p>
        </div>
        {ajakan.tujuan
          ? <Link to={ajakan.tujuan} className="btn-kuning-besar">{ajakan.tombol}</Link>
          : <a href="#periode" className="btn-kuning-besar">Lihat Periode Magang</a>}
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
          <p>{NAMA_SIGMA}</p>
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
          <a href={WA_GROUP_URL} target="_blank" rel="noopener noreferrer" className="tautan-wa">
            <IkonWA ukuran={18} />
            Grup WhatsApp Magang
          </a>
        </div>
      </div>
      <p className="hak-cipta">© 2026 Program Studi Sistem Informasi · Fakultas Ilmu Komputer dan Teknologi Informasi · Universitas Gunadarma</p>
    </footer>
  );
}

export default function Landing() {
  const info = usePeriode();
  const periode = info.pesan ? null : info.data;
  const aturan = ketentuan(periode);
  const ajakan = ajakanPeriode(periode, info.gagal);

  return (
    <div className="lp">
      <Header />
      <main>
        <Hero ajakan={ajakan} />
        <Pengumuman periode={periode} info={info} />
        <Tahapan />
        <Syarat periode={periode} aturan={aturan} />
        <TanyaJawab aturan={aturan} />
        <Ajakan ajakan={ajakan} />
      </main>
      <Footer />
    </div>
  );
}
