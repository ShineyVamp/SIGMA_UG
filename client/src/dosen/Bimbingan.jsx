import { Link, useLocation, useParams } from 'react-router-dom';
import { useApi } from '../api';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import { GagalDokumen, JENIS, Persetujuan, waktuDokumen } from '../components/Dokumen.jsx';
import Muat from '../components/Muat.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { durasi, rentang, tanggalAngka, tanggalPanjang } from '../format';
import { inisial } from './DosenShell.jsx';

export function DashboardDosen() {
  const { data: d, error, muat } = useApi('/dosen/dashboard');
  const { data: profil } = useApi('/dosen/profil');
  const detail = useDetailDaftar(d);
  if (error) return <GagalDokumen muat={muat}>Dasbor belum bisa dimuat. {error.message}</GagalDokumen>;
  if (!d) return <Muat />;
  const r = d.ringkasan;
  const antrean = [
    ['Laporan akhir menunggu pemeriksaan', r.laporan_menunggu, '/dosen/monitoring?jenis=laporan_akhir&status=periksa'],
    ['Logbook menunggu pemeriksaan', r.logbook_menunggu, '/dosen/monitoring?jenis=logbook&status=periksa'],
    ['Dokumen perlu perbaikan', r.perlu_perbaikan, '/dosen/monitoring?jenis=semua&status=perlu_perbaikan'],
    ['Mahasiswa bimbingan', r.bimbingan, '/dosen/bimbingan'],
  ];
  const tenggat = [
    ['Pemeriksaan dokumen', d.jadwal.batas_pemeriksaan],
    ['Batas revisi mahasiswa', d.jadwal.batas_revisi],
    ['Monitoring magang berakhir', d.jadwal.akhir_magang],
  ];
  return (
    <div className="halaman dok admin-lebar">
      <header>
        <h1 className="judul">Bimbingan magang</h1>
        <p className="sub">{profil?.nama && `${profil.nama} · `}Dosen pendamping</p>
      </header>
      <div className="dok-kolom">
        <section>
          <h2>Antrean pemeriksaan</h2>
          <div className="dok-indeks">
            {antrean.map(([label, angka, to]) => (
              <Link to={to} key={to}><strong>{angka}</strong><span>{label}</span></Link>
            ))}
          </div>
        </section>
        <section>
          <h2>Jadwal dan tenggat</h2>
          <dl className="dok-waktu">
            {tenggat.map(([label, tgl]) => (
              <div key={label}><dt>{label}</dt><dd>{tgl ? tanggalPanjang(tgl) : 'Belum ditetapkan'}</dd></div>
            ))}
          </dl>
        </section>
      </div>
      <section>
        <div className="dok-baris">
          <h2>Dokumen terbaru yang menunggu</h2>
          <Link className="dok-tautan" to="/dosen/monitoring?jenis=semua&status=periksa">Lihat semua</Link>
        </div>
        {d.aktivitas.length === 0 ? <p className="kosong">Tidak ada dokumen yang menunggu pemeriksaan.</p> : (
          <ul className="dok-daftar">
            {d.aktivitas.map((x) => (
              <li className="dok-baris-data" key={`${x.id}-${x.jenis}`}>
                <div><strong>{x.nama}</strong><p>{x.npm}</p></div>
                <div>{JENIS[x.jenis]}<p>{waktuDokumen(x.pada)}</p></div>
                <Badge nilai={x.status} />
                <Link className="btn garis" to={`/dosen/monitoring/${x.id}/${x.jenis}`} {...detail(`dok-${x.id}-${x.jenis}`)}>
                  Periksa<span className="sr"> {JENIS[x.jenis]} · {x.nama}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2>Mahasiswa bimbingan terbaru</h2>
        <p className="sub">Baru ditetapkan oleh Admin Prodi.</p>
        {d.terbaru.length === 0 ? <p className="kosong">Belum ada mahasiswa bimbingan.</p> : (
          <ul className="dok-daftar">
            {d.terbaru.map((x) => (
              <li key={x.id}><Link className="dok-tautan" to={`/dosen/bimbingan/${x.id}`} {...detail(`baru-${x.id}`)}>{x.nama} · {x.npm}</Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function DaftarBimbingan() {
  const [{ cari, magang }, saring] = useFilterDaftar({ cari: '', magang: 'semua' });
  const { data, error, muat } = useApi(`/dosen/bimbingan?q=${encodeURIComponent(cari)}&magang=${magang}`);
  const detail = useDetailDaftar(data);
  return (
    <div className="halaman admin-lebar dok">
      <header>
        <h1 className="judul">Mahasiswa Bimbingan</h1>
        <p className="sub" role="status">Sistem Informasi{data && ` · ${data.length} mahasiswa`}</p>
      </header>
      <div className="dok-filter">
        <label>Cari nama atau NPM
          <input type="search" value={cari} onChange={(e) => saring({ cari: e.target.value })} />
        </label>
        <label>Status magang
          <select value={magang} onChange={(e) => saring({ magang: e.target.value })}>
            <option value="semua">Semua</option><option value="berjalan">Berjalan</option><option value="selesai">Selesai</option>
          </select>
        </label>
        <button className="btn garis" disabled={!cari && magang === 'semua'} onClick={() => saring({ cari: '', magang: 'semua' })}>Hapus filter</button>
      </div>
      {error ? <GagalDokumen muat={muat}>{error.message}</GagalDokumen> : !data ? <Muat /> :
        data.length === 0 ? <p className="kosong">Tidak ada mahasiswa bimbingan yang cocok.</p> : (
          <ol className="dok-daftar">
            {data.map((x, i) => (
              <li className="dok-baris-data bimbingan" key={x.id}>
                <div><strong>{i + 1}. {x.nama}</strong><p>{x.npm}</p></div>
                <div>{x.nama_perusahaan}<p>{rentang(x.tgl_mulai, x.tgl_selesai)}</p></div>
                <Persetujuan {...x.progres} nama={x.nama} />
                <Badge nilai={x.status_magang} />
                <Link className="btn garis" to={`/dosen/bimbingan/${x.id}`} {...detail(`baris-${x.id}`)}>
                  Detail<span className="sr"> {x.nama} · {x.npm}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
    </div>
  );
}

export function DetailBimbingan() {
  const { id } = useParams();
  const { data: b, error, muat } = useApi(`/dosen/bimbingan/${id}`);
  const dariDasbor = useLocation().state?.daftar?.pathname === '/dosen';
  const daftar = useKembaliDaftar(dariDasbor ? '/dosen' : '/dosen/bimbingan');
  const detail = useDetailDaftar(b);
  if (error) return <GagalDokumen muat={muat}>{error.message}</GagalDokumen>;
  if (!b) return <Muat />;
  const k = b.konversi;
  const disetujui = ['diterbitkan', 'selesai'].includes(k.status);
  return (
    <div className="halaman admin-lebar dok">
      <Link {...daftar} className="kembali">Kembali ke {dariDasbor ? 'dasbor dosen' : 'mahasiswa bimbingan'}</Link>
      <header className="dok-baris">
        <div className="dok-nama">
          <span className="avatar-besar" aria-hidden="true">{inisial(b.nama)}</span>
          <div>
            <h1 className="judul">{b.nama}</h1>
            <p className="sub">{b.npm} · Sistem Informasi · FIKTI · Semester {b.semester} · {b.tahun_akademik ?? '–'}</p>
          </div>
        </div>
        <Badge nilai={b.status_magang} label={b.status_magang === 'selesai' ? 'Magang selesai' : 'Magang berjalan'} />
      </header>
      <dl className="dok-kontak"><div><dt>Email</dt><dd>{b.email}</dd></div><div><dt>Telepon</dt><dd>{b.no_telepon}</dd></div></dl>
      <section>
        <div className="dok-baris">
          <h2>Dokumen magang</h2>
          <Persetujuan {...b.progres} nama={b.nama} />
        </div>
        <ul className="dok-daftar">
          {b.dokumen.map((d) => (
            <li className="dok-baris-data" key={d.jenis}>
              <strong>{JENIS[d.jenis]}</strong>
              <div>
                <p>Dikumpulkan · {d.diunggah_pada ? tanggalAngka(d.diunggah_pada) : 'Belum ada'}</p>
                <p>Diperiksa · {d.diperiksa_pada ? tanggalAngka(d.diperiksa_pada) : 'Belum ada'}</p>
              </div>
              <Badge nilai={d.status} />
              <Link className="btn garis" to={`/dosen/monitoring/${b.id}/${d.jenis}`} {...detail(`dok-${d.jenis}`)}>
                Lihat detail<span className="sr"> {JENIS[d.jenis]} · {b.nama}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <div className="dok-kolom">
        <section className="dok-blok">
          <h2>{b.nama_perusahaan}</h2>
          <p>Divisi · {b.posisi}</p>
          <p>{b.alamat_perusahaan}</p>
          <p>{rentang(b.tgl_mulai, b.tgl_selesai)} ({durasi(b.tgl_mulai, b.tgl_selesai)})</p>
        </section>
        <section className="dok-blok">
          <div className="dok-baris"><h2>Konversi SKS</h2><Badge nilai={disetujui ? 'disetujui' : k.status} /></div>
          {k.matkul.length > 0 && <p>{k.matkul.map((m) => m.nama_mk).join(', ')} · {k.total_sks} SKS</p>}
          {k.nomor_surat && (
            <>
              <p>Nomor surat {k.nomor_surat} · Hanya baca</p>
              <TautanBerkas className="btn garis" path={`/dosen/bimbingan/${b.id}/surat`}>Lihat surat konversi</TautanBerkas>
            </>
          )}
        </section>
      </div>
      <section>
        <h2>Aktivitas mahasiswa</h2>
        {b.aktivitas.length === 0 ? <p className="kosong">Belum ada aktivitas.</p> : <RiwayatStatus item={b.aktivitas} />}
      </section>
    </div>
  );
}
