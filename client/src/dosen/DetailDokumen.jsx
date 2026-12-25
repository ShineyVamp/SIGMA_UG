import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import { useKembaliDaftar } from '../components/daftar';
import Dialog from '../components/Dialog.jsx';
import { GagalDokumen, JENIS, waktuDokumen } from '../components/Dokumen.jsx';
import Muat from '../components/Muat.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import DaftarPratinjau from '../components/Pratinjau.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { hariJakarta, rentang, tanggalPanjang, ukuranBerkas } from '../format';

const AKSI = {
  setuju: ['Setujui dokumen?', 'Setujui dokumen', 'Dokumen disetujui'],
  perbaikan: ['Minta perbaikan', 'Kirim catatan', 'Catatan dikirim ke mahasiswa'],
  digital: ['Tandatangani laporan?', 'Tandatangani dan kirim', 'Laporan ditandatangani'],
  unggah: ['Periksa PDF sebelum mengirim', 'Kirim laporan bertanda tangan', 'Laporan dikirim ke mahasiswa'],
};

function PilihanPDF({ berkas }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const objek = URL.createObjectURL(berkas);
    setUrl(objek);
    return () => URL.revokeObjectURL(objek);
  }, [berkas]);

  return (
    <div className="dok-revisi">
      <strong>{berkas.name}</strong>
      <p>PDF · {ukuranBerkas(berkas.size)} · Belum dikirim</p>
      {url && <a className="dok-tautan" href={url} target="_blank" rel="noopener noreferrer">Pratinjau PDF di tab baru</a>}
    </div>
  );
}

function Keputusan({ data: d, muat }) {
  const [aksi, setAksi] = useState('');
  const [berkas, setBerkas] = useState(null);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const berjalan = useRef(false);
  const input = useRef(null);
  const dasar = `/dosen/bimbingan/${d.id}`;
  const nama = JENIS[d.jenis];
  const menunggu = ['menunggu', 'menunggu_ulang'].includes(d.status);
  const laporan = d.jenis === 'laporan_akhir' && d.status === 'disetujui';

  function buka(tujuan, file = null) {
    setGalat('');
    setBerkas(file);
    setAksi(tujuan);
  }

  function pilih(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf' || !file.size) return setGalat('Pilih PDF yang berisi laporan bertanda tangan.');
    if (file.size > 2 * 1024 * 1024) return setGalat('Pilih PDF berukuran maksimal 2 MB.');
    buka('unggah', file);
  }

  async function kirim(event) {
    event.preventDefault();
    if (berjalan.current) return;
    const form = new FormData(event.currentTarget);
    const catatan = form.get('catatan')?.trim();
    const batas = form.get('batas') || undefined;
    if (aksi === 'perbaikan' && catatan.length < 5) return setGalat('Tulis catatan minimal 5 karakter setelah spasi di awal dan akhir dihapus.');
    if (batas && batas < hariJakarta(new Date().toISOString())) return setGalat('Pilih hari ini atau sesudahnya menurut waktu Jakarta.');
    berjalan.current = true;
    setSibuk(true);
    setGalat('');
    try {
      if (aksi === 'unggah') {
        if (await berkas.slice(0, 4).text() !== '%PDF') throw new Error('Berkas tidak terbaca sebagai PDF. Batalkan dan pilih berkas lain.');
        await api(`${dasar}/laporan/ttd-unggah`, { method: 'POST', berkas });
      } else if (aksi === 'digital') {
        await api(`${dasar}/laporan/tanda-tangan`, { method: 'POST' });
      } else {
        const body = aksi === 'setuju' ? { setuju: true } : { setuju: false, catatan, batas_revisi: batas };
        await api(`${dasar}/dokumen/${d.jenis}/periksa`, { method: 'POST', body });
      }
      await muat();
      beritahu({ judul: AKSI[aksi][2], teks: `${nama} · ${d.mahasiswa.nama}` });
      buka('');
    } catch (e) {
      setGalat(e instanceof TypeError ? 'Koneksi terputus. Periksa status dokumen sebelum mencoba lagi.' : e.message);
    } finally {
      berjalan.current = false;
      setSibuk(false);
    }
  }

  return (
    <section className="dok-blok">
      <h2>{laporan ? 'Pengesahan laporan' : 'Pemeriksaan'}</h2>
      {d.catatan_dosen && (
        <div className="dok-revisi">
          <strong>Catatan pemeriksaan</strong>
          <p>{d.catatan_dosen}</p>
          {d.batas_revisi && <p>Batas revisi {tanggalPanjang(d.batas_revisi)}</p>}
        </div>
      )}
      {menunggu ? (
        <div className="dok-aksi">
          <button className="btn isi" onClick={() => buka('setuju')}>Setujui {nama.toLowerCase()}</button>
          <button className="btn garis" onClick={() => buka('perbaikan')}>Minta perbaikan</button>
        </div>
      ) : !laporan && (
        <p>{d.status === 'disetujui' ? 'Dokumen telah disetujui.' : d.status === 'perlu_perbaikan' ? 'Menunggu revisi dari mahasiswa.' : 'Pemeriksaan tersedia setelah mahasiswa mengirim dokumen.'}</p>
      )}
      {laporan && (d.ttd.ada ? (
        <>
          <p>Ditandatangani{d.ttd.pada && ` pada ${tanggalPanjang(d.ttd.pada)}`}. Mahasiswa dapat mengunduh salinan ini.</p>
          <TautanBerkas className="btn isi" path={`${dasar}/laporan/ttd`}>Lihat laporan bertanda tangan</TautanBerkas>
        </>
      ) : (
        <>
          <p>Pilih salah satu cara untuk mengirim salinan yang sudah disahkan kepada mahasiswa.</p>
          <h3>Tanda tangan digital</h3>
          <p>{d.penandatangan.nama} · {d.penandatangan.jabatan} · {d.penandatangan.prodi}</p>
          <p>Tanggal tanda tangan {tanggalPanjang(new Date().toISOString())}</p>
          <button className="btn isi" onClick={() => buka('digital')}>Tandatangani laporan</button>
          <h3>Sudah ditandatangani di luar SIGMA UG</h3>
          <p>Pilih PDF maksimal 2 MB. Anda dapat memeriksanya sebelum mengirim.</p>
          <input ref={input} type="file" accept="application/pdf" hidden onChange={pilih} />
          <button className="btn garis" onClick={() => input.current.click()}>Pilih PDF bertanda tangan</button>
        </>
      ))}
      {!aksi && galat && <p className="pesan galat" role="alert">{galat}</p>}
      {aksi && (
        <Dialog judul={AKSI[aksi][0]} onTutup={() => buka('')} sibuk={sibuk} lebar={540}>
          <form onSubmit={kirim} className="dok-keputusan">
            <p><strong>{d.mahasiswa.nama} · {d.mahasiswa.npm}</strong><br />{nama} · {d.nama_perusahaan}</p>
            {aksi === 'perbaikan' && (
              <>
                <label>Catatan perbaikan (wajib)
                  <textarea name="catatan" rows={4} required minLength={5} maxLength={500} disabled={sibuk} placeholder="Tuliskan bagian yang perlu diperbaiki" />
                </label>
                <label>Batas revisi (opsional, WIB)
                  <input name="batas" type="date" min={hariJakarta(new Date().toISOString())} disabled={sibuk} />
                </label>
              </>
            )}
            {aksi === 'setuju' && <p>Setelah disetujui, mahasiswa tidak dapat mengganti dokumen ini.</p>}
            {aksi === 'unggah' && <PilihanPDF berkas={berkas} />}
            {aksi === 'digital' && <p>SIGMA UG akan menandatangani laporan atas nama {d.penandatangan.nama}.</p>}
            {['unggah', 'digital'].includes(aksi) && <p>Mahasiswa akan dapat mengunduh laporan. Pengesahan tidak dapat dibatalkan.</p>}
            {galat && <p className="pesan galat" role="alert">{galat}</p>}
            <div className="dialog-aksi">
              <button type="button" className="btn garis" disabled={sibuk} onClick={() => buka('')}>Batal</button>
              <button type="submit" className="btn isi" disabled={sibuk}>{sibuk ? 'Memproses…' : AKSI[aksi][1]}</button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}

export default function DetailDokumen() {
  const { id, jenis } = useParams();
  const asal = useLocation().state?.daftar?.pathname;
  const tujuan = [
    ['/dosen', 'dasbor dosen'], ['/dosen/riwayat', 'riwayat monitoring'],
    [`/dosen/bimbingan/${id}`, 'detail mahasiswa'],
  ].find(([path]) => path === asal) ?? ['/dosen/monitoring', 'monitoring magang'];
  const daftar = useKembaliDaftar(tujuan[0]);
  const { data: d, error, muat } = useApi(`/dosen/monitoring/${id}/${jenis}`);
  const nama = JENIS[jenis];

  return (
    <div className="halaman dok admin-lebar">
      <Link {...daftar} className="kembali">Kembali ke {tujuan[1]}</Link>
      {error ? <GagalDokumen muat={muat}>Status dokumen belum dapat dimuat. {error.message}</GagalDokumen> : !d ? <Muat /> : (
        <>
          <header className="dok-blok">
            <h1 className="judul">Pemeriksaan {nama.toLowerCase()}</h1>
            <div className="dok-baris">
              <strong>{d.mahasiswa.nama} · {d.mahasiswa.npm}</strong>
              <Badge nilai={d.status} />
            </div>
            <p>Sistem Informasi · {d.nama_perusahaan} · {rentang(d.tgl_mulai, d.tgl_selesai)}</p>
          </header>
          <div className="dok-kolom">
            <section className="dok-blok">
              <h2>Unggahan mahasiswa</h2>
              <dl className="dok-waktu">
                <div><dt>Dikirim</dt><dd>{d.diunggah_pada ? waktuDokumen(d.diunggah_pada) : 'Belum dikirim'}</dd></div>
                <div><dt>Diperiksa terakhir</dt><dd>{d.diperiksa_pada ? waktuDokumen(d.diperiksa_pada) : 'Belum diperiksa'}</dd></div>
              </dl>
              {d.ada_berkas ? (
                <>
                  <p>{d.nama_berkas}</p>
                  <DaftarPratinjau key={`${d.id}-${jenis}-${d.diunggah_pada}`} ringkas judulPanel="Unggahan mahasiswa"
                    berkas={[{ kunci: jenis, label: nama, nama: d.nama_berkas, path: `/dosen/bimbingan/${id}/dokumen/${jenis}` }]} />
                </>
              ) : <p>Belum ada berkas PDF untuk dokumen ini.</p>}
            </section>
            <Keputusan key={`${d.id}-${jenis}`} data={d} muat={muat} />
          </div>
          <section>
            <h2>Riwayat pemeriksaan</h2>
            {d.riwayat.length === 0 ? <p className="kosong">Belum ada riwayat.</p> : <RiwayatStatus item={d.riwayat} />}
          </section>
        </>
      )}
    </div>
  );
}
