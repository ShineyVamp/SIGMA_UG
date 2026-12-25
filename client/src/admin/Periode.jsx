import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { api, useAksi, useApi } from '../api';
import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import Tabel from '../components/Tabel.jsx';
import Dialog from '../components/Dialog.jsx';
import { tanggalAngka } from '../format';
import { identitas, JadwalPeriode, MuatPeriode, RingkasanPeriode, StatusPeriodeAdmin, useSimpanPeriode } from './JadwalPeriode.jsx';
import './keputusan.css';
import './periode.css';

const FILTER = { cari: '', status: 'semua' };
const pendek = (v) => (v ? tanggalAngka(v) : '–');

function KonfirmasiStatus({ periode, tutup, muat }) {
  const info = useOutletContext();
  const { jalan, sibuk, galat } = useSimpanPeriode();
  const aktif = periode.status === 'dipublikasikan';
  const status = aktif ? 'draft' : 'dipublikasikan';
  const aksi = aktif ? 'Nonaktifkan' : 'Aktifkan';

  async function konfirmasi() {
    const hasil = await jalan(() => api(`/admin/periode/${periode.id_periode}/status`, {
      method: 'POST', body: { status },
    }), { judul: aktif ? 'Periode dinonaktifkan' : 'Periode dipublikasikan', teks: identitas(periode) });
    if (hasil) {
      tutup();
      muat();
      info.muat();
    }
  }

  return (
    <Dialog judul={`${aksi} periode?`} lebar={620} onTutup={tutup} sibuk={sibuk}>
      <RingkasanPeriode periode={periode} status={status} />
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
      <div className="dialog-aksi">
        <button className="btn garis" disabled={sibuk} onClick={tutup}>Batal</button>
        <button className={`btn ${aktif ? 'garis bahaya' : 'isi'}`} disabled={sibuk} onClick={konfirmasi}>
          {sibuk ? 'Menyimpan…' : aksi}
        </button>
      </div>
    </Dialog>
  );
}

export function DaftarPeriode() {
  const [{ cari, status }, saring] = useFilterDaftar(FILTER);
  const filterAktif = Boolean(cari || status !== 'semua');
  const sumber = useApi(`/admin/periode?status=${status}&q=${encodeURIComponent(cari)}`);
  const { data, error, memuat, muat } = sumber;
  const detail = useDetailDaftar(data);
  const [pilihan, pilih] = useState(null);

  return (
    <div className="halaman admin-lebar kerja-admin periode-admin">
      <header className="halaman-kepala">
        <div>
          <h1>Informasi Periode</h1>
          <p className="sub">Beranda menampilkan satu periode. Jika beberapa periode dipublikasikan, yang paling baru dibuat menjadi acuan mahasiswa.</p>
        </div>
        <Link to="/admin/periode/baru" {...detail('tambah-periode')} className="btn kuning">Tambah Periode</Link>
      </header>

      <div className="admin-filter">
        <label>Cari periode
          <input type="search" placeholder="Tahun akademik atau nama periode" value={cari} onChange={(e) => saring({ cari: e.target.value })} />
        </label>
        <label>Status periode
          <select value={status} onChange={(e) => saring({ status: e.target.value })}>
            <option value="semua">Semua status</option><option value="aktif">Aktif</option><option value="draft">Draf</option><option value="selesai">Selesai</option>
          </select>
        </label>
        {filterAktif && <button className="btn garis" onClick={() => saring(FILTER)}>Hapus filter</button>}
        <span role="status" className="admin-redup">{memuat ? 'Mencari…' : !error && data && `${data.length} periode`}</span>
      </div>

      {error || !data ? <MuatPeriode {...sumber} /> : !data.length ? (
        <section className="admin-kosong" role="status">
          <h2>{filterAktif ? 'Tidak ada periode yang cocok' : 'Belum ada periode magang'}</h2>
          <p>{filterAktif ? 'Ubah pencarian atau hapus filter untuk melihat semua periode.' : 'Pilih Tambah Periode untuk menyusun jadwal pertama.'}</p>
        </section>
      ) : (
        <Tabel className="periode-daftar">
          <table aria-label="Periode magang dan batas pengumpulan">
            <thead><tr><th>Periode</th><th>Batas surat</th><th>Batas konversi</th><th>Batas dokumen</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.id_periode}>
                  <td>
                    <div className="admin-identitas">
                      <strong>{p.nama_periode || p.tahun_akademik}</strong>
                      <span>{identitas(p)}</span>
                    </div>
                  </td>
                  <td>{pendek(p.tgl_tutup)}</td><td>{pendek(p.batas_konversi)}</td><td>{pendek(p.batas_laporan)}</td>
                  <td><StatusPeriodeAdmin periode={p} /></td>
                  <td>
                    <div className="admin-aksi" role="group" aria-label={identitas(p)}>
                      <Link className="admin-tautan" to={`/admin/periode/${p.id_periode}`} {...detail(`baris-${p.id_periode}`)}>Detail</Link>
                      <Link className="btn garis kecil" to={`/admin/periode/${p.id_periode}/ubah`} {...detail(`ubah-${p.id_periode}`)}>Edit</Link>
                      {p.status_tampil !== 'selesai' && (
                        <button className={`btn garis kecil${p.status_tampil === 'aktif' ? ' bahaya' : ''}`} disabled={memuat} onClick={() => pilih(p)}>
                          {p.status_tampil === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tabel>
      )}
      {pilihan && <KonfirmasiStatus periode={pilihan} tutup={() => pilih(null)} muat={muat} />}
    </div>
  );
}

export function DetailPeriode() {
  const daftar = useKembaliDaftar('/admin/periode');
  const { state } = useLocation();
  const { id } = useParams();
  const sumber = useApi(`/admin/periode/${id}`);
  const { data: p, error, muat, memuat } = sumber;
  const [konfirmasi, setKonfirmasi] = useState(false);

  return (
    <div className="halaman kerja-admin periode-admin">
      <Link {...daftar} className="kembali">← Kembali ke Informasi Periode</Link>
      <header>
        <h1>Detail Periode</h1>
      </header>
      {error || !p ? <MuatPeriode {...sumber} /> : (
        <>
          <div className="admin-baris periode-kepala">
            <div>
              <h2>{p.nama_periode || p.tahun_akademik}</h2>
              <p>{identitas(p)}</p>
            </div>
            <div className="admin-aksi">
              <StatusPeriodeAdmin periode={p} />
              <Link to={`/admin/periode/${id}/ubah`} state={state} className="btn garis">Edit Periode</Link>
              {p.status === 'draft' && <button className="btn isi" disabled={memuat} onClick={() => setKonfirmasi(true)}>Aktifkan periode</button>}
            </div>
          </div>
          {p.deskripsi && <p className="periode-isi">{p.deskripsi}</p>}
          <div className="periode-detail">
            <section>
              <h2>Jadwal magang</h2>
              <JadwalPeriode periode={p} />
            </section>
            <div>
              <section>
                <h2>Ketentuan magang</h2>
                <dl className="periode-jadwal">
                  <div><dt>Minimal semester</dt><dd>{p.min_semester}</dd></div>
                  <div><dt>Minimal IPK</dt><dd>{Number(p.min_ipk).toFixed(2).replace('.', ',')}</dd></div>
                  <div><dt>Maksimal konversi</dt><dd>2 kali</dd></div>
                  <div><dt>Ketentuan nilai</dt><dd>Tidak ada nilai E</dd></div>
                </dl>
                {p.ketentuan && <p className="periode-isi">{p.ketentuan}</p>}
              </section>
              <section>
                <h2>Ringkasan pengajuan</h2>
                <dl className="periode-jadwal">
                  <div><dt>Mahasiswa mengajukan</dt><dd>{p.mengajukan}</dd></div>
                  <div><dt>Pengajuan diproses</dt><dd>{p.diproses}</dd></div>
                </dl>
              </section>
            </div>
          </div>
          {konfirmasi && <KonfirmasiStatus periode={p} tutup={() => setKonfirmasi(false)} muat={muat} />}
        </>
      )}
    </div>
  );
}

const KOSONG = {
  tahun_akademik: '', gelombang: '1', nama_periode: '', deskripsi: '', semester: '',
  tgl_buka: '', tgl_tutup: '', tgl_pengumuman: '', tgl_mulai_pelaksanaan: '', tgl_selesai_pelaksanaan: '',
  tgl_buka_konversi: '', batas_konversi: '', tgl_buka_dokumen: '', batas_laporan: '',
  min_semester: '5', min_ipk: '3.00', ketentuan: '',
};
const DARI = (p) => Object.fromEntries(Object.keys(KOSONG).map((k) => [k, p[k] == null ? '' : String(p[k])]));

// Formulir "Tambah Periode" / ubah periode. Maks. konversi (2 kali) dan syarat nilai E ditetapkan SRS (BR-02, BR-03), jadi hanya tampil.
export function FormPeriode() {
  const daftar = useKembaliDaftar('/admin/periode');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: ada, error } = useApi(id ? `/admin/periode/${id}` : null);
  const [form, setForm] = useState(KOSONG);
  const [konfirmasi, setKonfirmasi] = useState(null); // 'publikasi' | 'simpan'
  const formRef = useRef(null);
  const { sibuk, galat, jalan } = useAksi();
  useEffect(() => { if (id && ada) setForm(DARI(ada)); }, [id, ada]);
  const ubah = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const simpan = (status) => jalan(async () => {
    await api(id ? `/admin/periode/${id}` : '/admin/periode', { method: id ? 'PUT' : 'POST', body: { ...form, status } });
    navigate(daftar.to, { state: daftar.state });
  }, { judul: status === 'draft' ? 'Draft periode tersimpan' : id ? 'Perubahan periode tersimpan' : 'Periode dipublikasikan', teks: status === 'draft' ? null : 'Jadwal dan ketentuan langsung berlaku.' });

  if (id && error) return <p className="sub" role="alert">{error.message}</p>;
  if (id && !ada) return <Muat />;
  const draft = id ? ada.status === 'draft' : false;

  return (
    <div className="halaman admin-lebar">
      <Link {...daftar} className="kembali">← Kembali ke Informasi Periode</Link>
      <header className="masuk"><h1 className="judul">{id ? 'Edit Periode' : 'Tambah Periode'}</h1></header>
      {galat && <p className="banner-galat" role="alert">{galat}</p>}

      <form ref={formRef} className="halaman" onSubmit={(e) => { e.preventDefault(); setKonfirmasi(id ? 'simpan' : 'publikasi'); }}>
        <section className="kartu">
          <h2>Informasi Umum</h2>
          <div className="grid-form">
            <label>Tahun Akademik *<input required placeholder="PTA 2026/2027" pattern="(ATA|PTA) \d{4}/\d{4}" title="ATA atau PTA diikuti TTTT/TTTT" maxLength={13} value={form.tahun_akademik} onChange={ubah('tahun_akademik')} /></label>
            <label>Semester *
              <select required value={form.semester} onChange={ubah('semester')}><option value="">Pilih semester</option><option value="Ganjil">Ganjil</option><option value="Genap">Genap</option></select>
            </label>
            <label>Gelombang *
              <select required value={form.gelombang} onChange={ubah('gelombang')}><option value="1">Gelombang 1</option><option value="2">Gelombang 2</option><option value="3">Gelombang 3</option></select>
            </label>
            <label>Nama Periode *<input required maxLength={100} placeholder="Magang Gelombang 1 2026/2027" value={form.nama_periode} onChange={ubah('nama_periode')} /></label>
            <label className="penuh">Deskripsi<input maxLength={2000} value={form.deskripsi} onChange={ubah('deskripsi')} /></label>
          </div>
        </section>

        <div className="tiga-kartu">
          <section className="kartu">
            <h2>Jadwal Surat Rekomendasi</h2>
            <div className="grid-form satu">
              <label>Mulai *<input type="date" required value={form.tgl_buka} onChange={ubah('tgl_buka')} /></label>
              <label>Berakhir *<input type="date" required min={form.tgl_buka} value={form.tgl_tutup} onChange={ubah('tgl_tutup')} /></label>
            </div>
          </section>
          <section className="kartu">
            <h2>Jadwal Konversi SKS</h2>
            <div className="grid-form satu">
              <label>Mulai<input type="date" min={form.tgl_tutup} value={form.tgl_buka_konversi} onChange={ubah('tgl_buka_konversi')} /></label>
              <label>Berakhir<input type="date" min={form.tgl_buka_konversi || form.tgl_tutup} value={form.batas_konversi} onChange={ubah('batas_konversi')} /></label>
            </div>
            <p className="catatan-kecil">Kosongkan tanggal mulai: konversi dibuka sehari setelah jadwal surat berakhir.</p>
          </section>
          <section className="kartu">
            <h2>Jadwal Dokumen Magang</h2>
            <div className="grid-form satu">
              <label>Mulai<input type="date" value={form.tgl_buka_dokumen} onChange={ubah('tgl_buka_dokumen')} /></label>
              <label>Deadline<input type="date" min={form.tgl_buka_dokumen} value={form.batas_laporan} onChange={ubah('batas_laporan')} /></label>
            </div>
          </section>
        </div>

        <section className="kartu">
          <h2>Jadwal Pengumuman dan Pelaksanaan Magang (Opsional)</h2>
          <div className="grid-form tiga">
            <label>Pengumuman / Konfirmasi<input type="date" value={form.tgl_pengumuman} onChange={ubah('tgl_pengumuman')} /></label>
            <label>Mulai Pelaksanaan<input type="date" value={form.tgl_mulai_pelaksanaan} onChange={ubah('tgl_mulai_pelaksanaan')} /></label>
            <label>Selesai Pelaksanaan<input type="date" min={form.tgl_mulai_pelaksanaan} value={form.tgl_selesai_pelaksanaan} onChange={ubah('tgl_selesai_pelaksanaan')} /></label>
          </div>
        </section>

        <section className="kartu">
          <h2>Ketentuan Magang</h2>
          <div className="grid-form empat">
            <label>Minimal Semester<input type="number" min="1" max="14" required value={form.min_semester} onChange={ubah('min_semester')} /></label>
            <label>Minimal IPK<input type="number" min="0" max="4" step="0.01" required value={form.min_ipk} onChange={ubah('min_ipk')} /></label>
            <label>Maks. Konversi<input readOnly value="2 kali" /></label>
            <label>Ketentuan Nilai<input readOnly value="Tidak ada nilai E" /></label>
          </div>
          <label style={{ marginTop: 16 }}>Ketentuan tambahan (opsional)<textarea rows={3} maxLength={2000} value={form.ketentuan} onChange={ubah('ketentuan')} /></label>
        </section>

        <div className="baris-aksi" style={{ justifyContent: 'flex-start' }}>
          <button className="btn garis" type="button" onClick={() => navigate(daftar.to, { state: daftar.state })}>Batal</button>
          {(!id || draft) && <button className="btn garis" type="button" disabled={sibuk} onClick={() => formRef.current.reportValidity() && simpan('draft')}>Simpan Draft</button>}
          <button className="btn kuning" type="submit" disabled={sibuk}>{sibuk ? 'Menyimpan…' : id ? 'Simpan Perubahan' : 'Publikasikan Periode'}</button>
        </div>
      </form>

      {konfirmasi && (
        <Dialog judul={konfirmasi === 'publikasi' ? 'Publikasikan Periode?' : 'Simpan Perubahan?'} onTutup={() => setKonfirmasi(null)}>
          <p className="isi">{konfirmasi === 'publikasi' ? 'Setelah dipublikasikan, periode ini menjadi periode berjalan dan terlihat oleh mahasiswa.' : 'Perubahan jadwal dan ketentuan langsung berlaku bagi mahasiswa.'}</p>
          <div className="dialog-aksi">
            <button className="btn garis" onClick={() => setKonfirmasi(null)}>Batal</button>
            <button className="btn isi" disabled={sibuk} onClick={async () => { await simpan(id ? ada.status : 'dipublikasikan'); setKonfirmasi(null); }}>{konfirmasi === 'publikasi' ? 'Publikasikan' : 'Simpan'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
