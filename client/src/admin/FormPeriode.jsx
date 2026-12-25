import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Dialog from '../components/Dialog.jsx';
import { useKembaliDaftar } from '../components/daftar';
import { tanggalPanjang } from '../format';
import { identitas, MuatPeriode, RingkasanPeriode, setelahSurat, StatusPeriodeAdmin, useSimpanPeriode } from './JadwalPeriode.jsx';

const KOSONG = {
  tahun_akademik: '', gelombang: '1', nama_periode: '', deskripsi: '', semester: '',
  tgl_buka: '', tgl_tutup: '', tgl_pengumuman: '', tgl_mulai_pelaksanaan: '', tgl_selesai_pelaksanaan: '',
  tgl_buka_konversi: '', batas_konversi: '', tgl_buka_dokumen: '', batas_laporan: '',
  min_semester: '5', min_ipk: '3.00', ketentuan: '',
};

export default function FormPeriode() {
  const { id } = useParams();
  const daftar = useKembaliDaftar('/admin/periode');
  const sumber = useApi(id ? `/admin/periode/${id}` : null);

  if (id && (sumber.error || !sumber.data)) {
    return (
      <div className="halaman kerja-admin periode-admin">
        <Link {...daftar} className="kembali">← Kembali ke Informasi Periode</Link>
        <h1>Edit Periode</h1>
        <MuatPeriode {...sumber} />
      </div>
    );
  }
  return <EditorPeriode key={id ?? 'baru'} periode={sumber.data} daftar={daftar} />;
}

function EditorPeriode({ periode, daftar }) {
  const navigate = useNavigate();
  const info = useOutletContext();
  const awal = periode ? Object.fromEntries(Object.keys(KOSONG).map(k => [k, String(periode[k] ?? '')])) : KOSONG;
  const [form, setForm] = useState(awal);
  const [dialog, setDialog] = useState(null);
  const formulir = useRef(null);
  const { jalan, sibuk, galat } = useSimpanPeriode();
  const [dicoba, setDicoba] = useState(false);
  const berubah = Object.keys(awal).some(k => form[k] !== awal[k]);
  const terbit = periode?.status === 'dipublikasikan';
  const tombol = terbit ? 'Simpan perubahan' : 'Publikasikan periode';
  const otomatis = setelahSurat(form.tgl_tutup);
  const minAkhir = form.tgl_buka_konversi > otomatis ? form.tgl_buka_konversi : otomatis;
  const salahAkhir = form.batas_konversi && form.batas_konversi < minAkhir;

  useEffect(() => {
    if (!berubah) return;
    function peringatkan(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', peringatkan);
    return () => window.removeEventListener('beforeunload', peringatkan);
  }, [berubah]);

  function isian(name) {
    return {
      name, value: form[name],
      onChange: e => {
        const { value } = e.target;
        setForm(lama => ({ ...lama, [name]: value }));
      },
    };
  }

  function kembali() {
    navigate(daftar.to, { state: daftar.state });
  }

  function batal() {
    if (berubah) setDialog('batal');
    else kembali();
  }

  function periksaJadwal() {
    setDialog(null);
    requestAnimationFrame(() => formulir.current?.elements.tgl_buka.focus());
  }

  async function simpan() {
    setDicoba(true);
    const draf = dialog === 'draft';
    const hasil = await jalan(() => api(periode ? `/admin/periode/${periode.id_periode}` : '/admin/periode', {
      method: periode ? 'PUT' : 'POST', body: { ...form, status: dialog },
    }), {
      judul: draf ? 'Draf periode tersimpan' : terbit ? 'Perubahan periode tersimpan' : 'Periode dipublikasikan',
      teks: identitas(form),
    });
    if (hasil) {
      if (!draf) info.muat();
      kembali();
    }
  }

  return (
    <div className="halaman kerja-admin periode-admin">
      <Link {...daftar} className="kembali" onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        if (berubah || sibuk) e.preventDefault();
        if (berubah && !sibuk) batal();
      }}>← Kembali ke Informasi Periode</Link>
      <header>
        <div className="admin-aksi">
          <h1>{periode ? 'Edit Periode' : 'Tambah Periode'}</h1>
          {periode && <StatusPeriodeAdmin periode={periode} />}
        </div>
        <p className="sub">
          {terbit ? 'Periode sudah dipublikasikan. Periksa perubahan sebelum menyimpan jadwal.'
            : 'Draf hanya terlihat oleh admin. Untuk menyimpan atau menerbitkan, lengkapi identitas, tanggal buka dan tutup surat, serta syarat akademik.'}
        </p>
      </header>

      <form ref={formulir} className="periode-form" onSubmit={(e) => {
        e.preventDefault();
        setDicoba(false);
        setDialog(e.nativeEvent.submitter?.value === 'draft' ? 'draft' : 'dipublikasikan');
      }}>
        <section className="periode-bagian">
          <div>
            <h2>Identitas periode</h2>
            <p>Kolom bertanda * wajib diisi.</p>
          </div>
          <div className="grid-form">
            <label className="penuh">Nama periode *
              <input {...isian('nama_periode')} required maxLength={100} pattern=".*\S.*" placeholder="Magang Gelombang 1 2026/2027" />
            </label>
            <label className="penuh">Tahun akademik *
              <input {...isian('tahun_akademik')} required placeholder="PTA 2026/2027" pattern="(ATA|PTA) \d{4}/\d{4}" maxLength={13} title="ATA atau PTA diikuti TTTT/TTTT" />
              <span className="admin-redup">Gunakan format PTA 2026/2027 atau ATA 2026/2027.</span>
            </label>
            <label>Semester *
              <select {...isian('semester')} required><option value="">Pilih semester</option><option>Ganjil</option><option>Genap</option></select>
            </label>
            <label>Gelombang *
              <select {...isian('gelombang')} required>{[1, 2, 3].map(n => <option key={n} value={n}>Gelombang {n}</option>)}</select>
            </label>
            <label className="penuh">Deskripsi
              <textarea {...isian('deskripsi')} rows={2} maxLength={2000} />
            </label>
          </div>
        </section>

        <section className="periode-bagian">
          <div>
            <h2>Jadwal pengajuan</h2>
            <p>Jadwal surat wajib diisi. Konversi SKS hanya tampil di beranda jika tanggal tutupnya ditentukan.</p>
          </div>
          <div className="grid-form">
            <label>Surat dibuka *<input {...isian('tgl_buka')} type="date" required /></label>
            <label>Surat ditutup *<input {...isian('tgl_tutup')} type="date" required min={form.tgl_buka} /></label>
            <label>Konversi SKS dibuka
              <input {...isian('tgl_buka_konversi')} type="date" min={form.tgl_tutup} aria-describedby="awal-konversi" />
            </label>
            <label>Konversi SKS ditutup{form.tgl_buka_konversi && ' *'}
              <input {...isian('batas_konversi')} type="date" required={Boolean(form.tgl_buka_konversi)}
                min={minAkhir} aria-describedby="awal-konversi" aria-invalid={salahAkhir || undefined} />
            </label>
            <div id="awal-konversi" className="penuh periode-catatan" role="status">
              {form.tgl_buka_konversi
                ? `Tanggal buka ditentukan admin pada ${tanggalPanjang(form.tgl_buka_konversi)}. Isi juga tanggal tutup konversi.`
                : `Kosongkan tanggal buka konversi untuk memakai jadwal otomatis, sehari setelah pengajuan surat ditutup${otomatis ? ` (${tanggalPanjang(otomatis)})` : ''}.`}
              {salahAkhir && <strong> Pilih tanggal tutup konversi {tanggalPanjang(minAkhir)} atau setelahnya.</strong>}
            </div>
          </div>
        </section>

        <section className="periode-bagian">
          <div>
            <h2>Pelaksanaan dan dokumen</h2>
            <p>Jadwal ini opsional. Lengkapi saat tanggalnya sudah ditetapkan.</p>
          </div>
          <div className="grid-form">
            <label className="penuh">Pengumuman / konfirmasi<input {...isian('tgl_pengumuman')} type="date" /></label>
            <label>Mulai magang<input {...isian('tgl_mulai_pelaksanaan')} type="date" /></label>
            <label>Selesai magang<input {...isian('tgl_selesai_pelaksanaan')} type="date" min={form.tgl_mulai_pelaksanaan} /></label>
            <label>Unggah dokumen dibuka<input {...isian('tgl_buka_dokumen')} type="date" /></label>
            <label>Batas unggah dokumen<input {...isian('batas_laporan')} type="date" min={form.tgl_buka_dokumen} /></label>
          </div>
        </section>

        <section className="periode-bagian">
          <div>
            <h2>Syarat akademik</h2>
            <p>Mahasiswa tidak boleh memiliki nilai E. Batas konversi tetap dua kali.</p>
          </div>
          <div className="grid-form">
            <label>Minimal semester *<input {...isian('min_semester')} type="number" min="1" max="14" required /></label>
            <label>Minimal IPK *<input {...isian('min_ipk')} type="number" min="0" max="4" step="0.01" required /></label>
            <label className="penuh">Ketentuan tambahan<textarea {...isian('ketentuan')} rows={3} maxLength={2000} /></label>
          </div>
        </section>

        <div className="admin-baris periode-simpan">
          <span className="admin-redup" role="status">{berubah && 'Perubahan belum disimpan'}</span>
          <div className="admin-aksi">
            <button className="btn garis" type="button" onClick={batal} disabled={sibuk}>Batal</button>
            {!terbit && <button className="btn garis" type="submit" value="draft" disabled={sibuk}>Simpan draf</button>}
            <button className="btn isi" type="submit" value="dipublikasikan" disabled={sibuk}>{tombol}</button>
          </div>
        </div>
      </form>

      {dialog === 'batal' ? (
        <Dialog judul="Buang perubahan?" onTutup={() => setDialog(null)}>
          <p className="isi">Perubahan pada {form.nama_periode || 'periode ini'} belum disimpan. Jika Anda keluar, perubahan akan hilang.</p>
          <div className="dialog-aksi">
            <button className="btn garis" onClick={() => setDialog(null)}>Tetap mengedit</button>
            <button className="btn garis bahaya" onClick={kembali}>Buang perubahan</button>
          </div>
        </Dialog>
      ) : dialog && (
        <Dialog judul={dialog === 'draft' ? 'Simpan sebagai draf?' : terbit ? 'Simpan perubahan jadwal?' : 'Publikasikan periode?'}
          lebar={620} sibuk={sibuk} onTutup={() => setDialog(null)}>
          <RingkasanPeriode periode={{ ...form, id_periode: periode?.id_periode, status: periode?.status }} status={dialog} />
          {dicoba && galat && <p className="pesan galat" role="alert">{galat}</p>}
          <div className="dialog-aksi">
            <button className="btn garis" disabled={sibuk} onClick={periksaJadwal}>Periksa jadwal</button>
            <button className="btn garis" disabled={sibuk} onClick={() => setDialog(null)}>Kembali</button>
            <button className="btn isi" disabled={sibuk} onClick={simpan}>{sibuk ? 'Menyimpan…' : dialog === 'draft' ? 'Simpan draf' : terbit ? 'Simpan perubahan' : 'Publikasikan'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
