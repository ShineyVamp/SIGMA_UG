import ProgresDokumen from './ProgresDokumen.jsx';
import { tanggalAngka } from '../format';
import './dokumen.css';

export const JENIS = {
  logbook: 'Logbook',
  laporan_akhir: 'Laporan akhir',
  nilai_mitra: 'Nilai akhir mitra',
  sertifikat: 'Sertifikat magang',
};

export function statusDokumen(dokumen) {
  if (dokumen.status === 'menunggu' &&
      (dokumen.menunggu_ulang || dokumen.riwayat?.some((x) => x.judul === 'Perlu perbaikan'))) return 'menunggu_ulang';
  return dokumen.status;
}

const jam = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });

export function waktuDokumen(pada) {
  if (!pada) return 'Tanggal tidak tersedia';
  return pada.length > 10 ? `${tanggalAngka(pada)} · ${jam.format(new Date(pada))} WIB` : tanggalAngka(pada);
}

export function Persetujuan({ disetujui, total, nama }) {
  return (
    <div className="dok-progres">
      <span>{disetujui} dari {total} dokumen wajib disetujui</span>
      <ProgresDokumen disetujui={disetujui} total={total} nama={nama} />
    </div>
  );
}

export function GagalDokumen({ muat, children }) {
  return (
    <div className="dok-baris banner-galat" role="alert">
      <p>{children}</p>
      <button type="button" className="btn garis" onClick={muat}>Coba lagi</button>
    </div>
  );
}
