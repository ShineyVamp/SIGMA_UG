import { useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Muat from '../components/Muat.jsx';
import Upload from '../components/Upload.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';

const KONVERSI = '/mahasiswa/konversi';
const MANDIRI = '/mahasiswa/penerimaan';

export function Kendala({ judul, pesan, coba, tujuan = '/konversi-sks', label = 'Kembali ke pilihan jalur' }) {
  return (
    <div className="halaman sks">
      <h1>{judul}</h1>
      <p role="alert">{pesan}</p>
      <div className="sks-aksi">
        {coba && <button className="btn isi" onClick={coba}>Coba lagi</button>}
        <Link className="btn garis" to={tujuan}>{label}</Link>
      </div>
    </div>
  );
}

export function SumberMagang({ mandiri = false, Formulir }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { infoPeriode, periode } = useOutletContext();
  const rujukan = id ?? params.get('pengajuan');
  const valid = /^[1-9]\d*$/.test(rujukan) && Number.isSafeInteger(Number(rujukan));
  const dasar = mandiri ? MANDIRI : KONVERSI;
  const sumber = useApi(!valid ? null : id ? `${dasar}/${id}` : KONVERSI);

  if (sumber.memuat) return <Muat />;
  if (sumber.error) return <Kendala judul="Pengajuan belum bisa dibuka" pesan={sumber.error.message} coba={sumber.muat} />;
  if (id) {
    const data = sumber.data;
    if (!data || String(data.id) !== id) return <Kendala judul="Pengajuan tidak ditemukan" pesan="Pilih kembali pengajuan dari daftar." />;
    if (!mandiri && !['draft', 'ditolak'].includes(data.status)) {
      return <Kendala judul="Pengajuan sudah dikirim" pesan={`${data.nama_perusahaan} · ${data.nomor}`}
        tujuan={`/konversi-sks/riwayat/${id}`} label="Lihat status pengajuan" />;
    }
    return <Formulir key={id} awal={data} dasar={dasar} />;
  }

  const surat = sumber.data?.siap_diajukan.find((p) => String(p.id) === rujukan);
  if (!surat?.nama_perusahaan) {
    return <Kendala judul="Pilih ulang surat rekomendasi" pesan="Surat tidak tersedia atau sudah digunakan. Periksa pengajuan yang sudah ada sebelum memilih surat lain." />;
  }
  if (!mandiri) {
    if (infoPeriode.memuat) return <Muat />;
    if (infoPeriode.gagal) return <Kendala judul="Jadwal belum bisa diperiksa" pesan={infoPeriode.pesan} coba={infoPeriode.muat} />;
    if (!periode?.jadwal?.some((j) => j.jenis === 'konversi' && j.status === 'dibuka')) {
      return <Kendala judul="Periode konversi tidak dibuka" pesan="Pengajuan baru dapat dibuat saat periode konversi dibuka." />;
    }
  }
  return <Formulir key={`baru-${rujukan}`} surat={surat} dasar={dasar} />;
}

export function usePenerimaan({ awal, surat, dasar }) {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const berjalan = useRef(false);
  const [data, setData] = useState(awal);
  const [form, setForm] = useState({
    posisi: awal?.posisi ?? '', tgl_mulai: awal?.tgl_mulai ?? '', tgl_selesai: awal?.tgl_selesai ?? '',
  });
  const [aktif, setAktif] = useState('');
  const [galat, setGalat] = useState('');
  const [yakin, setYakin] = useState(false);
  const [hapus, setHapus] = useState(false);
  const [berhasil, setBerhasil] = useState(false);
  const perusahaan = data?.nama_perusahaan ?? surat.nama_perusahaan;
  const berubah = !data || Object.keys(form).some((k) => form[k] !== data[k]);
  const path = data && `${dasar}/${data.id}`;

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setYakin(false);
    setHapus(false);
    setGalat('');
  }

  // Unggah, simpan dan kirim berbagi satu kunci sejak sebelum permintaan pertama.
  async function jalankan(aksi, proses) {
    if (berjalan.current) return;
    berjalan.current = true;
    setAktif(aksi);
    setGalat('');
    try {
      await proses();
    } catch (err) {
      if (aksi === 'unggah') throw err;
      setGalat(err.message);
    } finally {
      berjalan.current = false;
      setAktif('');
    }
  }

  async function simpan() {
    if (!formRef.current.reportValidity() || !form.posisi.trim()) throw new Error('Lengkapi posisi dan tanggal magang terlebih dahulu.');
    if (!berubah) return data;
    const body = { ...form, posisi: form.posisi.trim(), id_pengajuan: data?.id_pengajuan ?? surat.id };
    const hasil = await api(path ?? dasar, { method: data ? 'PUT' : 'POST', body });
    setData(hasil);
    setForm({ posisi: hasil.posisi, tgl_mulai: hasil.tgl_mulai, tgl_selesai: hasil.tgl_selesai });
    return hasil;
  }

  function unggah(jenis) {
    return (file) => jalankan('unggah', async () => {
      setYakin(false);
      setHapus(false);
      const draf = jenis === 'silabus' ? data : await simpan();
      try {
        setData(await api(`${dasar}/${draf.id}/${jenis}`, { method: 'POST', berkas: file }));
      } catch (err) {
        throw new Error(`${err.message} Pilih ulang PDF untuk mencoba lagi.`);
      }
    });
  }

  function simpanDraf() {
    jalankan('simpan', async () => {
      await simpan();
      beritahu({ judul: 'Draf tersimpan', teks: `Lanjutkan pengajuan ${perusahaan} dari pilihan jalur.` });
      navigate('/konversi-sks', { replace: true });
    });
  }

  function kirim() {
    if (!yakin || !data?.surat_penerimaan || (dasar === KONVERSI && !data.silabus)) return;
    jalankan('kirim', async () => {
      if (dasar === MANDIRI) await simpan();
      setData(await api(`${path}/kirim`, { method: 'POST' }));
      setBerhasil(true);
    });
  }

  return {
    data, form, formRef, ubah, berubah, perusahaan, path, aktif, sibuk: Boolean(aktif), galat, setGalat,
    yakin, setYakin, hapus, setHapus, berhasil, jalankan, simpan, simpanDraf, unggah, kirim,
  };
}

export function IsianMagang({ proses }) {
  const { perusahaan, form, ubah, sibuk, data, berubah, path, unggah } = proses;
  return (
    <>
      <div className="sks-identitas">
        <h2>{perusahaan}</h2>
        <span className="sks-keterangan" role="status">
          {!data ? 'Belum tersimpan' : berubah ? 'Perubahan belum disimpan' : data.status === 'ditolak' ? 'Data perbaikan tersimpan' : 'Draf tersimpan'}
        </span>
      </div>
      <div className="grid-form">
        <label className="penuh">Posisi atau divisi magang
          <input name="posisi" required pattern=".*\S.*" maxLength={100} disabled={sibuk} value={form.posisi} onChange={ubah} />
        </label>
        <label>Tanggal mulai
          <input name="tgl_mulai" type="date" required disabled={sibuk} value={form.tgl_mulai} onChange={ubah} />
        </label>
        <label>Tanggal selesai
          <input name="tgl_selesai" type="date" required disabled={sibuk} min={form.tgl_mulai} value={form.tgl_selesai} onChange={ubah} />
        </label>
      </div>
      <section className="sks-lampiran">
        <h3>Surat penerimaan perusahaan</h3>
        <p>Lengkapi semua kolom. Saat memilih PDF, posisi dan tanggal disimpan terlebih dahulu, lalu surat diunggah.</p>
        <Upload label="Surat penerimaan" nonaktif={sibuk} berkas={data?.surat_penerimaan}
          tautan={data && `${path}/surat-penerimaan`} onPilih={unggah('surat-penerimaan')} />
      </section>
    </>
  );
}
