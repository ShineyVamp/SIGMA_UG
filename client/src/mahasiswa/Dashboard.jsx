import { Link, useOutletContext } from 'react-router-dom';
import { useApi } from '../api';
import { rentang, rentangOpsional, tanggalAngka, tanggalPanjang } from '../format';
import Badge from '../components/Badge.jsx';
import Muat from '../components/Muat.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import { jadwalMagang, SURAT, RIWAYAT, tanggalStatus } from './surat';
import './dashboard.css';

const namaJadwal = { pengajuan: 'Pengajuan surat rekomendasi', konversi: 'Pengajuan konversi SKS' };

function langkahBerikutnya(tugas, jadwal, pengajuan) {
  const konversi = jadwal.konversi?.status === 'dibuka';
  const draf = tugas.find((t) => t.tautan.startsWith(SURAT + '?draft='));
  const revisi = pengajuan?.find((p) => p.status === 'draft' && p.alasan_penolakan);
  const perbaikiProfil = tugas.find((t) => t.tautan === '/profil');
  const revisiLain = tugas.find((t) => t.tautan.startsWith('/konversi-sks/riwayat/') || t.tautan === '/dokumen-magang');
  const penerimaan = tugas.find((t) => t.tautan === '/konversi-sks');
  const id = revisi?.id ?? (draf && new URLSearchParams(draf.tautan.split('?')[1]).get('draft'));
  const lanjut = draf && {
    teks: revisi ? `${revisi.nama_perusahaan} · ${revisi.alasan_penolakan}` : draf.teks,
    tautan: jadwal.buka ? `${SURAT}?draft=${id}` : `${RIWAYAT}/${id}`,
    label: !jadwal.buka ? 'Lihat draf' : revisi ? 'Perbaiki surat' : 'Lanjutkan draf',
  };
  const utama = perbaikiProfil || (jadwal.buka && revisi && lanjut) || revisiLain
    || (jadwal.buka && lanjut) || (konversi && penerimaan);
  const lainnya = tugas.map((t) => {
    if (t === draf) return lanjut;
    if (t === penerimaan && !konversi) return { ...t, label: 'Lihat pilihan magang' };
    return t;
  }).filter((t) => t !== utama);
  if (utama) return { utama, lainnya };
  const aksi = jadwal.buka ? { tautan: SURAT, label: 'Ajukan surat baru' }
    : konversi ? { tautan: '/konversi-sks', label: 'Lihat konversi SKS' }
    : { tautan: '#jadwal-magang', label: 'Lihat jadwal' };
  return { utama: aksi, lainnya };
}

function Jadwal({ periode, infoPeriode, jadwal }) {
  return (
    <section className="dasbor-jadwal" id="jadwal-magang" tabIndex={-1}>
      <h2>Jadwal magang</h2>
      {jadwal.surat ? (
        <ul>
          {periode.jadwal.map((j) => (
            <li key={j.jenis}>
              <div>
                <strong>{namaJadwal[j.jenis] ?? j.jenis}</strong>
                <p>{rentang(j.buka, j.tutup)}</p>
              </div>
              <Badge nilai={j.status} />
            </li>
          ))}
          {periode.tgl_pengumuman && (
            <li><div><strong>Pengumuman dan konfirmasi penerimaan</strong><p>{tanggalPanjang(periode.tgl_pengumuman)}</p></div></li>
          )}
          {(periode.tgl_mulai_pelaksanaan || periode.tgl_selesai_pelaksanaan) && (
            <li><div><strong>Pelaksanaan magang</strong><p>{rentangOpsional(periode.tgl_mulai_pelaksanaan, periode.tgl_selesai_pelaksanaan)}</p></div></li>
          )}
          {periode.batas_laporan && (
            <li><div><strong>Pengumpulan dokumen dan laporan akhir</strong>
              <p>{periode.tgl_buka_dokumen ? rentang(periode.tgl_buka_dokumen, periode.batas_laporan) : `Batas ${tanggalPanjang(periode.batas_laporan)}`}</p>
            </div></li>
          )}
        </ul>
      ) : (
        <div>
          <p role="status">{jadwal.pesan}</p>
          {jadwal.gagal && <button className="btn garis" onClick={infoPeriode.muat}>Coba lagi</button>}
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  const { me, periode, infoPeriode } = useOutletContext();
  const { data: d, error, muat } = useApi('/mahasiswa/dashboard');
  const adaDraf = d?.tindakan.some((t) => t.tautan.startsWith(SURAT + '?draft='));
  const { data: daftar } = useApi(adaDraf ? '/mahasiswa/rekomendasi' : null);
  if (error) return (
    <div className="halaman dasbor">
      <h1 className="judul">Dasbor belum bisa dimuat</h1>
      <p role="alert">Periksa koneksi lalu muat kembali ringkasan magang.</p>
      <button className="btn isi" onClick={muat}>Coba lagi</button>
    </div>
  );
  if (!d) return <Muat />;

  const jadwal = jadwalMagang(infoPeriode);
  const { utama, lainnya } = langkahBerikutnya(d.tindakan, jadwal, daftar?.pengajuan);
  const periodeAktif = !jadwal.buka && jadwal.konversi?.status === 'dibuka'
    ? `Pengajuan konversi SKS dibuka sampai ${tanggalPanjang(jadwal.konversi.tutup)}.` : jadwal.pesan;

  return (
    <div className="halaman dasbor">
      <header className="dasbor-utama">
        <div>
          <h1>Halo, {me.nama.split(' ')[0]}</h1>
          <p>{utama.teks ?? periodeAktif}</p>
          {utama.teks && <p className="dasbor-periode">{periodeAktif}</p>}
        </div>
        {utama.tautan.startsWith('#')
          ? <a href={utama.tautan} className="btn kuning">{utama.label}</a>
          : <Link to={utama.tautan} className="btn kuning">{utama.label}</Link>}
      </header>

      {lainnya.length > 0 && (
        <section className="dasbor-tugas">
          <h2>Perlu tindakan</h2>
          <ul>{lainnya.map((t) => (
            <li key={t.tautan}><p>{t.teks}</p><Link to={t.tautan} className="btn garis">{t.label}</Link></li>
          ))}</ul>
        </section>
      )}

      <dl className="dasbor-ringkas">
        <div><dt>Batas magang</dt><dd>{d.sudah_magang} dari {d.batas_magang} kali</dd></div>
        <div><dt>Dosen pendamping</dt><dd>{d.dosen_pendamping ?? 'Belum ditetapkan'}</dd></div>
        <div><dt>Konversi ditetapkan</dt><dd>{d.sks_konversi} SKS</dd></div>
      </dl>

      <div className="dasbor-isi">
        <section>
          <div className="dasbor-judul"><h2>Surat rekomendasi terbaru</h2><Link to={RIWAYAT}>Lihat riwayat</Link></div>
          {d.pengajuan.length === 0 ? <p className="sub">Belum ada surat yang diajukan.</p> : (
            <ul className="dasbor-surat">
              {d.pengajuan.map((p) => {
                const surat = daftar?.pengajuan.find((item) => item.id === p.id);
                return (
                  <li key={p.id}>
                    <div>
                      <Link to={`${RIWAYAT}/${p.id}`}>{p.nama_perusahaan}<span className="sr"> · Lihat detail</span></Link>
                      <p>{tanggalAngka(tanggalStatus(surat, 'diajukan') ?? p.tanggal)}</p>
                    </div>
                    <Badge nilai={p.status} />
                    {p.surat_tersedia && <TautanBerkas className="btn garis" path={`/mahasiswa/rekomendasi/${p.id}/surat`}>Unduh surat</TautanBerkas>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <Jadwal periode={periode} infoPeriode={infoPeriode} jadwal={jadwal} />
      </div>
    </div>
  );
}
