import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import { GagalDokumen, JENIS, Persetujuan, statusDokumen } from '../components/Dokumen.jsx';
import Muat from '../components/Muat.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import Tabs from '../components/Tabs.jsx';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import Upload from '../components/Upload.jsx';
import { rentang, sisaHari, tanggalAngka, tanggalPanjang } from '../format';
import './mahasiswa.css';

const dasar = '/mahasiswa/dokumen-magang';
const tabDokumen = (tab) => [
  [tab === 'ringkasan' ? '/dokumen-magang/ringkasan' : '/dokumen-magang', 'Ringkasan', true],
  ['/dokumen-magang/logbook', 'Logbook'],
  ['/dokumen-magang/laporan-akhir', 'Laporan Akhir'],
  ['/dokumen-magang/dokumen-mitra', 'Dokumen Mitra'],
  ['/dokumen-magang/monitoring', 'Monitoring'],
];
const TAUTAN = {
  logbook: 'logbook', laporan_akhir: 'laporan-akhir',
  nilai_mitra: 'dokumen-mitra#nilai_mitra', sertifikat: 'dokumen-mitra#sertifikat',
};

function PanduanLaporan() {
  return (
    <p className="dok-teks">
      Siapkan tanda tangan mitra sesuai pedoman prodi. Jika dosen sudah menandatangani laporan di luar sistem, unggah PDF dengan kedua tanda tangan.
      Jika pengesahan dilakukan di SIGMA UG, dosen memeriksa laporan yang Anda unggah, lalu menandatanganinya setelah disetujui.
    </p>
  );
}

function LaporanSah() {
  return (
    <UnduhBerkas path={`${dasar}/laporan_akhir/ttd`} nama="Laporan akhir bertanda tangan.pdf" className="btn isi" label="dari dosen">
      Unduh laporan bertanda tangan
    </UnduhBerkas>
  );
}

function Catatan({ dokumen }) {
  return (
    <div className="dok-revisi">
      <strong>Catatan dosen</strong>
      <p>{dokumen.catatan_dosen || 'Perbaiki dokumen sesuai arahan dosen pendamping.'}</p>
      {dokumen.batas_revisi && <p>Batas revisi {tanggalPanjang(dokumen.batas_revisi)}</p>}
    </div>
  );
}

function BlokDokumen({ data, jenis, muat, children }) {
  const d = data.dokumen.find((x) => x.jenis === jenis);
  const nama = JENIS[jenis];
  const disetujui = d.status === 'disetujui';
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== '#' + jenis) return;
    const tujuan = document.getElementById(jenis);
    tujuan.focus({ preventScroll: true });
    tujuan.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [hash, jenis]);

  async function unggah(berkas) {
    await api(`${dasar}/${jenis}`, { method: 'POST', berkas });
    await muat();
    beritahu({ judul: `${nama} terunggah`, teks: 'Menunggu pemeriksaan dosen pendamping.' });
  }

  return (
    <section className="dok-blok" id={jenis} tabIndex={-1} aria-labelledby={`judul-${jenis}`}>
      <div className="dok-baris">
        <h2 id={`judul-${jenis}`}>{nama}</h2>
        <Badge nilai={statusDokumen(d)} />
      </div>
      {d.status === 'perlu_perbaikan' && <Catatan dokumen={d} />}
      {children}
      {disetujui && <p>Dokumen sudah disetujui dan tidak dapat diganti.</p>}
      {d.berkas && !disetujui && !data.batas_lewat && <p className="sub">Pilih Ganti untuk mengunggah PDF baru, maksimal 2 MB.</p>}
      <Upload key={jenis} label={nama} berkas={d.berkas} tautan={`${dasar}/${jenis}/berkas`}
        terkunci={disetujui || data.batas_lewat} onPilih={unggah} />
    </section>
  );
}

function LaporanAkhir({ data, muat }) {
  const d = data.dokumen.find((x) => x.jenis === 'laporan_akhir');
  return (
    <div className="dok-kolom">
      <BlokDokumen data={data} jenis="laporan_akhir" muat={muat}>
        <PanduanLaporan />
        {data.template_laporan_tersedia ? (
          <UnduhBerkas path={`${dasar}/laporan_akhir/template`} nama={data.template_laporan_nama} label="dari prodi">Unduh templat laporan akhir</UnduhBerkas>
        ) : <p>Prodi belum menyediakan templat laporan akhir.</p>}
        {d.berkas && <h3>Unggahan Anda</h3>}
      </BlokDokumen>
      <section className="dok-blok">
        <h2>Pengesahan dosen</h2>
        <p>{data.dosen_pendamping ?? 'Dosen pendamping belum ditetapkan.'}</p>
        {d.ada_ttd ? (
          <>
            <p>Sudah ditandatangani{d.ditandatangani_pada && ` pada ${tanggalPanjang(d.ditandatangani_pada)}`}.</p>
            <LaporanSah />
          </>
        ) : <p>Salinan bertanda tangan belum tersedia di SIGMA UG.</p>}
      </section>
    </div>
  );
}

function DaftarDokumen({ data, monitoring }) {
  const daftar = [...data.dokumen].sort((a, b) => Number(b.status === 'perlu_perbaikan') - Number(a.status === 'perlu_perbaikan'));
  return (
    <section>
      <h2>{monitoring ? 'Pemeriksaan dokumen' : 'Pengumpulan dokumen'}</h2>
      <ul className="dok-daftar">
        {daftar.map((d) => {
          const nama = JENIS[d.jenis];
          const revisi = d.status === 'perlu_perbaikan';
          const aksi = !data.batas_lewat && revisi ? 'Perbaiki' : !data.batas_lewat && !d.berkas ? 'Unggah' : 'Buka';
          return (
            <li key={d.jenis} className="dok-item">
              <div>
                <h3>{nama}{!d.wajib && ' (opsional)'}</h3>
                {monitoring && (
                  <>
                    <p>Pemeriksa · {d.pemeriksa ?? data.dosen_pendamping ?? 'Belum ditetapkan'}</p>
                    {d.diunggah_pada && <p>Diunggah {tanggalAngka(d.diunggah_pada)}</p>}
                    {d.diperiksa_pada && <p>Diperiksa {tanggalAngka(d.diperiksa_pada)}</p>}
                  </>
                )}
                {revisi && <Catatan dokumen={d} />}
                {!revisi && monitoring && d.catatan_dosen && <p>{d.catatan_dosen}</p>}
              </div>
              <Badge nilai={statusDokumen(d)} />
              <div className="dok-aksi">
                {(!monitoring || !d.berkas || revisi) && (
                  <Link className={revisi && !data.batas_lewat ? 'btn isi' : 'btn garis'} to={`/dokumen-magang/${TAUTAN[d.jenis]}`}>
                    {aksi} {nama.toLowerCase()}
                  </Link>
                )}
                {monitoring && d.berkas && (
                  <TautanBerkas className="btn garis" label={`Lihat unggahan ${nama}`} path={`${dasar}/${d.jenis}/berkas`}>Lihat unggahan</TautanBerkas>
                )}
                {d.jenis === 'laporan_akhir' && d.ada_ttd && <LaporanSah />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Gambaran({ data, monitoring }) {
  const sisa = data.batas_laporan ? sisaHari(data.batas_laporan) : null;
  return (
    <>
      {!monitoring && (
        <dl className="dok-meta">
          <div><dt>Perusahaan</dt><dd>{data.perusahaan}</dd></div>
          <div><dt>Dosen pendamping</dt><dd>{data.dosen_pendamping ?? 'Belum ditetapkan'}</dd></div>
          <div><dt>Periode magang</dt><dd>{rentang(data.tgl_mulai, data.tgl_selesai)}</dd></div>
        </dl>
      )}
      <div className="dok-baris dok-sorot">
        <Persetujuan disetujui={data.wajib_disetujui} total={data.wajib_total} />
        {data.selesai ? <p>Pengumpulan selesai{data.tanggal_selesai && ` pada ${tanggalPanjang(data.tanggal_selesai)}`}.</p> : (
          <p>Batas pengumpulan · {sisa === null ? 'Belum ditetapkan' : `${tanggalPanjang(data.batas_laporan)} (${sisa < 0 ? 'sudah lewat' : sisa === 0 ? 'hari ini' : `sisa ${sisa} hari`})`}</p>
        )}
      </div>
      <DaftarDokumen data={data} monitoring={monitoring} />
      {!monitoring && <section className="dok-blok"><h2>Tanda tangan laporan akhir</h2><PanduanLaporan /></section>}
    </>
  );
}

export default function DokumenMagang() {
  const { tab } = useParams();
  const { data, error, muat } = useApi(dasar);
  return (
    <div className="halaman dok">
      <header className="halaman-kepala">
        <div>
          <h1 className="judul">Dokumen Magang</h1>
          <p className="sub">Kumpulkan dokumen dan pantau hasil pemeriksaan dosen pendamping.</p>
        </div>
        <TautanBerkas className="btn garis" path={`${dasar}/pedoman`}>Baca atau unduh pedoman magang SI</TautanBerkas>
      </header>
      <Tabs items={tabDokumen(tab)} />
      {error ? <GagalDokumen muat={muat}>Dokumen belum bisa dimuat. {error.message}</GagalDokumen> : !data ? <Muat /> : !data.ada_magang ? (
        <section className="dok-blok">
          <h2>Belum ada magang yang berjalan</h2>
          <p>Dokumen dapat dikumpulkan setelah pengajuan konversi SKS Anda dikirim.</p>
          <Link className="btn isi" to="/konversi-sks">Ke konversi SKS</Link>
        </section>
      ) : (
        <>
          {data.batas_lewat && <p className="banner-peringatan">Batas pengumpulan sudah lewat. Hubungi Admin Prodi jika ada dokumen yang perlu diperbaiki.</p>}
          {{
            ringkasan: <Gambaran data={data} />,
            monitoring: <Gambaran data={data} monitoring />,
            logbook: <BlokDokumen data={data} jenis="logbook" muat={muat}><p>Logbook bersifat opsional. Gunakan format perusahaan tempat Anda magang.</p></BlokDokumen>,
            'laporan-akhir': <LaporanAkhir data={data} muat={muat} />,
            'dokumen-mitra': (
              <>
                <BlokDokumen data={data} jenis="nilai_mitra" muat={muat}><p>Unggah hasil penilaian mitra secara terpisah dari laporan akhir.</p></BlokDokumen>
                <BlokDokumen data={data} jenis="sertifikat" muat={muat}><p>Unggah sertifikat magang dari perusahaan.</p></BlokDokumen>
              </>
            ),
          }[tab ?? 'ringkasan'] ?? <p>Halaman dokumen tidak ditemukan.</p>}
        </>
      )}
    </div>
  );
}
