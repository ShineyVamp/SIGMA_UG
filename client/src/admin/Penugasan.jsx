import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import { TabPanel } from '../components/Tabs.jsx';
import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { tanggalAngka, tanggalPanjang } from '../format';
import { GagalMuat, Identitas, useTindakan } from './Tindakan.jsx';

const TAB = [['belum', 'Belum Ditugaskan'], ['sudah', 'Sudah Ditugaskan']];

export function DaftarPenugasan() {
  const [params, setParams] = useSearchParams();
  const tab = TAB.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'belum';
  const [{ cari }, saringDaftar] = useFilterDaftar({ cari: '' });
  const ringkasan = useApi('/admin/penugasan/ringkasan');
  const antrean = useApi(`/admin/konversi?penugasan=${tab}&q=${encodeURIComponent(cari)}`);
  const detail = useDetailDaftar(antrean.data);
  const r = ringkasan.data;

  return (
    <div className="halaman admin-lebar kerja-admin">
      <header>
        <h1 className="judul">Penugasan Dosen</h1>
        <p className="sub">Tetapkan dosen pendamping untuk mahasiswa yang konversinya sudah disetujui.</p>
      </header>
      {ringkasan.error ? <GagalMuat judul="Ringkasan penugasan gagal dimuat." {...ringkasan} /> : !r ? (
        <p role="status">Memuat ringkasan penugasan…</p>
      ) : (
        <p className="tugas-angka">
          <span><strong>{r.belum}</strong> belum ditugaskan</span>
          <span><strong>{r.sudah}</strong> sudah ditugaskan</span>
          <span><strong>{r.total}</strong> total konversi disetujui</span>
        </p>
      )}
      <section className="kartu tugas-antrean">
        <TabPanel label="Status penugasan" items={TAB} aktif={tab}
          onPilih={(tab) => setParams({ tab }, { replace: true, state: { filter: { cari } } })}>
          <div className="admin-filter">
            <label>Cari mahasiswa
              <input type="search" placeholder="Nama, NPM, atau perusahaan" value={cari} onChange={(e) => saringDaftar({ cari: e.target.value })} />
            </label>
            {cari && <button className="btn garis" onClick={() => saringDaftar({ cari: '' })}>Hapus pencarian</button>}
            {antrean.data && !antrean.error && <span role="status" className="admin-redup">{antrean.data.length} pengajuan</span>}
          </div>
          {antrean.error ? <GagalMuat judul="Daftar penugasan gagal dimuat." {...antrean} /> : !antrean.data ? <Muat /> : !antrean.data.length ? (
            <p role="status" className="admin-kosong">
              {cari.trim() ? 'Tidak ada hasil untuk pencarian ini.' : tab === 'sudah' ? 'Belum ada penugasan.'
                : r?.total && r.belum === 0 ? 'Semua konversi yang disetujui sudah punya dosen pendamping.' : 'Daftar penugasan ini kosong.'}
            </p>
          ) : (
            <Tabel>
              <table>
                <thead><tr><th>No</th><th>Mahasiswa</th><th>Perusahaan</th><th>Tanggal Disetujui</th>{tab === 'sudah' && <th>Dosen Pendamping</th>}<th><span className="sr">Aksi</span></th></tr></thead>
                <tbody>
                  {antrean.data.map((k, i) => (
                    <tr key={k.id}>
                      <td>{i + 1}</td><td><Identitas mahasiswa={k.mahasiswa} /></td><td>{k.nama_perusahaan}</td>
                      <td>{k.disetujui_pada ? tanggalAngka(k.disetujui_pada) : '–'}</td>
                      {tab === 'sudah' && <td>{k.dosen?.nama}</td>}
                      <td><Link className={`btn kecil ${k.dosen ? 'garis' : 'isi'}`} to={`/admin/penugasan/${k.id}`} {...detail(`baris-${k.id}`)}>
                        {k.dosen ? 'Detail' : 'Tugaskan'}<span className="sr"> untuk {k.mahasiswa.nama}</span>
                      </Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Tabel>
          )}
        </TabPanel>
      </section>
    </div>
  );
}

export function DetailPenugasan() {
  const daftar = useKembaliDaftar('/admin/penugasan');
  const { id } = useParams();
  const detail = useApi(`/admin/konversi/${id}`);
  return (
    <div className="halaman admin-lebar kerja-admin">
      <Link {...daftar} className="kembali">← Kembali ke daftar</Link>
      {detail.error ? <GagalMuat judul="Detail penugasan gagal dimuat." {...detail} /> : !detail.data ? <Muat /> : (
        <IsiPenugasan key={id} k={detail.data} daftar={daftar} muat={detail.muat} />
      )}
    </div>
  );
}

function IsiPenugasan({ k, daftar, muat }) {
  const [ganti, setGanti] = useState(false);
  const [baruSaja, setBaruSaja] = useState(false);
  const m = k.mahasiswa;
  const total = k.matkul.reduce((t, x) => t + x.sks_diakui, 0);
  const dapat = ['diterbitkan', 'selesai'].includes(k.status);
  const memilih = dapat && (!k.dosen || ganti);

  async function selesai() {
    await muat();
    setGanti(false);
    setBaruSaja(true);
  }

  return (
    <>
      <header>
        <h1 className="judul">{memilih ? 'Penugasan Dosen Pendamping' : 'Detail Penugasan'}</h1>
        <p className="sub">{m.nama} · {m.npm} · {k.nama_perusahaan}</p>
      </header>
      {baruSaja && k.dosen && <p className="banner-ok" role="status">{k.dosen.nama} ditetapkan sebagai dosen pendamping {m.nama}.</p>}
      {!dapat && <p className="banner-info">Dosen pendamping ditetapkan setelah konversi disetujui. <Link to={`/admin/konversi/${k.id}`} className="admin-tautan">Buka pengajuan konversi</Link></p>}

      <div className="dua-kolom-admin">
        <div className="kolom-samping">
          <section className="kartu">
            <h2>Informasi Mahasiswa</h2>
            <dl className="kv-polos">
              <div><dt>Nama</dt><dd>{m.nama}</dd></div>
              <div><dt>NPM</dt><dd>{m.npm}</dd></div>
              <div><dt>Program Studi</dt><dd>Sistem Informasi</dd></div>
              <div><dt>Fakultas</dt><dd>FIKTI</dd></div>
              <div className="lebar"><dt>Email</dt><dd>{m.email}</dd></div>
            </dl>
          </section>
          <section className="kartu">
            <h2>Informasi Magang dan Konversi</h2>
            <dl className="kv-polos">
              <div><dt>Perusahaan</dt><dd>{k.nama_perusahaan}</dd></div>
              <div><dt>Posisi</dt><dd>{k.posisi}</dd></div>
              <div className="lebar"><dt>Periode</dt><dd>{tanggalPanjang(k.tgl_mulai)} s.d. {tanggalPanjang(k.tgl_selesai)}</dd></div>
              <div><dt>Total SKS dikonversi</dt><dd>{total} SKS</dd></div>
              <div><dt>Nomor surat konversi</dt><dd>{k.surat?.nomor_surat ?? '–'}</dd></div>
            </dl>
            <ul className="daftar-dok" style={{ marginTop: 12 }}>
              {k.matkul.map((x) => <li key={x.id_matkul}><span>{x.kode_mk} · {x.nama_mk}</span><strong>{x.sks_diakui} SKS</strong></li>)}
            </ul>
          </section>
        </div>

        <div className="kolom-samping">
          {memilih ? (
            <PilihDosen k={k} selesai={selesai} daftar={daftar} batal={() => setGanti(false)} />
          ) : k.dosen && (
            <>
              <section className="kartu">
                <h2>Dosen Pendamping</h2>
                <dl className="kv-polos">
                  <div><dt>Nama</dt><dd>{k.dosen.nama}</dd></div>
                  <div><dt>NIDN</dt><dd>{k.dosen.nidn}</dd></div>
                  <div><dt>Ditugaskan pada</dt><dd>{tanggalPanjang(k.dosen.ditugaskan_pada)}</dd></div>
                  <div><dt>Ditugaskan oleh</dt><dd>{k.dosen.oleh ?? '–'}</dd></div>
                </dl>
                <div className="aksi-keputusan">
                  <Link className="btn isi" to={`/admin/monitoring/${k.id}`}>Lihat Monitoring</Link>
                  {dapat && <button className="btn garis" onClick={() => { setGanti(true); setBaruSaja(false); }}>Ubah Dosen Pendamping</button>}
                </div>
              </section>
              <section className="kartu">
                <h2>Riwayat Penugasan</h2>
                <ol className="riwayat-status">
                  <li><strong>{k.dosen.nama} ditetapkan sebagai dosen pendamping</strong><span>{tanggalAngka(k.dosen.ditugaskan_pada)}{k.dosen.oleh ? ` · ${k.dosen.oleh}` : ''}</span></li>
                </ol>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function PilihDosen({ k, daftar, batal, selesai }) {
  const dosen = useApi('/admin/dosen');
  const [cari, setCari] = useState('');
  const [pilih, setPilih] = useState(null);
  const { sibuk, galat, jalankan, hapusGalat } = useTindakan();
  const cocok = (d, q) => `${d.nama} ${d.nidn}`.toLowerCase().includes(q.trim().toLowerCase());
  const tampil = (dosen.data ?? []).filter((d) => cocok(d, cari));
  const tujuan = tampil.find((d) => d.id === pilih);

  function saring(q) {
    setCari(q);
    if (tujuan && !cocok(tujuan, q)) setPilih(null);
    hapusGalat();
  }

  function simpan() {
    if (!tujuan || dosen.error) return;
    jalankan('simpan', async () => {
      await api(`/admin/konversi/${k.id}/dosen`, { method: 'POST', body: { id_dosen: tujuan.id } });
      await selesai();
    });
  }

  return (
    <section className="kartu tugas-pilih">
      <h2>Pilih Dosen Pendamping</h2>
      {k.dosen && <p>Pendamping saat ini <strong>{k.dosen.nama}</strong> · NIDN {k.dosen.nidn}</p>}
      {dosen.error ? <GagalMuat judul="Daftar dosen gagal dimuat." {...dosen} /> : !dosen.data ? <Muat /> : !dosen.data.length ? (
        <p>Belum ada akun dosen aktif. <Link className="admin-tautan" to="/admin/akun?tab=dosen">Buka Manajemen Akun</Link></p>
      ) : (
        <>
          <label>Cari dosen
            <input type="search" placeholder="Nama atau NIDN" disabled={sibuk} value={cari} onChange={(e) => saring(e.target.value)} />
          </label>
          {tampil.length === 0 ? (
            <div className="admin-baris">
              <p role="status">Dosen tidak ditemukan.</p>
              <button className="btn garis kecil" onClick={() => saring('')}>Hapus pencarian</button>
            </div>
          ) : (
            <div className="daftar-pilih" role="radiogroup" aria-label="Dosen pendamping">
              {tampil.map((d) => (
                <label key={d.id} className={`pilih-kartu${pilih === d.id ? ' dipilih' : ''}`}>
                  <input type="radio" name="dosen" disabled={sibuk} checked={pilih === d.id} onChange={() => { setPilih(d.id); hapusGalat(); }} />
                  <span><strong>{d.nama}</strong> · NIDN {d.nidn}<small>Sistem Informasi · FIKTI · {d.bimbingan} mahasiswa bimbingan</small></span>
                </label>
              ))}
            </div>
          )}
          <div className="tugas-pasangan" role="status">
            <Identitas mahasiswa={k.mahasiswa} />
            {tujuan ? <span>{k.dosen ? 'Pendamping pengganti' : 'Pendamping'} <strong>{tujuan.nama}</strong> · NIDN {tujuan.nidn}</span>
              : <span className="admin-redup">Pilih dosen dari hasil pencarian untuk menyimpan penugasan.</span>}
          </div>
        </>
      )}
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
      <div className="admin-aksi">
        <button className="btn isi" onClick={simpan} disabled={sibuk || !tujuan || !!dosen.error}>{sibuk ? 'Menyimpan…' : 'Simpan Penugasan'}</button>
        {k.dosen ? <button className="btn garis" onClick={batal} disabled={sibuk}>Batal</button> : !sibuk && <Link className="btn garis" {...daftar}>Batal</Link>}
      </div>
    </section>
  );
}
