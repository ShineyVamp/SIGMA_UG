import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../api';
import Badge from '../components/Badge.jsx';
import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import { GagalDokumen, JENIS, waktuDokumen } from '../components/Dokumen.jsx';
import Muat from '../components/Muat.jsx';
import { TabPanel } from '../components/Tabs.jsx';

const TAB = [['semua', 'Semua jenis'], ...Object.entries(JENIS)];
const STATUS = {
  semua: 'Semua status', periksa: 'Semua yang perlu diperiksa',
  belum_diunggah: 'Belum dikumpulkan', menunggu: 'Menunggu pemeriksaan awal',
  menunggu_ulang: 'Menunggu pemeriksaan ulang', perlu_perbaikan: 'Perlu perbaikan', disetujui: 'Disetujui',
};

function cocok(x, cari) {
  return `${x.nama ?? x.mahasiswa} ${x.npm}`.toLowerCase().includes(cari.trim().toLowerCase());
}

function useAntrean(jenis) {
  const path = (tipe) => jenis === 'semua' || jenis === tipe ? `/dosen/monitoring?jenis=${tipe}` : null;
  const logbook = useApi(path('logbook'));
  const laporan = useApi(path('laporan_akhir'));
  const nilai = useApi(path('nilai_mitra'));
  const sertifikat = useApi(path('sertifikat'));
  const sumber = { logbook, laporan_akhir: laporan, nilai_mitra: nilai, sertifikat };
  if (jenis !== 'semua') return sumber[jenis];
  const daftar = Object.values(sumber);
  const gagal = daftar.filter((x) => x.error);
  if (gagal.length) return { error: gagal[0].error, muat: () => gagal.forEach((x) => x.muat()) };
  if (daftar.some((x) => !x.data)) return {};
  const data = daftar.flatMap((x) => x.data).sort((a, b) => (b.diunggah_pada ?? '').localeCompare(a.diunggah_pada ?? ''));
  return { data };
}

export function DaftarMonitoring() {
  const [params, setParams] = useSearchParams();
  const jenis = TAB.find(([key]) => params.get('jenis') === key)?.[0] ?? 'logbook';
  const status = Object.hasOwn(STATUS, params.get('status')) ? params.get('status') : 'semua';
  const [{ cari }, saring] = useFilterDaftar({ cari: '' });
  const { data, error, muat } = useAntrean(jenis);
  const detail = useDetailDaftar(data);
  const hasil = data?.filter((x) => cocok(x, cari) && (status === 'periksa'
    ? ['menunggu', 'menunggu_ulang'].includes(x.status)
    : status === 'semua' || x.status === status));

  const idBaris = (x) => x && `baris-${x.id}-${x.jenis}`;

  function pilih(tipe, kondisi, pencarian = cari) {
    const filter = { jenis: tipe };
    if (kondisi !== 'semua') filter.status = kondisi;
    setParams(filter, { replace: true, state: { filter: { cari: pencarian } } });
  }

  return (
    <div className="halaman dok admin-lebar">
      <header className="halaman-kepala">
        <div>
          <h1 className="judul">Monitoring Magang</h1>
          <p className="sub">Periksa dokumen mahasiswa bimbingan Anda.</p>
        </div>
        <Link to="/dosen/riwayat" {...detail('riwayat-monitoring')} className="btn garis">Riwayat monitoring</Link>
      </header>
      <div className="dok-filter">
        <label>Cari nama atau NPM
          <input type="search" value={cari} onChange={(e) => saring({ cari: e.target.value })} />
        </label>
        <label>Status pemeriksaan
          <select value={status} onChange={(e) => pilih(jenis, e.target.value)}>
            {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <button className="btn garis" onClick={() => pilih('semua', 'semua', '')}>Hapus filter</button>
      </div>
      <TabPanel label="Jenis dokumen" items={TAB} aktif={jenis} onPilih={(value) => pilih(value, status)}>
        {error ? <GagalDokumen muat={muat}>Antrean belum bisa dimuat. {error.message}</GagalDokumen> : !hasil ? <Muat /> : (
          <>
            <p className="sub" role="status">{hasil.length ? `${hasil.length} dokumen` : 'Tidak ada dokumen yang cocok. Coba ubah filter atau pencarian.'}</p>
            <ol className="dok-daftar">
              {hasil.map((x, i) => (
                <li key={`${x.id}-${x.jenis}`} className="dok-baris-data">
                  <div>
                    <strong>{i + 1}. {x.nama}</strong>
                    <p>{x.npm} · {x.nama_perusahaan}</p>
                  </div>
                  <div>
                    <strong>{JENIS[x.jenis]}</strong>
                    {x.status !== 'belum_diunggah' && <p>{x.nama_berkas ?? 'Ringkasan tertulis'}</p>}
                    {x.diunggah_pada && <p>{waktuDokumen(x.diunggah_pada)}</p>}
                  </div>
                  <Badge nilai={x.status} />
                  <Link className="btn garis" to={`/dosen/monitoring/${x.id}/${x.jenis}`} {...detail(idBaris(x), idBaris(hasil[i + 1] ?? hasil[i - 1]))}>
                    {['menunggu', 'menunggu_ulang'].includes(x.status) ? 'Periksa' : 'Detail'}
                    <span className="sr"> {JENIS[x.jenis]} · {x.nama} · {x.npm}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}
      </TabPanel>
    </div>
  );
}

export function RiwayatMonitoring() {
  const daftar = useKembaliDaftar('/dosen/monitoring');
  const { data, error, muat } = useApi('/dosen/riwayat');
  const [{ cari, jenis }, saring] = useFilterDaftar({ cari: '', jenis: 'semua' });
  const detail = useDetailDaftar(data);
  const hasil = data?.filter((x) => cocok(x, cari) && (jenis === 'semua' || jenis === x.jenis));

  return (
    <div className="halaman dok admin-lebar">
      <Link {...daftar} className="kembali">Kembali ke monitoring magang</Link>
      <header>
        <h1 className="judul">Riwayat Monitoring</h1>
        <p className="sub">Pencarian mencakup hingga 200 aktivitas terbaru mahasiswa bimbingan Anda.</p>
      </header>
      <div className="dok-filter">
        <label>Cari nama atau NPM
          <input type="search" value={cari} onChange={(e) => saring({ cari: e.target.value })} />
        </label>
        <label>Jenis dokumen
          <select value={jenis} onChange={(e) => saring({ jenis: e.target.value })}>
            {TAB.map(([k, l]) => <option value={k} key={k}>{l}</option>)}
          </select>
        </label>
        <button className="btn garis" disabled={!cari && jenis === 'semua'} onClick={() => saring({ jenis: 'semua', cari: '' })}>Hapus filter</button>
      </div>
      {error ? <GagalDokumen muat={muat}>{error.message}</GagalDokumen> : !hasil ? <Muat /> : (
        <section>
          <h2 aria-live="polite">{data.length === 0 ? 'Belum ada aktivitas' : `${hasil.length} dari ${data.length} aktivitas`}</h2>
          {data.length > 0 && !hasil.length && <p className="sub">Tidak ada hasil. Coba nama lain atau hapus filter.</p>}
          <ol className="dok-daftar">
            {hasil.map((x, i) => (
              <li key={i} className="dok-baris-data riwayat-dosen">
                <div><strong>{x.mahasiswa}</strong><p>{x.npm}</p></div>
                <div>{x.judul}{x.catatan && <p>{x.catatan}</p>}</div>
                <div>{waktuDokumen(x.pada)}<p>{x.oleh && `Oleh ${x.oleh}`}</p></div>
                <Link className="btn garis" to={`/dosen/monitoring/${x.id}/${x.jenis}`} {...detail(`riwayat-${x.id}-${x.jenis}-${x.pada}`)}>
                  Detail<span className="sr"> {JENIS[x.jenis]} · {x.mahasiswa} · {waktuDokumen(x.pada)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
