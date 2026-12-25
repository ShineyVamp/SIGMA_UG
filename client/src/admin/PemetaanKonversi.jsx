import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, useApi } from '../api';
import { tanggalPanjang } from '../format';
import { useDetailDaftar, useDrafDaftar } from '../components/daftar';
import Dialog from '../components/Dialog.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import Muat from '../components/Muat.jsx';
import { periksaPemetaan } from './pemetaan';

export default function Pemetaan({ pengajuan: k }) {
  const semester = k.mahasiswa.semester;
  const { data: daftar, error, muat } = useApi(semester ? `/admin/mata-kuliah?semester=${semester}` : null);

  if (!semester) return <p className="banner-galat" role="alert">Semester mahasiswa belum tersedia. Periksa data mahasiswa sebelum memetakan mata kuliah.</p>;
  if (error) return (
    <div className="banner-galat" role="alert">
      <p>Daftar mata kuliah gagal dimuat. {error.message}</p>
      <button className="btn garis kecil" onClick={muat}>Coba lagi</button>
    </div>
  );
  if (!daftar) return <Muat />;
  return <Editor k={k} daftar={daftar} />;
}

function Editor({ k, daftar }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const kembali = useDrafDaftar();
  const draf = kembali?.pengajuan === k.id ? kembali : null;
  const hasil = useRef(null);
  const mengirim = useRef(false);
  const [baris, setBaris] = useState(draf?.baris ?? k.matkul);
  const [filter, setFilter] = useState(draf?.cari ?? '');
  const detailDaftar = useDetailDaftar(daftar, () => ({ pengajuan: k.id, baris, cari: filter }));
  const kelola = detailDaftar('kelola-matkul');
  const [dialog, setDialog] = useState(null);
  const [alasan, setAlasan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const [tersimpan, setTersimpan] = useState(false);
  const [perluCek, setPerluCek] = useState(false);
  const terkunci = sibuk || perluCek;
  const detail = `/admin/konversi/${k.id}`;
  const katalog = new Map(k.matkul.map((m) => [Number(m.id_matkul), m]));
  for (const m of daftar) katalog.set(Number(m.id), m);
  const masalah = periksaPemetaan(baris, katalog, k.mahasiswa.semester);
  const total = masalah.some(Boolean) ? null : baris.reduce((t, b) => t + Number(b.sks_diakui), 0);
  const pilihan = daftar.filter((m) => `${m.kode_mk} ${m.nama_mk}`.toLowerCase().includes(filter.trim().toLowerCase()));

  function ubah(baru) {
    setBaris(baru);
    setTersimpan(false);
    setGalat('');
  }

  function sunting(index, nilai) {
    ubah(baris.map((b, i) => i === index ? { ...b, ...nilai } : b));
  }

  function valid() {
    if (total !== null && baris.length) return true;
    hasil.current.querySelector('[aria-invalid="true"]')?.focus();
    return false;
  }

  function bukaDialog(jenis) {
    if (jenis === 'setuju' && !valid()) return;
    setGalat('');
    setDialog(jenis);
  }

  async function proses(aksi) {
    if (mengirim.current || (perluCek && aksi !== 'cek')) return;
    if (['simpan', 'setuju'].includes(aksi) && !valid()) return;
    mengirim.current = true;
    setSibuk(true);
    setGalat('');
    let menerbitkan = false;
    try {
      if (aksi === 'cek') {
        const terbaru = await api(detail);
        if (terbaru.status !== 'ditinjau') return navigate(detail, { replace: true, state });
        setPerluCek(false);
        return;
      }
      if (aksi === 'tolak') {
        await api(`${detail}/tolak`, { method: 'POST', body: { alasan: alasan.trim() } });
      } else {
        const matkul = baris.map(({ id_matkul, sks_diakui, keterangan }) => ({
          id_matkul, sks_diakui: Number(sks_diakui), keterangan: keterangan ?? '',
        }));
        await api(`${detail}/hasil`, { method: 'POST', body: { matkul } });
        setTersimpan(true);
        if (aksi === 'simpan') return;
        menerbitkan = true;
        await api(`${detail}/setujui`, { method: 'POST' });
      }
      navigate(detail, { replace: true, state });
    } catch (e) {
      if (menerbitkan) {
        setPerluCek(true);
        setDialog(null);
      }
      setGalat(e.message);
    } finally {
      mengirim.current = false;
      setSibuk(false);
    }
  }

  const mahasiswa = `${k.mahasiswa.nama} · ${k.mahasiswa.npm}`;
  return (
    <>
      <div className="knv-konteks">
        <div>
          <strong>{mahasiswa}</strong>
          <p>{k.posisi} · {k.nama_perusahaan}</p>
          <p>{tanggalPanjang(k.tgl_mulai)} – {tanggalPanjang(k.tgl_selesai)}</p>
        </div>
        {k.silabus ? (
          <section className="knv-silabus">
            <p>{k.silabus.nama}</p>
            <TautanBerkas className="btn garis" path={`${detail}/silabus`}>Lihat silabus</TautanBerkas>
          </section>
        ) : <span>Silabus belum tersedia</span>}
      </div>

      <div className="knv-ruang">
        <div className="knv-kolom">
          <section className="knv-panel" ref={hasil} aria-labelledby="hasil-mk">
            <div className="knv-judul">
              <h2 id="hasil-mk" tabIndex={-1}>Hasil pemetaan</h2>
              <strong aria-live="polite">{total === null ? 'Periksa SKS' : `${total} SKS`}</strong>
            </div>
            {!baris.length && <p className="knv-catatan">Pilih mata kuliah dari daftar program studi untuk memulai pemetaan.</p>}
            {baris.map((b, i) => {
              const m = katalog.get(Number(b.id_matkul));
              const masalahBaris = masalah[i];
              const atribut = (kolom) => masalahBaris?.kolom === kolom
                ? { 'aria-invalid': true, 'aria-describedby': `galat-mk-${i}` } : {};
              const nama = m?.kode_mk ?? `baris ${i + 1}`;
              return (
                <div className="knv-baris" key={`${b.id_matkul}-${i}`}>
                  <div className="knv-mk"><small>{nama}</small><strong>{m?.nama_mk ?? 'Mata kuliah tidak tersedia'}</strong></div>
                  <label className="knv-nilai">SKS diakui
                    <span>
                      <input {...atribut('sks')} type="number" inputMode="numeric" required min="1" max={m?.sks}
                        aria-label={`SKS diakui ${nama}`} value={b.sks_diakui ?? ''} disabled={terkunci}
                        onChange={(e) => sunting(i, { sks_diakui: e.target.value })} />
                      dari {m?.sks ?? '–'}
                    </span>
                  </label>
                  <label className="knv-keterangan">Keterangan
                    <input {...atribut('keterangan')} maxLength={200} placeholder="Gunakan keterangan templat" disabled={terkunci}
                      aria-label={`Keterangan ${nama}`} value={b.keterangan ?? ''} onChange={(e) => sunting(i, { keterangan: e.target.value })} />
                  </label>
                  <button {...atribut('hapus')} className="knv-hapus" disabled={terkunci} aria-label={`Hapus ${nama}`}
                    onClick={() => ubah(baris.filter((_, j) => j !== i))}>Hapus</button>
                  {masalahBaris && <p className="pesan galat" id={`galat-mk-${i}`} role="alert">{masalahBaris.pesan}</p>}
                </div>
              );
            })}
            <a className="knv-lompat" href="#daftar-mk">Pilih mata kuliah</a>
            <div className="knv-simpan">
              <span role="status">{tersimpan ? 'Pemetaan tersimpan' : `${baris.length} mata kuliah dipilih`}</span>
              <button className="btn garis" disabled={terkunci || !baris.length} onClick={() => proses('simpan')}>
                {sibuk && !dialog && !perluCek ? 'Menyimpan…' : 'Simpan Pemetaan'}
              </button>
            </div>
            {galat && !dialog && !perluCek && <p className="pesan galat" role="alert">{galat}</p>}
          </section>

          <section className="knv-keputusan">
            <h2>Keputusan konversi</h2>
            <p>Persetujuan menerbitkan surat konversi. Mahasiswa tidak dapat mengubah hasil pemetaan.</p>
            {perluCek ? (
              <div role="alert">
                <p>Pemetaan tersimpan. Periksa status penerbitan surat sebelum mencoba lagi. {galat}</p>
                <button className="btn garis" disabled={sibuk} onClick={() => proses('cek')}>Periksa status</button>
              </div>
            ) : (
              <div className="knv-aksi">
                <button className="btn isi" disabled={sibuk || !baris.length} onClick={() => bukaDialog('setuju')}>Setujui Konversi</button>
                <button className="btn garis bahaya" disabled={sibuk} onClick={() => bukaDialog('tolak')}>Tolak Konversi</button>
              </div>
            )}
          </section>
        </div>
        <section className="knv-panel knv-katalog" aria-labelledby="daftar-mk">
          <div className="knv-judul">
            <h2 id="daftar-mk" tabIndex={-1}>Mata kuliah semester {k.mahasiswa.semester}</h2>
            {!terkunci && (
              <Link to="/admin/mata-kuliah" {...kelola}
                state={{ ...kelola.state, semester: k.mahasiswa.semester }}>
                Kelola
              </Link>
            )}
          </div>
          {daftar.length ? (
            <input type="search" aria-label="Cari mata kuliah" placeholder="Cari kode atau nama mata kuliah" value={filter}
              onChange={(e) => setFilter(e.target.value)} />
          ) : <p className="knv-catatan">Belum ada mata kuliah untuk semester ini. Gunakan Kelola untuk menambahkannya.</p>}
          {daftar.length > 0 && !pilihan.length && <p className="knv-catatan">Tidak ada mata kuliah yang cocok. Coba kata kunci lain.</p>}
          <ul>
            {pilihan.map((m) => {
              const dipilih = baris.some((b) => Number(b.id_matkul) === Number(m.id));
              return (
                <li key={m.id}>
                  <div className="knv-mk"><small>{m.kode_mk} · {m.sks} SKS</small><strong>{m.nama_mk}</strong></div>
                  <button className="btn garis kecil" disabled={terkunci || dipilih}
                    aria-label={`${dipilih ? 'Dipilih' : 'Tambah'} ${m.kode_mk}`}
                    onClick={() => ubah([...baris, { id_matkul: m.id, sks_diakui: m.sks, keterangan: '' }])}>
                    {dipilih ? 'Dipilih' : 'Tambah'}
                  </button>
                </li>
              );
            })}
          </ul>
          <a className="knv-lompat" href="#hasil-mk">Kembali ke pemetaan ({baris.length})</a>
        </section>
      </div>
      {dialog && (
        <Dialog judul={dialog === 'setuju' ? 'Setujui dan terbitkan surat?' : 'Tolak Konversi'} sibuk={sibuk} onTutup={() => setDialog(null)}>
          <form className="aksi-form" onSubmit={(e) => { e.preventDefault(); proses(dialog); }}>
            <strong>{mahasiswa}</strong>
            {dialog === 'setuju' ? (
              <p>{baris.length} mata kuliah dengan total <strong>{total} SKS</strong> akan disetujui. Surat langsung diterbitkan dan keputusan tidak dapat dibatalkan.</p>
            ) : (
              <label>Alasan penolakan untuk mahasiswa (5–500 karakter)
                <textarea rows={3} required minLength={5} maxLength={500} value={alasan} disabled={sibuk} onChange={(e) => setAlasan(e.target.value)} />
              </label>
            )}
            {galat && <p className="pesan galat" role="alert">{galat}</p>}
            <div className="dialog-aksi">
              <button className="btn garis" type="button" disabled={sibuk} onClick={() => setDialog(null)}>Batal</button>
              {dialog === 'setuju'
                ? <button className="btn isi" disabled={sibuk}>{sibuk ? 'Menerbitkan…' : 'Setujui Konversi'}</button>
                : <button className="btn garis bahaya" disabled={sibuk || alasan.trim().length < 5}>Tolak Konversi</button>}
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
