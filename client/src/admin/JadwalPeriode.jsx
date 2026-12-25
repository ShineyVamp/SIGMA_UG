import { useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAksi } from '../api';
import { tanggalPanjang } from '../format';
import Muat from '../components/Muat.jsx';

const STATUS = { aktif: ['Aktif', 'hijau'], draft: ['Draf', 'abu'], selesai: ['Selesai', 'abu'] };

export function useSimpanPeriode() {
  const { jalan, sibuk, galat } = useAksi();
  const berjalan = useRef(false);
  async function simpan(aksi, pesan) {
    if (berjalan.current) return;
    berjalan.current = true;
    try {
      return await jalan(aksi, pesan);
    } finally {
      berjalan.current = false;
    }
  }
  return { jalan: simpan, sibuk, galat };
}

export function StatusPeriodeAdmin({ periode }) {
  const { data, pesan } = useOutletContext();
  const [teks, warna] = STATUS[periode.status_tampil];
  return (
    <div className="periode-status">
      <span className={`badge ${warna}`}>{teks}</span>
      {!pesan && data?.id_periode === periode.id_periode && <small>Di beranda</small>}
    </div>
  );
}

export function MuatPeriode({ error, muat, memuat }) {
  return error && !memuat ? (
    <div className="admin-gagal" role="alert">
      <p>{error.message}</p>
      <button className="btn garis" onClick={muat}>Coba lagi</button>
    </div>
  ) : <Muat />;
}

export function setelahSurat(tutup) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tutup)) return '';
  const tanggal = new Date(`${tutup}T00:00:00Z`);
  tanggal.setUTCDate(tanggal.getUTCDate() + 1);
  return tanggal.toISOString().slice(0, 10);
}

function rentang(mulai, akhir) {
  if (mulai && mulai === akhir) return tanggalPanjang(mulai);
  if (mulai && akhir) return `${tanggalPanjang(mulai)} – ${tanggalPanjang(akhir)}`;
  if (mulai) return `Mulai ${tanggalPanjang(mulai)}`;
  if (akhir) return `Paling lambat ${tanggalPanjang(akhir)}`;
  return 'Belum ditentukan';
}

export function JadwalPeriode({ periode: p }) {
  const mulai = p.tgl_buka_konversi || (p.batas_konversi && setelahSurat(p.tgl_tutup));
  return (
    <dl className="periode-jadwal">
      <div><dt>Surat rekomendasi</dt><dd>{rentang(p.tgl_buka, p.tgl_tutup)}</dd></div>
      <div>
        <dt>Konversi SKS</dt>
        <dd>
          {rentang(mulai, p.batas_konversi)}
          {mulai && <small>{p.tgl_buka_konversi ? 'Tanggal buka ditentukan admin' : 'Otomatis dibuka sehari setelah pengajuan surat ditutup'}</small>}
        </dd>
      </div>
      <div><dt>Dokumen magang</dt><dd>{rentang(p.tgl_buka_dokumen, p.batas_laporan)}</dd></div>
      <div><dt>Pengumuman / konfirmasi</dt><dd>{p.tgl_pengumuman ? tanggalPanjang(p.tgl_pengumuman) : 'Belum ditentukan'}</dd></div>
      <div><dt>Pelaksanaan magang</dt><dd>{rentang(p.tgl_mulai_pelaksanaan, p.tgl_selesai_pelaksanaan)}</dd></div>
    </dl>
  );
}

export const identitas = (p) => [p.tahun_akademik, p.semester && `Semester ${p.semester}`, `Gelombang ${p.gelombang}`].filter(Boolean).join(' · ');

export function RingkasanPeriode({ periode: p, status }) {
  const { data, pesan } = useOutletContext();
  const sebelumnya = data?.id_periode;
  let dampak;
  if (status === 'draft') {
    dampak = p.status === 'dipublikasikan'
      ? 'Periode kembali menjadi draf. Beranda akan memakai periode terbit terbaru yang tersisa, jika ada.'
      : 'Jadwal disimpan sebagai draf. Mahasiswa belum bisa melihatnya.';
  } else if (pesan && p.id_periode) {
    dampak = 'Periode berjalan belum bisa diperiksa. Beranda hanya menampilkan periode terbit yang paling baru dibuat.';
  } else if (sebelumnya > p.id_periode) {
    dampak = 'Periode ini dipublikasikan. Beranda tetap menampilkan periode yang dibuat lebih baru.';
  } else {
    dampak = 'Jadwal dan syarat ini akan tampil di beranda. Mahasiswa bisa mengajukan sesuai tanggal yang tercantum.';
  }

  return (
    <div className="periode-ringkasan">
      <div>
        <strong>{p.nama_periode || p.tahun_akademik}</strong>
        <p>{identitas(p)}</p>
      </div>
      <JadwalPeriode periode={p} />
      <p>Minimal semester {p.min_semester} · IPK minimal {Number(p.min_ipk).toFixed(2).replace('.', ',')}</p>
      <p className="periode-catatan">{dampak}</p>
    </div>
  );
}
