import { useEffect } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useApi } from '../api';
import Badge from '../components/Badge.jsx';
import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import { GagalDokumen, JENIS, Persetujuan, statusDokumen, waktuDokumen } from '../components/Dokumen.jsx';
import Muat from '../components/Muat.jsx';
import DaftarPratinjau from '../components/Pratinjau.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { rentang, tanggalPanjang } from '../format';

const MAGANG = { berjalan: 'Berjalan', selesai: 'Selesai' };
const DOKUMEN = { belum_lengkap: 'Belum lengkap', menunggu: 'Menunggu pemeriksaan', selesai: 'Selesai diperiksa' };

function StatusDokumen({ nilai }) {
  return <Badge nilai={nilai === 'belum_lengkap' ? 'perlu_perbaikan' : nilai} label={DOKUMEN[nilai]} />;
}

function Ringkasan({ stat }) {
  return (
    <details className="dok-stat">
      <summary>Ringkasan seluruh mahasiswa dan berkas</summary>
      <p>Angka ini mencakup semua data sebelum penyaringan.</p>
      <dl className="dok-meta">
        <div><dt>Mahasiswa magang</dt><dd>{stat.total} mahasiswa</dd></div>
        <div><dt>Magang berjalan</dt><dd>{stat.berjalan} mahasiswa</dd></div>
        <div><dt>Belum mengunggah dokumen wajib apa pun</dt><dd>{stat.menunggu_pengumpulan} mahasiswa</dd></div>
        <div><dt>Unggahan wajib belum lengkap</dt><dd>{stat.belum_lengkap} mahasiswa</dd></div>
        <div><dt>Menunggu pemeriksaan dosen</dt><dd>{stat.menunggu_pemeriksaan} berkas</dd></div>
        <div><dt>Sudah disetujui</dt><dd>{stat.selesai_diperiksa} berkas</dd></div>
      </dl>
      <p className="dok-teks">Mahasiswa yang belum mengunggah satu pun dokumen wajib termasuk dalam jumlah unggahan belum lengkap.
        Untuk menemukannya, periksa status Belum lengkap dan Menunggu pemeriksaan. Logbook opsional juga bisa menunggu pemeriksaan.</p>
      <div className="dok-aksi">
        <Link to="/admin/monitoring?dokumen=belum_lengkap" className="dok-tautan">Lihat status Belum lengkap</Link>
        <Link to="/admin/monitoring?dokumen=menunggu" className="dok-tautan">Lihat status Menunggu pemeriksaan</Link>
      </div>
    </details>
  );
}

export function DaftarMonitoring() {
  const [params, setParams] = useSearchParams();
  const [{ cari, halaman }, saring] = useFilterDaftar({ cari: '', halaman: 1 });
  const magang = Object.hasOwn(MAGANG, params.get('magang')) ? params.get('magang') : 'semua';
  const dokumen = Object.hasOwn(DOKUMEN, params.get('dokumen')) ? params.get('dokumen') : 'semua';
  const { data, error, muat } = useApi(`/admin/monitoring?q=${encodeURIComponent(cari)}&magang=${magang}&dokumen=${dokumen}&halaman=${halaman}`);
  const detail = useDetailDaftar(data);
  const jumlahHalaman = data ? Math.max(1, Math.ceil(data.total / data.per_halaman)) : 1;
  const aktif = cari || magang !== 'semua' || dokumen !== 'semua';

  function pilih(nama, nilai) {
    const filter = new URLSearchParams(params);
    if (nilai === 'semua') filter.delete(nama);
    else filter.set(nama, nilai);
    setParams(filter, { replace: true, state: { filter: { cari, halaman: 1 } } });
  }

  return (
    <div className="halaman dok admin-lebar">
      <header>
        <h1 className="judul">Monitoring Magang</h1>
        <p className="sub">Pantau mahasiswa yang konversinya disetujui. Dosen pendamping memeriksa dokumen akhir.</p>
      </header>
      <div className="dok-filter filter-admin">
        <label>Cari nama, NPM, perusahaan atau dosen
          <input type="search" value={cari} onChange={(e) => saring({ cari: e.target.value, halaman: 1 })} />
        </label>
        <label>Status pelaksanaan
          <select value={magang} onChange={(e) => pilih('magang', e.target.value)}>
            <option value="semua">Semua</option>
            {Object.entries(MAGANG).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>Status dokumen
          <select value={dokumen} onChange={(e) => pilih('dokumen', e.target.value)}>
            <option value="semua">Semua</option>
            {Object.entries(DOKUMEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className="btn garis" disabled={!aktif} onClick={() => setParams({}, { replace: true, state: null })}>Hapus filter</button>
      </div>
      {error ? <GagalDokumen muat={muat}>{error.message}</GagalDokumen> : !data ? <Muat /> : (
        <>
          <Ringkasan stat={data.stat} />
          <section>
            <h2>{data.total} mahasiswa</h2>
            {dokumen === 'belum_lengkap' && <p className="sub">Masih ada dokumen wajib yang belum disetujui dan tidak ada berkas yang sedang diperiksa. Periksa juga status Menunggu pemeriksaan untuk melihat mahasiswa lain yang mungkin belum melengkapi unggahan.</p>}
            {!data.data.length && <p className="kosong">{aktif ? 'Tidak ada hasil. Ubah pencarian atau hapus filter.' : 'Belum ada mahasiswa yang bisa dipantau.'}</p>}
            <ul className="dok-daftar">
              {data.data.map((x) => (
                <li className="dok-baris-data pantau" key={x.id}>
                  <div>
                    <strong>{x.nama}</strong>
                    <p>{x.npm} · Magang {MAGANG[x.status_magang].toLowerCase()}</p>
                    <p>Dosen · {x.dosen ?? 'Belum ditugaskan'}</p>
                  </div>
                  <div>{x.perusahaan}<p>{rentang(x.tgl_mulai, x.tgl_selesai)}</p></div>
                  <div>
                    <StatusDokumen nilai={x.status_dokumen} />
                    <Persetujuan {...x.progres} nama={x.nama} />
                  </div>
                  <Link className="btn garis" to={`/admin/monitoring/${x.id}`} {...detail(`baris-${x.id}`)}>
                    Detail<span className="sr"> {x.nama} · {x.npm}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {data.total > 0 && (
              <div className="halaman-nav">
                <span>Halaman {data.halaman} dari {jumlahHalaman}</span>
                <div className="kanan">
                  <button className="btn garis" disabled={data.halaman <= 1} onClick={() => saring({ halaman: data.halaman - 1 })}>Sebelumnya</button>
                  <button className="btn garis" disabled={data.halaman >= jumlahHalaman} onClick={() => saring({ halaman: data.halaman + 1 })}>Berikutnya</button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function BerkasMahasiswa({ id, dokumen: d }) {
  const nama = JENIS[d.jenis];
  return (
    <section className="dok-blok" id={d.jenis} tabIndex={-1}>
      <div className="dok-baris"><h2>{nama}</h2><Badge nilai={statusDokumen(d)} /></div>
      {d.status === 'belum_diunggah' ? <p>{d.wajib ? 'Mahasiswa belum mengunggah dokumen wajib ini.' : 'Dokumen opsional belum diunggah.'}</p> : (
        <>
          {d.catatan_dosen && <div className="dok-revisi"><strong>Catatan dosen</strong><p>{d.catatan_dosen}</p></div>}
          <dl className="dok-waktu">
            <div><dt>Diunggah</dt><dd>{waktuDokumen(d.diunggah_pada)}</dd></div>
            <div><dt>Diperiksa oleh</dt><dd>{d.pemeriksa ?? 'Belum diperiksa'}</dd></div>
            {d.diperiksa_pada && <div><dt>Diperiksa</dt><dd>{waktuDokumen(d.diperiksa_pada)}</dd></div>}
            {d.jenis === 'laporan_akhir' && (
              <div><dt>Pengesahan dosen</dt><dd>{d.ttd_digital ? 'Ditandatangani digital' : d.ada_ttd ? 'PDF bertanda tangan diunggah' : 'Belum ditandatangani'}</dd></div>
            )}
          </dl>
          {d.berkas ? (
            <>
              <p>Unggahan mahasiswa · {d.berkas.nama}</p>
              <DaftarPratinjau ringkas judulPanel="Unggahan mahasiswa"
                berkas={[{ kunci: d.jenis, label: nama, nama: d.berkas.nama, path: `/admin/monitoring/${id}/dokumen/${d.jenis}` }]} />
            </>
          ) : <p>Tidak ada lampiran PDF.</p>}
          <h3>Riwayat</h3>
          <RiwayatStatus item={d.riwayat} />
        </>
      )}
    </section>
  );
}

export function DetailMonitoring() {
  const daftar = useKembaliDaftar('/admin/monitoring');
  const { id } = useParams();
  const { hash, state } = useLocation();
  const { data: k, error, muat } = useApi(`/admin/monitoring/${id}`);
  useEffect(() => {
    if (!k || !k.dokumen.some((d) => '#' + d.jenis === hash)) return;
    const tujuan = document.getElementById(hash.slice(1));
    if (!tujuan) return;
    tujuan.focus({ preventScroll: true });
    tujuan.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [k, hash]);

  const kembali = <Link {...daftar} className="kembali">Kembali ke monitoring magang</Link>;
  if (error || !k) return (
    <div className="halaman dok admin-lebar">
      {kembali}
      <h1 className="judul">Detail Monitoring Magang</h1>
      {error ? <GagalDokumen muat={muat}>{error.message}</GagalDokumen> : <Muat />}
    </div>
  );
  const m = k.mahasiswa;
  const total = k.matkul.reduce((t, x) => t + x.sks_diakui, 0);
  const wajib = k.dokumen.filter((d) => d.wajib);
  const disetujui = wajib.filter((d) => d.status === 'disetujui').length;
  const menunggu = k.dokumen.some((d) => d.status === 'menunggu');
  const status = disetujui === wajib.length ? 'selesai' : menunggu ? 'menunggu' : 'belum_lengkap';

  return (
    <div className="halaman dok admin-lebar">
      {kembali}
      <header>
        <h1 className="judul">Detail Monitoring Magang</h1>
        <p className="sub">{m.nama} · {m.npm} · {k.nama_perusahaan}</p>
      </header>
      <div className="dok-sorot">
        <div className="dok-baris">
          <Persetujuan nama={m.nama} disetujui={disetujui} total={wajib.length} />
          <StatusDokumen nilai={status} />
        </div>
        <nav className="dok-pintasan" aria-label="Langsung ke dokumen">
          {k.dokumen.map((d) => (
            <Link key={d.jenis} className="dok-tautan" to={`#${d.jenis}`} state={state} replace>
              {JENIS[d.jenis]} <Badge nilai={statusDokumen(d)} />
            </Link>
          ))}
        </nav>
      </div>
      <dl className="dok-meta">
        <div><dt>Profil mahasiswa</dt><dd>Sistem Informasi · {m.email}</dd></div>
        <div><dt>Posisi dan periode</dt><dd>{k.posisi} · {rentang(k.tgl_mulai, k.tgl_selesai)}</dd></div>
        <div><dt>Dosen pendamping</dt><dd>{k.dosen?.nama ?? <Link to={`/admin/penugasan/${k.id}`} className="dok-tautan">Tugaskan dosen</Link>}</dd></div>
        <div><dt>Konversi SKS</dt><dd>{total} SKS · Disetujui{k.disetujui_pada && ` pada ${tanggalPanjang(k.disetujui_pada)}`} · {k.surat?.nomor_surat ?? 'Nomor surat belum tersedia'}</dd></div>
      </dl>
      <div className="dok-rincian">
        {k.dokumen.map((d) => <BerkasMahasiswa key={`${k.id}-${d.jenis}`} id={k.id} dokumen={d} />)}
      </div>
    </div>
  );
}
