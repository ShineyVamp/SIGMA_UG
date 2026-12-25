import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { unduhBerkas, useApi } from '../api';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import Muat from '../components/Muat.jsx';
import Tabs from '../components/Tabs.jsx';
import Timeline from '../components/Timeline.jsx';
import { rentang, tanggalAngka } from '../format';
import { jadwalMagang, SURAT, RIWAYAT, tanggalStatus } from './surat';
import './mahasiswa.css';
import './surat.css';

const LANGKAH = [
  { judul: 'Pengajuan dikirim', kunci: 'diajukan' },
  { judul: 'Divalidasi Admin Prodi', kunci: 'disetujui' },
  { judul: 'Ditandatangani Admin Prodi', kunci: 'disetujui' },
  { judul: 'Surat rekomendasi (PDF) terbit', kunci: 'diterbitkan' },
];
const SUDAH = { draft: 0, diajukan: 1, disetujui: 3, diterbitkan: 4, ditolak: 1 };
const jam = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit' });

function HalamanStatus({ judul, sumber, children }) {
  const { data, error, memuat, muat } = sumber;
  const [waktu, setWaktu] = useState(null);

  useEffect(() => {
    setWaktu(data ? new Date() : null);
  }, [data]);

  useEffect(() => {
    const perbarui = () => {
      if (document.visibilityState === 'visible') muat();
    };
    document.addEventListener('visibilitychange', perbarui);
    return () => document.removeEventListener('visibilitychange', perbarui);
  }, [muat]);

  return (
    <div className="halaman surat">
      <header className="surat-baris">
        <div>
          <h1 className="judul">{judul}</h1>
          <p role="status">{memuat ? 'Memeriksa status…' : waktu && `Terakhir diperbarui ${tanggalAngka(waktu.toISOString())} · ${jam.format(waktu)} WIB`}</p>
        </div>
        <button className="btn garis" onClick={muat} disabled={memuat}>{error && !memuat ? 'Coba lagi' : 'Perbarui status'}</button>
      </header>
      <Tabs items={[[SURAT, 'Ajukan surat', true], [RIWAYAT, 'Riwayat pengajuan']]} />
      {error && !memuat && (
        <p className="banner-galat" role="alert">Status belum bisa diperbarui. {data ? 'Data terakhir masih ditampilkan.' : 'Coba lagi atau kembali ke riwayat.'}</p>
      )}
      {!data && memuat ? <Muat /> : children}
    </div>
  );
}

function LabelStatus({ p }) {
  if (p.status !== 'draft') return <Badge nilai={p.status} />;
  return p.alasan_penolakan ? <Badge nilai="perlu_perbaikan" /> : <Badge nilai="draft" label="Draf" />;
}

function WaktuSurat({ p }) {
  const terkirim = tanggalStatus(p, 'diajukan');
  const terbit = tanggalStatus(p, 'diterbitkan') ?? p.surat?.diterbitkan_pada;
  return (
    <div className="surat-waktu">
      <span>Draf dibuat {tanggalAngka(p.dibuat_pada)}</span>
      {terkirim && <span>Terakhir diajukan {tanggalAngka(terkirim)}</span>}
      {terbit && <span>Terbit {tanggalAngka(terbit)}</span>}
    </div>
  );
}

function AksiSurat({ p, detail = false }) {
  const aksiDraf = p.alasan_penolakan ? 'Perbaiki' : 'Lanjutkan draf';
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  if (detail && p.status !== 'draft' && !p.surat) return null;

  async function unduh() {
    setSibuk(true);
    setGalat('');
    try {
      const nomor = p.surat.nomor_surat?.replaceAll('/', '-') ?? p.id;
      await unduhBerkas(`/mahasiswa/rekomendasi/${p.id}/surat`, `Surat Rekomendasi ${nomor}.pdf`);
    } catch {
      setGalat('Surat gagal diunduh. Periksa koneksi dan coba lagi.');
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div className="surat-aksi">
      {p.status === 'draft' && (
        <Link className="btn isi" to={`${SURAT}?draft=${p.id}`} aria-label={`${aksiDraf} untuk ${p.nama_perusahaan}`}>{aksiDraf}</Link>
      )}
      {p.surat && <button type="button" className="btn isi" onClick={unduh} disabled={sibuk} aria-label={sibuk ? 'Mengunduh…' : `Unduh surat untuk ${p.nama_perusahaan}`}>{sibuk ? 'Mengunduh…' : 'Unduh surat'}</button>}
      {!detail && <Link className="btn garis" to={`${RIWAYAT}/${p.id}`} aria-label={`Lihat detail ${p.nama_perusahaan}`}>Lihat detail</Link>}
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
    </div>
  );
}

export function RiwayatRekomendasi() {
  const { infoPeriode } = useOutletContext();
  const sumber = useApi('/mahasiswa/rekomendasi');
  const pengajuan = sumber.data?.pengajuan;
  return (
    <HalamanStatus judul="Riwayat surat rekomendasi" sumber={sumber}>
      {pengajuan?.length === 0 ? (
        <section>
          <h2>Belum ada pengajuan</h2>
          {jadwalMagang(infoPeriode).buka
            ? <Link className="btn isi" to={SURAT}>Ajukan surat baru</Link>
            : <Link className="btn garis" to="/dashboard">Lihat jadwal di dasbor</Link>}
        </section>
      ) : pengajuan && (
        <ul className="surat-daftar">
          {pengajuan.map((p) => (
            <li key={p.id}>
              <div>
                <h2>{p.nama_perusahaan}</h2>
                <p>{p.nomor}</p>
              </div>
              <LabelStatus p={p} />
              <WaktuSurat p={p} />
              {p.status === 'draft' && p.alasan_penolakan && <p className="surat-revisi">Catatan Admin Prodi — {p.alasan_penolakan}</p>}
              <AksiSurat p={p} />
            </li>
          ))}
        </ul>
      )}
    </HalamanStatus>
  );
}

export function DetailRekomendasi() {
  const { id } = useParams();
  const sumber = useApi(`/mahasiswa/rekomendasi/${id}`);
  const p = sumber.data;
  const lampiran = p?.dokumen_syarat?.filter((x) => x.berkas) ?? [];
  const revisi = p?.status === 'draft' && p.alasan_penolakan;
  return (
    <HalamanStatus judul="Detail surat rekomendasi" sumber={sumber}>
      <Link to={RIWAYAT} className="kembali">← Kembali ke riwayat</Link>
      {p && (
        <>
          <section className="surat-ringkas">
            <div>
              <div className="surat-baris"><h2>{p.nama_perusahaan}</h2><LabelStatus p={p} /></div>
              <p>{p.nomor}</p>
              <WaktuSurat p={p} />
              {revisi && <p className="surat-revisi"><strong>Catatan perbaikan dari Admin Prodi</strong>{revisi}</p>}
              {p.status === 'draft' && !revisi && <p>Draf belum dikirim ke Admin Prodi.</p>}
              {p.surat && <p>Nomor surat {p.surat.nomor_surat} · PDF dapat diunduh kapan saja.</p>}
            </div>
            <AksiSurat p={p} detail />
          </section>
          <div className="surat-ruang">
            <section>
              <h2>Data pengajuan</h2>
              <dl className="surat-data">
                <div><dt>Kepada / jabatan</dt><dd>{p.kepada}</dd></div>
                <div><dt>Jenis perusahaan</dt><dd>{p.kategori ?? 'Belum dipilih'}</dd></div>
                <div><dt>Alamat perusahaan</dt><dd>{p.alamat_perusahaan}</dd></div>
                <div><dt>Rencana magang</dt><dd>{rentang(p.tgl_mulai, p.tgl_selesai)}</dd></div>
              </dl>
              <h2>{p.status === 'draft' ? 'Lampiran draf' : 'Dokumen terkirim'}</h2>
              {lampiran.length === 0 ? <p>Belum ada dokumen.</p> : (
                <ul className="daftar-dok">
                  {lampiran.map((x) => (
                    <li key={x.jenis}><div>{x.label}<p>{x.berkas.nama}</p></div>
                      <TautanBerkas className="btn garis" path={`/mahasiswa/rekomendasi/${p.id}/dokumen/${x.jenis}`}>Lihat PDF</TautanBerkas>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <aside className="surat-panduan">
              <h2>Status pengajuan</h2>
              {revisi ? (
                <p>Perbaiki draf sesuai catatan Admin Prodi, lalu kirim kembali untuk diperiksa.</p>
              ) : (
                <Timeline langkah={LANGKAH} sudah={SUDAH[p.status]} riwayat={p.riwayat?.slice().reverse()} ditolak={p.status === 'ditolak'} alasan={p.alasan_penolakan || 'Hubungi Admin Prodi untuk keterangan lebih lanjut.'} />
              )}
              {!p.surat && p.status !== 'ditolak' && <p>Surat rekomendasi dapat diunduh setelah terbit.</p>}
            </aside>
          </div>
        </>
      )}
    </HalamanStatus>
  );
}
