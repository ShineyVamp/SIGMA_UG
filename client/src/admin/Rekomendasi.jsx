import { useDetailDaftar, useFilterDaftar, useKembaliDaftar } from '../components/daftar';
import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
import { useEffect, useRef, useState } from 'react';
import { GagalMuat, Identitas, useTindakan } from './Tindakan.jsx';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, bukaBerkas, useApi } from '../api';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import Badge from '../components/Badge.jsx';
import Dialog from '../components/Dialog.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import DaftarPratinjau from '../components/Pratinjau.jsx';
import RiwayatStatus from '../components/RiwayatStatus.jsx';
import { tanggalAngka, tanggalPanjang } from '../format';

const FILTER = [['semua', 'Semua Status'], ['diajukan', 'Menunggu Pemeriksaan'], ['diterbitkan', 'Disetujui'], ['perbaikan', 'Perlu Perbaikan'], ['ditolak', 'Ditolak']];
const DOKUMEN = [['rangkuman_nilai', 'Rangkuman nilai terakhir'], ['surat_izin_orang_tua', 'Surat izin orang tua'], ['bukti_pembayaran', 'Bukti pembayaran'], ['contoh_surat_perusahaan', 'Contoh surat perusahaan (opsional)']];

// Pengajuan yang dikembalikan ke mahasiswa berstatus draft di server; di sini tampil sebagai "Perlu Perbaikan".
const StatusRek = ({ p }) => (p.status === 'draft' ? <Badge nilai="draft" label="Perlu Perbaikan" /> : <Badge nilai={p.status} label={{ diajukan: 'Menunggu Pemeriksaan', diterbitkan: 'Disetujui' }[p.status]} />);

const BATAS_VALIDASI = 200;

function HasilMassal({ hasil, onTutup, detail }) {
  const judul = useRef(null);
  useEffect(() => { judul.current.focus(); }, [hasil]);
  return (
    <section className="rek-hasil" aria-label="Hasil validasi">
      <div className="admin-baris">
        <h2 tabIndex={-1} ref={judul}>Hasil validasi</h2>
        <button className="btn garis kecil" onClick={onTutup}>Tutup hasil</button>
      </div>
      <p role="status">{['disetujui', 'ditolak', 'dilewati'].map((k) => `${hasil.filter((h) => h.hasil === k).length} ${k}`).join(' · ')}</p>
      <ul className="rek-tujuan">
        {hasil.map((h) => (
          <li key={h.id}>
            <Identitas mahasiswa={h.mahasiswa} perusahaan={h.nama_perusahaan} />
            <Badge nilai={h.hasil} label={h.hasil === 'dilewati' ? 'Dilewati' : undefined} />
            <p>{h.nomor_surat ? `Nomor surat ${h.nomor_surat}` : h.alasan}</p>
            <Link className="admin-tautan" to={`/admin/rekomendasi/${h.id}`} {...detail(`hasil-${h.id}`)}>
              Lihat pengajuan {h.nomor}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DaftarRekomendasi() {
  const [params, setParams] = useSearchParams();
  const status = FILTER.some(([k]) => k === params.get('status')) ? params.get('status') : 'semua';
  const [{ cari }, saringDaftar] = useFilterDaftar({ cari: '' });
  const { data, error, muat, memuat } = useApi(`/admin/rekomendasi?status=${status}&q=${encodeURIComponent(cari)}`);
  const detail = useDetailDaftar(data);
  const [hasil, setHasil] = useState(null);
  const pencarian = useRef(null);
  const saring = (nilai, kata) => setParams({ status: nilai }, { state: { filter: { cari: kata } } });

  return (
    <div className="halaman admin-lebar kerja-admin rek-antrean">
      <header className="halaman-kepala">
        <div>
          <h1>Pengajuan Surat Rekomendasi</h1>
          <p className="sub">Periksa satu pengajuan atau pilih beberapa untuk divalidasi. Surat langsung terbit saat pengajuan disetujui.</p>
        </div>
        <div className="admin-aksi">
          <Link to="/admin/kategori-perusahaan" {...detail('kelola-kategori')} className="btn garis kecil">Kategori Perusahaan</Link>
          <Link to="/admin/template-surat?jenis=rekomendasi" {...detail('kelola-templat')} className="btn garis kecil">Templat Surat</Link>
        </div>
      </header>
      {hasil && <HasilMassal hasil={hasil} detail={detail} onTutup={() => { setHasil(null); pencarian.current.focus(); }} />}
      <div className="admin-filter">
        <label>Cari pengajuan
          <input ref={pencarian} type="search" placeholder="Nama, NPM, atau perusahaan" value={cari} onChange={(e) => saringDaftar({ cari: e.target.value })} />
        </label>
        <label>Status pengajuan
          <select value={status} onChange={(e) => saring(e.target.value, cari)}>
            {FILTER.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
        {data && !error && <span className="admin-redup" role="status">{data.length} pengajuan</span>}
      </div>
      {error ? <GagalMuat judul="Daftar pengajuan gagal dimuat." muat={muat} memuat={memuat} /> : !data ? <Muat /> : data.length === 0 ? (
        <div className="admin-kosong">
          <p>{cari || status !== 'semua' ? 'Tidak ada pengajuan yang cocok.' : 'Belum ada pengajuan surat rekomendasi.'}</p>
          {(cari || status !== 'semua') && <button className="btn garis" onClick={() => saring('semua', '')}>Hapus filter</button>}
        </div>
      ) : (
        <AntreanRekomendasi key={`${status}:${cari}`} data={data} detail={detail} muat={muat} setHasil={setHasil} />
      )}
    </div>
  );
}

function AntreanRekomendasi({ data, detail, muat, setHasil }) {
  const [pilih, setPilih] = useState(new Set());
  const [konfirmasi, setKonfirmasi] = useState(false);
  const { sibuk, galat, jalankan, hapusGalat } = useTindakan();
  const tersedia = data.filter((p) => p.status === 'diajukan');
  const sasaran = tersedia.filter((p) => pilih.has(p.id));
  const semua = tersedia.length > 0 && tersedia.length === sasaran.length;
  const terlaluBanyak = sasaran.length > BATAS_VALIDASI;

  function centang(id) {
    const baru = new Set(pilih);
    if (baru.has(id)) baru.delete(id);
    else baru.add(id);
    setPilih(baru);
  }

  function proses() {
    if (!sasaran.length || terlaluBanyak) return;
    jalankan('validasi', async () => {
      const ids = sasaran.map((p) => p.id);
      const { hasil } = await api('/admin/rekomendasi/validasi', { method: 'POST', body: { ids } });
      const identitas = new Map(sasaran.map((p) => [p.id, p]));
      setHasil(hasil.map((h) => ({ ...identitas.get(h.id), ...h })));
      setKonfirmasi(false);
      setPilih(new Set());
      await muat();
    });
  }

  return (
    <>
      {sasaran.length > 0 && (
        <div className="rek-pilihan">
          <div>
            <strong role="status">{sasaran.length} pengajuan dipilih</strong>
            <p className="admin-redup">Mengubah pencarian atau status akan menghapus pilihan.</p>
            {terlaluBanyak && <p className="pesan galat" role="alert">Pilih maksimal {BATAS_VALIDASI} pengajuan sekaligus.</p>}
          </div>
          <div className="admin-aksi">
            <button className="btn garis kecil" disabled={sibuk} onClick={() => setPilih(new Set())}>Batal</button>
            <button className="btn isi kecil" disabled={sibuk || terlaluBanyak} onClick={() => { hapusGalat(); setKonfirmasi(true); }}>Validasi Terpilih</button>
          </div>
        </div>
      )}
      <Tabel>
        <table className="tabel-admin" aria-label="Pengajuan surat rekomendasi">
          <thead>
            <tr>
              <th>{tersedia.length > 0 && (
                <input type="checkbox" aria-label="Pilih semua pengajuan yang menunggu pemeriksaan" checked={semua} disabled={sibuk}
                  ref={(el) => { if (el) el.indeterminate = sasaran.length > 0 && !semua; }}
                  onChange={() => setPilih(new Set(semua ? [] : tersedia.map((p) => p.id)))} />
              )}</th>
              <th>No</th><th>Mahasiswa Sistem Informasi</th><th>Perusahaan tujuan</th><th>Diajukan</th><th>Status</th><th><span className="sr">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            {data.map((p, i) => (
              <tr key={p.id} className={pilih.has(p.id) ? 'dipilih' : ''}>
                <td>{p.status === 'diajukan' && <input type="checkbox" disabled={sibuk} aria-label={`Pilih ${p.mahasiswa.nama}, ${p.mahasiswa.npm}, ${p.nomor}`} checked={pilih.has(p.id)} onChange={() => centang(p.id)} />}</td>
                <td>{i + 1}</td>
                <td><Identitas mahasiswa={p.mahasiswa} /></td>
                <td>{p.nama_perusahaan}<small>{p.nomor}</small></td>
                <td>{tanggalAngka(p.diajukan_pada)}</td>
                <td><StatusRek p={p} /></td>
                <td>
                  <Link className="btn garis kecil" to={`/admin/rekomendasi/${p.id}`} {...detail(`baris-${p.id}`)}>
                    {p.status === 'diajukan' ? 'Periksa' : p.status === 'diterbitkan' ? 'Lihat Surat' : 'Detail'}
                    <span className="sr"> {p.mahasiswa.nama}, {p.mahasiswa.npm}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tabel>
      {konfirmasi && sasaran.length > 0 && (
        <Dialog judul={`Validasi ${sasaran.length} pengajuan?`} lebar={560} sibuk={sibuk} onTutup={() => setKonfirmasi(false)}>
          <p className="isi">Surat langsung terbit bagi yang memenuhi syarat. Pengajuan yang tidak memenuhi syarat ditolak beserta alasannya. Data diri yang belum diverifikasi akan dilewati.</p>
          <ul className="rek-tujuan" aria-label="Penerima validasi" tabIndex={0}>
            {sasaran.map((p) => (
              <li key={p.id}>
                <Identitas mahasiswa={p.mahasiswa} perusahaan={p.nama_perusahaan} />
                <span className="admin-redup">{p.nomor}</span>
              </li>
            ))}
          </ul>
          {galat && <p className="pesan galat" role="alert">{galat}</p>}
          <div className="dialog-aksi">
            <button className="btn garis" disabled={sibuk} onClick={() => setKonfirmasi(false)}>Batal</button>
            <button className="btn isi" disabled={sibuk || terlaluBanyak} onClick={proses}>
              {sibuk ? 'Memproses…' : `Validasi ${sasaran.length} Pengajuan`}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}

// Status satu syarat pada tabel "Informasi Akademik": data yang belum diverifikasi tidak dinilai.
function StatusSyarat({ ok, terverifikasi }) {
  if (!terverifikasi) return <span className="badge kuning">Belum diverifikasi</span>;
  return ok ? <span className="badge hijau">Sesuai</span> : <span className="badge merah">Tidak sesuai</span>;
}

// Tanda tangan dikecilkan (maks. 600×300 px, PNG transparan) agar ringan dikirim ke server.
async function ttdKeDataUrl(file) {
  const img = await createImageBitmap(file);
  const skala = Math.min(1, 600 / img.width, 300 / img.height);
  const kanvas = document.createElement('canvas');
  kanvas.width = Math.max(1, Math.round(img.width * skala));
  kanvas.height = Math.max(1, Math.round(img.height * skala));
  try {
    kanvas.getContext('2d').drawImage(img, 0, 0, kanvas.width, kanvas.height);
    return kanvas.toDataURL('image/png');
  } finally {
    img.close();
  }
}

function DialogTerbit({ p, ulang, onTutup, tindakan, kirim }) {
  const { aktif, sibuk, jalankan, galat, hapusGalat } = tindakan;
  const [nomor, setNomor] = useState('');
  const [ttd, setTtd] = useState('');
  const [proses, setProses] = useState(false);
  const [galatTtd, setGalatTtd] = useState('');
  const berkas = useRef(null);
  const terkunci = sibuk || proses || !!galatTtd;
  const surat = { nomor_surat: nomor.trim(), ttd };

  async function pilihTtd(file) {
    hapusGalat();
    setTtd('');
    setGalatTtd('');
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) return setGalatTtd('Pilih gambar PNG atau JPG.');
    setProses(true);
    try {
      const url = await ttdKeDataUrl(file);
      if (url.length > 80_000) return setGalatTtd('Gambar terlalu besar. Gunakan tanda tangan yang lebih sederhana (maks. 60 KB).');
      setTtd(url);
    } catch {
      setGalatTtd('Tanda tangan tidak terbaca. Pilih gambar PNG atau JPG lain, atau gunakan tanda tangan bawaan.');
    } finally {
      setProses(false);
    }
  }

  return (
    <Dialog lebar={560} judul={ulang ? 'Terbitkan Ulang Surat' : 'Setujui dan Terbitkan Surat'} onTutup={onTutup} sibuk={sibuk}>
      <Identitas mahasiswa={p.mahasiswa} perusahaan={p.nama_perusahaan} />
      <p className="isi">{ulang ? 'Surat lama akan diganti. Tanggal surat tetap tanggal persetujuan.' : 'Setelah disetujui, surat langsung terbit dan bisa diunduh mahasiswa.'}</p>
      <div className="aksi-form">
        <label>Nomor surat
          <input maxLength={50} disabled={sibuk} value={nomor} onChange={(e) => { setNomor(e.target.value); hapusGalat(); }}
            placeholder={ulang ? p.surat?.nomor_surat : 'Contoh 118/PS-SI/S1/VIII/2026'} aria-describedby="petunjuk-nomor" />
        </label>
        <p className="admin-redup" id="petunjuk-nomor">{ulang ? 'Kosongkan untuk tetap memakai nomor sekarang.' : 'Kosongkan untuk nomor otomatis (NNN/REK/SI-UG/BLN/TTTT).'}</p>
        <label>Tanda tangan digital Ketua Prodi (opsional)
          <input ref={berkas} type="file" accept="image/png,image/jpeg" disabled={sibuk || proses} aria-describedby="petunjuk-ttd"
            onChange={(e) => pilihTtd(e.target.files[0])} />
        </label>
        <p className="admin-redup" id="petunjuk-ttd">Gunakan PNG atau JPG. Tanpa unggahan, surat memakai tanda tangan bawaan sistem.</p>
        {proses && <p role="status">Memproses tanda tangan…</p>}
        {galatTtd && <p className="pesan galat" role="alert">{galatTtd}</p>}
        {ttd && <img className="rek-ttd" src={ttd} alt="Tanda tangan yang akan dipakai" />}
        {(ttd || galatTtd) && <button className="btn garis kecil" disabled={sibuk} onClick={() => { berkas.current.value = ''; pilihTtd(null); }}>Gunakan tanda tangan bawaan</button>}
      </div>
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
      <div className="dialog-aksi">
        <button className="btn garis" disabled={sibuk} onClick={onTutup}>Batal</button>
        <button className="btn garis" disabled={terkunci} onClick={() => jalankan('pratinjau', () => bukaBerkas(`/admin/rekomendasi/${p.id}/pratinjau`, surat))}>
          {aktif === 'pratinjau' ? 'Menyiapkan PDF…' : 'Pratinjau PDF'}
        </button>
        <button className="btn isi" disabled={terkunci} onClick={() => kirim(ulang ? 'surat/ulang' : 'setujui', surat, ulang ? 'Surat diterbitkan ulang.' : 'Pengajuan disetujui dan surat diterbitkan.')}>
          {aktif === 'kirim' ? 'Menerbitkan…' : ulang ? 'Terbitkan Ulang' : 'Setujui dan Terbitkan'}
        </button>
      </div>
    </Dialog>
  );
}

export function DetailRekomendasiAdmin() {
  const daftar = useKembaliDaftar('/admin/rekomendasi');
  const { id } = useParams();
  const detail = useApi(`/admin/rekomendasi/${id}`);
  return (
    <div className="halaman admin-lebar kerja-admin">
      <Link {...daftar} className="kembali">← Kembali ke daftar</Link>
      {detail.error ? <GagalMuat judul="Pengajuan gagal dimuat." {...detail} /> : !detail.data ? <Muat /> : (
        <Pemeriksaan key={id} p={detail.data} muat={detail.muat} />
      )}
    </div>
  );
}

function Pemeriksaan({ p, muat }) {
  const bukaDataDiri = useDetailDaftar(p);
  const [catatan, setCatatan] = useState({ perbaikan: '', tolak: '' });
  const [mode, setMode] = useState(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [pesan, setPesan] = useState('');
  const tindakan = useTindakan();
  const { sibuk, galat, hapusGalat } = tindakan;
  const tolak = mode === 'tolak';
  const alasan = catatan[mode]?.trim() ?? '';

  function pilihMode(aksi) {
    hapusGalat();
    setKonfirmasi(false);
    setMode(aksi);
    setPesan('');
  }

  function kirim(rute, body, hasil) {
    tindakan.jalankan('kirim', async () => {
      await api(`/admin/rekomendasi/${p.id}/${rute}`, { method: 'POST', body });
      await muat();
      setMode(null);
      setKonfirmasi(false);
      setCatatan({ perbaikan: '', tolak: '' });
      setPesan(hasil);
    });
  }

  const m = p.mahasiswa;
  const terverifikasi = m.status_verifikasi === 'terverifikasi';
  const berkas = DOKUMEN.map(([jenis, label]) => {
    const d = (p.dokumen ?? []).find((x) => x.jenis === jenis);
    return { kunci: jenis, label, nama: d?.nama, pada: d?.diunggah_pada, path: d ? `/admin/rekomendasi/${p.id}/dokumen/${jenis}` : null };
  });
  const terbit = p.status === 'diterbitkan';

  return (
    <>
      <header className="masuk">
        <h1 className="judul">{terbit ? 'Detail Pengajuan Surat Rekomendasi' : 'Detail Pemeriksaan Surat Rekomendasi'}</h1>
        <p className="sub">Pengajuan {m.nama} · {tanggalAngka(p.diajukan_pada)} · {p.nomor}</p>
      </header>
      {pesan && <p className="banner-ok" role="status">{pesan}</p>}
      {p.status === 'ditolak' && <p className="banner-galat" role="status"><strong>Pengajuan ditolak</strong>{p.alasan_penolakan}</p>}
      {p.status === 'draft' && <p className="banner-peringatan" role="status"><strong>Perlu perbaikan dari mahasiswa</strong>{p.alasan_penolakan}</p>}

      <div className="dua-kolom-admin">
        <div className="kolom-samping">
          <section className="kartu">
            <h2>Informasi Mahasiswa</h2>
            <dl className="kv-polos">
              <div><dt>Nama</dt><dd>{m.nama}</dd></div>
              <div><dt>NPM</dt><dd>{m.npm}</dd></div>
              <div><dt>Semester / TA</dt><dd>{m.semester}{p.tahun_akademik ? ` / ${p.tahun_akademik}` : ''}</dd></div>
              <div><dt>IPK</dt><dd>{m.ipk != null ? Number(m.ipk).toFixed(2) : '–'}</dd></div>
              <div><dt>Status Cuti</dt><dd>{m.status_cuti ? 'Pernah / Sedang Cuti' : 'Tidak Pernah Cuti'}</dd></div>
              <div><dt>Program Studi</dt><dd>Sistem Informasi</dd></div>
              <div><dt>Fakultas</dt><dd>FIKTI</dd></div>
              <div><dt>No. HP</dt><dd>{m.no_telepon}</dd></div>
              <div className="lebar"><dt>Email</dt><dd>{m.email}</dd></div>
            </dl>
            <div className="baris-kecil">
              <Badge nilai={m.status_verifikasi} />
              <Link {...bukaDataDiri('data-diri-mahasiswa')} to={`/admin/mahasiswa/${m.id}`} className="btn keras kecil">{terverifikasi ? 'Lihat data diri' : 'Verifikasi data diri'}</Link>
            </div>
          </section>

          {!terbit && (
            <section className="kartu">
              <h2>Informasi Akademik (data awal dari mahasiswa)</h2>
              <Tabel>
                <table>
                  <thead><tr><th>Persyaratan</th><th>Status verifikasi</th></tr></thead>
                  <tbody>
                    {p.syarat.daftar.map((x) => (
                      <tr key={x.label}>
                        <td>{x.label}{x.label.startsWith('IPK') ? ` (diinput mahasiswa: ${m.ipk != null ? Number(m.ipk).toFixed(2) : '–'})` : ''}</td>
                        <td><StatusSyarat ok={x.ok} terverifikasi={terverifikasi} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Tabel>
              <p className="banner-info" style={{ marginTop: 14 }}>Data diinput mahasiswa dan wajib diverifikasi Admin dari sumber akademik resmi di luar sistem. SIGMA UG tidak terhubung ke StudentSite.</p>
            </section>
          )}

          {Array.isArray(p.dokumen) && (
            <section className="kartu">
              <h2>Dokumen Pendukung</h2>
              <DaftarPratinjau berkas={berkas} />
            </section>
          )}
        </div>

        <div className="kolom-samping">
          <section className="kartu">
            <h2>Informasi Perusahaan Tujuan</h2>
            <dl className="kv-polos">
              <div><dt>Perusahaan</dt><dd>{p.nama_perusahaan}</dd></div>
              <div><dt>Kepada</dt><dd>{p.kepada}</dd></div>
              {p.kategori && <div><dt>Kategori</dt><dd>{p.kategori}</dd></div>}
              <div><dt>Rencana magang</dt><dd>{tanggalPanjang(p.tgl_mulai)} s.d. {tanggalPanjang(p.tgl_selesai)}</dd></div>
              <div className="lebar"><dt>Alamat</dt><dd>{p.alamat_perusahaan}</dd></div>
            </dl>
          </section>

          {terbit ? (
            <>
              <section className="kartu">
                <h2>Status Pengajuan</h2>
                <div className="baris-kecil" style={{ marginTop: 0 }}><Badge nilai="diterbitkan" label="Disetujui" /></div>
                <dl className="kv-polos satu-kolom" style={{ marginTop: 12 }}>
                  <div><dt>Diperiksa oleh</dt><dd>{p.admin_pemeriksa ?? '–'}</dd></div>
                  <div><dt>Tanggal persetujuan</dt><dd>{p.disetujui_pada ? tanggalPanjang(p.disetujui_pada) : '–'}</dd></div>
                  <div><dt>Nomor surat</dt><dd>{p.surat?.nomor_surat}</dd></div>
                </dl>
              </section>
              <section className="kartu">
                <h2>Riwayat Perubahan Status</h2>
                <RiwayatStatus item={p.riwayat_detail} />
              </section>
              <section className="kartu">
                <h2>Pratinjau Surat</h2>
                <div className="aksi-keputusan">
                  <TautanBerkas className="btn isi" path={`/admin/rekomendasi/${p.id}/surat`}>Lihat Surat (PDF)</TautanBerkas>
                  <UnduhBerkas path={`/admin/rekomendasi/${p.id}/surat`} nama={`${p.surat.nomor_surat.replaceAll('/', '-')}.pdf`} />
                  <button type="button" className="btn garis" disabled={sibuk} onClick={() => pilihMode('ulang')}>Terbitkan Ulang</button>
                </div>
                <p className="catatan-kecil">Terbitkan ulang untuk mengganti nomor surat atau tanda tangan. Mahasiswa otomatis mengunduh versi terbaru.</p>
              </section>
            </>
          ) : (
            <>
              <section className="kartu">
                <h2>Keputusan Pemeriksaan</h2>
                {p.status === 'diajukan' && (
                  <>
                    <Identitas mahasiswa={m} perusahaan={p.nama_perusahaan} />
                    {(!terverifikasi || !p.syarat.lolos) && <p className="admin-redup">
                      {!terverifikasi ? 'Verifikasi data diri mahasiswa sebelum menyetujui.' : 'Persetujuan belum tersedia karena ada syarat akademik yang belum terpenuhi.'}
                    </p>}
                    <div className="aksi-keputusan">
                      <button className="btn isi" disabled={sibuk || !terverifikasi || !p.syarat.lolos} onClick={() => pilihMode('setuju')}>Setujui Pengajuan</button>
                      <button className="btn garis" disabled={sibuk} aria-expanded={mode === 'perbaikan'} onClick={() => pilihMode(mode === 'perbaikan' ? null : 'perbaikan')}>Minta Perbaikan</button>
                      <button className="btn garis bahaya" disabled={sibuk} aria-expanded={tolak} onClick={() => pilihMode(tolak ? null : 'tolak')}>Tolak Pengajuan</button>
                    </div>
                    {(mode === 'perbaikan' || tolak) && (
                      <div className="aksi-form">
                        <label>{tolak ? 'Alasan penolakan' : 'Catatan perbaikan'} (minimal 5 karakter)
                          <textarea rows={4} required minLength={5} maxLength={500} value={catatan[mode]} aria-describedby="batas-catatan"
                            onChange={(e) => setCatatan({ ...catatan, [mode]: e.target.value })} />
                        </label>
                        <p id="batas-catatan" className="admin-redup">Mahasiswa akan menerima pesan ini. {alasan.length}/500 karakter.</p>
                        <button className="btn garis" disabled={sibuk || alasan.length < 5} onClick={() => setKonfirmasi(true)}>
                          {tolak ? 'Tinjau penolakan' : 'Tinjau permintaan perbaikan'}
                        </button>
                      </div>
                    )}
                  </>
                )}
                {p.status === 'ditolak' && <p className="isi">Pengajuan ini sudah ditolak. Mahasiswa bisa mengajukan ulang.</p>}
                {p.status === 'draft' && <p className="isi">Pengajuan dikembalikan ke mahasiswa untuk diperbaiki.</p>}
              </section>
              {p.riwayat_detail?.length > 0 && <section className="kartu"><h2>Riwayat Perubahan Status</h2><RiwayatStatus item={p.riwayat_detail} /></section>}
            </>
          )}
        </div>
      </div>

      {konfirmasi && (
        <Dialog judul={tolak ? 'Tolak pengajuan ini?' : 'Kirim permintaan perbaikan?'} onTutup={() => setKonfirmasi(false)} sibuk={sibuk}>
          <Identitas mahasiswa={m} perusahaan={p.nama_perusahaan} />
          <p className="isi">{tolak ? 'Mahasiswa akan menerima alasan penolakan dan bisa mengajukan ulang.' : 'Pengajuan dikembalikan ke mahasiswa dengan catatan berikut.'}</p>
          <p className="admin-kutip">{alasan}</p>
          {galat && <p className="pesan galat" role="alert">{galat}</p>}
          <div className="dialog-aksi">
            <button className="btn garis" disabled={sibuk} onClick={() => setKonfirmasi(false)}>Kembali</button>
            <button className={tolak ? 'btn garis bahaya' : 'btn isi'} disabled={sibuk || alasan.length < 5}
              onClick={() => kirim(mode, tolak ? { alasan } : { catatan: alasan }, tolak ? 'Penolakan dikirim ke mahasiswa.' : 'Perbaikan diminta.')}>
              {sibuk ? 'Mengirim…' : tolak ? 'Kirim Penolakan' : 'Kirim Permintaan Perbaikan'}
            </button>
          </div>
        </Dialog>
      )}
      {(mode === 'setuju' || mode === 'ulang') && (
        <DialogTerbit p={p} ulang={mode === 'ulang'} tindakan={tindakan} onTutup={() => pilihMode(null)} kirim={kirim} />
      )}
    </>
  );
}
