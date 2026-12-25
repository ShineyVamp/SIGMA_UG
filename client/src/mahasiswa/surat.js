import { tanggalPanjang } from '../format';

export const SURAT = '/surat-rekomendasi';
export const RIWAYAT = SURAT + '/riwayat';

export function jadwalMagang(info) {
  const { data, gagal, memuat } = info;
  if (memuat) return { pesan: 'Memeriksa jadwal magang…' };
  const jadwal = Array.isArray(data?.jadwal) ? data.jadwal : [];
  const surat = jadwal.find((j) => j?.jenis === 'pengajuan');
  const konversi = jadwal.find((j) => j?.jenis === 'konversi');
  const lengkap = surat && data.min_ipk != null && jadwal.every((j) =>
    ['dibuka', 'akan_dibuka', 'ditutup'].includes(j?.status) && j.buka && j.tutup
  );
  if (gagal || (data?.tersedia && !lengkap)) {
    return { gagal: true, pesan: 'Jadwal magang belum bisa dimuat.' };
  }
  if (!data?.tersedia) return { pesan: 'Admin Prodi belum mengumumkan periode magang.' };
  const buka = surat.status === 'dibuka';
  const pesan = buka ? `Pengajuan surat dibuka sampai ${tanggalPanjang(surat.tutup)}.`
    : surat.status === 'akan_dibuka' ? `Pengajuan surat dibuka mulai ${tanggalPanjang(surat.buka)}.`
    : `Pengajuan surat ditutup pada ${tanggalPanjang(surat.tutup)}.`;
  return { surat, konversi, buka, pesan };
}

export function tanggalStatus(p, status) {
  return p?.riwayat?.findLast((r) => r.status === status)?.pada;
}
