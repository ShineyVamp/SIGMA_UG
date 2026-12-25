import { useRef, useState } from 'react';
import { api, useApi } from '../api';
import Muat from '../components/Muat.jsx';
import { tanggalAngka } from '../format';
import { DialogPengaturan } from './Pengaturan.jsx';
import { GagalMuat } from './Tindakan.jsx';

const EVENT_NAMA = {
  pengajuan_terkirim: 'Pengajuan Rekomendasi',
  surat_terbit: 'Surat Rekomendasi Terbit',
  rekomendasi_perbaikan: 'Perbaikan Rekomendasi',
  rekomendasi_ditolak: 'Penolakan Rekomendasi',
  konversi_terkirim: 'Pengajuan Konversi',
  konversi_ditolak: 'Penolakan Konversi',
  surat_konversi_terbit: 'Surat Konversi Terbit',
  dosen_ditetapkan: 'Penugasan Dosen',
  dokumen_disetujui: 'Dokumen Disetujui',
  dokumen_perbaikan: 'Perbaikan Dokumen',
  laporan_ditandatangani: 'Laporan Ditandatangani',
};

const path = '/admin/notifikasi-email';

function Cakupan({ data, terbatas, filter, terlihat }) {
  const gagal = data.filter((n) => n.status_kirim === 'gagal');
  const penerima = new Set(gagal.slice(-100).map((n) => n.email));
  return (
    <>
      <p>Server akan mencoba mengirim ulang <strong>maksimal 100 email gagal paling lama dari seluruh riwayat</strong>. Satu penerima bisa mendapat beberapa email.</p>
      <div className="banner-peringatan">
        <strong>Filter daftar tidak membatasi pengiriman.</strong>
        {filter && <p>Hasil pencarian dan filter saat ini memuat {terlihat} email gagal.</p>}
        {terbatas ? (
          <p>Dari 200 catatan terbaru, {gagal.length} email gagal. Email yang lebih lama bisa ikut diproses. Daftar penerima lengkap belum tersedia.</p>
        ) : <p>Menurut data terakhir, {Math.min(gagal.length, 100)} email akan dikirim ke {penerima.size} alamat.</p>}
      </div>
      {!terbatas && (
        <details>
          <summary>Lihat alamat tujuan</summary>
          <ul>{[...penerima].map((email) => <li key={email}>{email}</li>)}</ul>
        </details>
      )}
      <p>Untuk satu email saja, pilih Batal lalu gunakan Kirim ulang pada baris penerima.</p>
    </>
  );
}

function TindakLanjut({ item }) {
  return (
    <p className="pesan galat">Periksa alamat {item.email}, lalu coba lagi. Jika masih gagal, laporkan nomor pengiriman #{item.id_notifikasi} dan alamat tujuan ke pengelola sistem.</p>
  );
}

export default function NotifikasiEmail() {
  const [cari, setCari] = useState('');
  const [status, setStatus] = useState('semua');
  const [dialog, setDialog] = useState(null);
  const [hasil, setHasil] = useState(null);
  const kabar = useRef(null);
  const { data, error, muat, memuat } = useApi(path);
  const stat = data?.stat;
  const kata = cari.trim().toLowerCase();
  const filter = !!kata || status !== 'semua';
  const daftar = data?.data.filter((x) => (status === 'semua' || status === x.status_kirim)
    && [x.nama, x.email, x.subjek, x.jenis_event, EVENT_NAMA[x.jenis_event]].some((v) => v?.toLowerCase().includes(kata)));
  const massal = dialog === 'massal';
  const terbatas = stat?.total === 200;
  const tutup = () => setDialog(null);

  async function kirim() {
    const url = massal ? `${path}/kirim-ulang-gagal` : `${path}/${dialog.id_notifikasi}/kirim-ulang`;
    let r;
    try {
      r = await api(url, { method: 'POST' });
    } catch {
      const rujukan = massal ? 'pengiriman massal' : `pengiriman #${dialog.id_notifikasi} ke ${dialog.email}`;
      throw new Error(`Hasil ${rujukan} belum dapat dipastikan. Tutup dialog dan muat ulang log sebelum mencoba lagi. Jika masalah berlanjut, laporkan ${rujukan} ke pengelola sistem.`);
    }
    if (massal) {
      setHasil({
        gagal: r.gagal > 0,
        teks: r.total ? `${r.terkirim} dari ${r.total} email terkirim. ${r.gagal} masih gagal.` : 'Tidak ada email gagal saat pengiriman dimulai.',
      });
    } else {
      setHasil({
        gagal: !r.ok, item: dialog,
        teks: r.ok ? `Email #${dialog.id_notifikasi} terkirim ke ${dialog.email}.` : `Pengiriman #${dialog.id_notifikasi} masih gagal.`,
      });
    }
    await muat();
    tutup();
    requestAnimationFrame(() => kabar.current?.focus());
  }

  return (
    <div className="halaman atur admin-lebar">
      <header>
        <h1 className="judul">Log Pengiriman Email</h1>
        <p className="sub">Telusuri hingga 200 notifikasi terbaru. Periksa alamat tujuan sebelum mengirim ulang.</p>
      </header>
      {hasil && (
        <div ref={kabar} tabIndex={-1} className={hasil.gagal ? 'banner-peringatan' : 'banner-ok'} role={hasil.gagal ? 'alert' : 'status'}>
          <strong>{hasil.teks}</strong>
          {hasil.gagal && (hasil.item ? <TindakLanjut item={hasil.item} /> : (
            <p>Periksa alamat tujuan pada email berstatus Gagal dan coba lagi satu per satu. Jika catatan tidak terlihat atau pengiriman tetap gagal, laporkan hasil ini ke pengelola sistem.</p>
          ))}
        </div>
      )}
      {error ? <GagalMuat judul="Log pengiriman belum bisa dimuat." muat={muat} memuat={memuat} /> : !data ? <Muat /> : (
        <>
          <section className="atur-antara atur-log">
            <div>
              <h2>{stat.total} catatan terbaru</h2>
              <p>{stat.terkirim} terkirim · <strong>{stat.gagal} gagal</strong> · Semua penerima</p>
            </div>
            {(stat.gagal > 0 || terbatas) && <button className="btn garis" onClick={() => setDialog('massal')}>Tinjau kirim ulang massal</button>}
          </section>
          <section>
            <div className="atur-filter">
              <label>Cari nama, email, subjek atau peristiwa
                <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} />
              </label>
              <label>Status pengiriman
                <select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="semua">Semua status</option>
                  <option value="terkirim">Terkirim</option>
                  <option value="gagal">Gagal</option>
                </select>
              </label>
              <button className="btn garis" disabled={!filter} onClick={() => { setStatus('semua'); setCari(''); }}>Hapus filter</button>
            </div>
            <h2 aria-live="polite">{daftar.length} email ditampilkan</h2>
            {!daftar.length && <p className="kosong">{filter ? 'Tidak ada email yang cocok. Ubah pencarian atau hapus filter.' : 'Belum ada pengiriman email.'}</p>}
            <ul className="atur-daftar">
              {daftar.map((x) => (
                <li key={x.id_notifikasi} className="atur-baris atur-email">
                  <div>
                    <strong>{x.nama}</strong>
                    <p>{x.email}</p>
                  </div>
                  <div>
                    <strong>{x.subjek}</strong>
                    <p className="sub">#{x.id_notifikasi} · {EVENT_NAMA[x.jenis_event] ?? x.jenis_event}</p>
                  </div>
                  <div className="atur-status">
                    <span className={`badge ${x.status_kirim === 'terkirim' ? 'hijau' : 'merah'}`}>{x.status_kirim === 'terkirim' ? 'Terkirim' : 'Gagal'}</span>
                    {x.dikirim_pada && <span>{tanggalAngka(x.dikirim_pada)}</span>}
                  </div>
                  {x.status_kirim === 'gagal' && (
                    <button className="btn garis" onClick={() => setDialog(x)}>
                      Kirim ulang<span className="sr"> {x.subjek} ke {x.email} · #{x.id_notifikasi}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
          {dialog && (
            <DialogPengaturan judul={massal ? 'Kirim ulang email gagal?' : 'Kirim ulang satu email?'} lebar={560}
              tombol={massal ? 'Kirim ulang massal' : 'Kirim ulang email'} tutup={tutup} simpan={kirim}>
              {massal ? (
                <Cakupan data={data.data} terbatas={terbatas} filter={filter} terlihat={daftar.filter((x) => x.status_kirim === 'gagal').length} />
              ) : (
                <>
                  <p><strong>{dialog.nama}</strong><br />{dialog.email}</p>
                  <p>#{dialog.id_notifikasi} · {dialog.subjek}</p>
                  <p className="sub">Jika alamat keliru, batalkan tindakan dan hubungi pengelola sistem.</p>
                </>
              )}
            </DialogPengaturan>
          )}
        </>
      )}
    </div>
  );
}
