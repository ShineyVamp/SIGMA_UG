import { useState } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import Tabel from '../components/Tabel.jsx';
import Dialog from '../components/Dialog.jsx';
import { tanggalAngka } from '../format';
import { identitas, JadwalPeriode, MuatPeriode, RingkasanPeriode, StatusPeriodeAdmin, useSimpanPeriode } from './JadwalPeriode.jsx';
import './keputusan.css';
import './periode.css';

export { default as FormPeriode } from './FormPeriode.jsx';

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
