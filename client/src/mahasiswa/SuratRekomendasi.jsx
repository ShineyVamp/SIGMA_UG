import { useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Berhasil from '../components/Berhasil.jsx';
import Dialog from '../components/Dialog.jsx';
import Muat from '../components/Muat.jsx';
import { beritahu } from '../components/Pemberitahuan.jsx';
import Steps from '../components/Steps.jsx';
import Tabs from '../components/Tabs.jsx';
import Upload from '../components/Upload.jsx';
import { durasi, rentang, syaratPeriode } from '../format';
import { jadwalMagang, SURAT, RIWAYAT } from './surat';
import './mahasiswa.css';
import './surat.css';

const dasar = '/mahasiswa/rekomendasi';

function DataMahasiswa({ me, periode }) {
  const data = [
    ['Nama', me.nama], ['NPM', me.npm], ['Fakultas', 'Ilmu Komputer dan Teknologi Informasi'],
    ['Program studi', 'Sistem Informasi'], ['Tahun akademik', periode?.tahun_akademik ?? 'Belum tersedia'],
    ['Semester', me.semester], ['Telepon / WhatsApp', me.no_telepon], ['Alamat', me.alamat || 'Belum diisi'],
  ];
  return (
    <section>
      <h2>Data mahasiswa</h2>
      <p>Data terisi otomatis. Jika ada yang keliru, <Link to="/profil">perbarui profil</Link>.</p>
      <dl className="surat-data">
        {data.map(([label, isi]) => <div key={label}><dt>{label}</dt><dd>{isi}</dd></div>)}
      </dl>
    </section>
  );
}

function Kelayakan({ sumber }) {
  const { data, memuat, error, muat } = sumber;
  return (
    <section>
      <h2 id="kelayakan-surat" tabIndex={-1}>Kelayakan berdasarkan profil</h2>
      {memuat ? <p role="status">Memeriksa kelayakan…</p> : error || !data?.length ? (
        <div className="surat-kendala" role="alert">
          Syarat belum bisa diperiksa.
          <button className="btn garis" type="button" onClick={muat}>Coba lagi</button>
        </div>
      ) : (
        <ul className="surat-syarat">
          {data.map(({ label, ok }) => (
            <li key={label}><span>{label}</span>
              <strong className={ok ? 'memenuhi' : 'kurang'}>
                <span aria-hidden="true">{ok ? '✓' : '!'} </span>{ok ? 'Memenuhi' : 'Belum memenuhi'}
              </strong>
            </li>
          ))}
        </ul>
      )}
      <p>Hasil ini sebagai panduan. Admin Prodi yang menentukan kelayakan akhir.</p>
      <a className="surat-pintasan" href="#isian-surat">Kembali ke pengajuan</a>
    </section>
  );
}

function Formulir({ form, ubah, me, periode, kategori, sumber, syaratSiap, hambatan }) {
  const ipk = syaratSiap && Number(periode.min_ipk).toFixed(2).replace('.', ',');
  return (
    <>
      <section>
        <h2 id="syarat-awal" tabIndex={-1}>Konfirmasi kelayakan awal</h2>
        {syaratSiap && <p>{syaratPeriode(periode)}</p>}
        <div className="grid-form">
          <label className="penuh">Apakah Anda sedang atau pernah cuti akademik? *
            <select name="cuti" required value={form.cuti} onChange={ubah}>
              <option value="">Pilih jawaban</option>
              <option value="tidak">Tidak, saya aktif dan tidak pernah cuti</option>
              <option value="ya">Ya, saya sedang atau pernah cuti</option>
            </select>
          </label>
          <label>IPK terakhir *
            <input name="ipk" type="number" inputMode="decimal" step="0.01" min="0" max="4" required placeholder="Misalnya 3,50" value={form.ipk} onChange={ubah} />
          </label>
          <label>IPK memenuhi batas{ipk && ` ${ipk}`}? *
            <select name="layak" required disabled={!ipk} value={form.layak} onChange={ubah}>
              <option value="">{ipk ? 'Pilih jawaban' : 'Menunggu syarat periode'}</option>
              <option value="ya">Ya, memenuhi</option>
              <option value="tidak">Tidak memenuhi</option>
            </select>
          </label>
        </div>
        {hambatan.length > 0 && <div className="surat-blokir" role="status">{hambatan.map((teks) => <p key={teks}>{teks}</p>)}</div>}
        <p>IPK pada profil akan diperbarui saat draf disimpan.{me.ipk != null && me.status_verifikasi === 'terverifikasi' && ' Perubahan IPK perlu diverifikasi ulang.'}</p>
      </section>
      <section>
        <h2>Perusahaan tujuan</h2>
        <div className="grid-form">
          <label>Nama perusahaan *
            <input name="nama_perusahaan" required pattern=".*\S.*" maxLength={150} value={form.nama_perusahaan} onChange={ubah} />
          </label>
          <label>Kepada / jabatan *
            <input name="kepada" required pattern=".*\S.*" maxLength={100} value={form.kepada} onChange={ubah} />
          </label>
          <label className="penuh">Jenis perusahaan *
            <select name="id_kategori" required disabled={!kategori.length} value={form.id_kategori} onChange={ubah}>
              <option value="">{kategori.length ? 'Pilih jenis perusahaan' : 'Pilihan belum tersedia'}</option>
              {kategori.map((k) => <option key={k.id} value={k.id}>{k.nama_kategori}</option>)}
            </select>
          </label>
          {sumber.memuat ? <p className="penuh" role="status">Memuat jenis perusahaan…</p> : !kategori.length ? (
            <div className="penuh surat-kendala" role="alert">
              {sumber.error ? 'Jenis perusahaan gagal dimuat.' : 'Belum ada jenis perusahaan yang tersedia.'}
              <button type="button" className="btn garis" onClick={sumber.muat}>Coba lagi</button>
            </div>
          ) : form.id_kategori && !kategori.some((k) => String(k.id) === String(form.id_kategori)) && (
            <p role="alert" className="penuh">Jenis sebelumnya tidak tersedia. Pilih jenis perusahaan lain.</p>
          )}
          <label className="penuh">Alamat perusahaan *
            <textarea name="alamat_perusahaan" rows={2} required maxLength={500} value={form.alamat_perusahaan} onChange={ubah} />
          </label>
        </div>
      </section>
      <section>
        <h2>Rencana magang</h2>
        <div className="grid-form">
          <label>Tanggal mulai *
            <input type="date" name="tgl_mulai" required value={form.tgl_mulai} onChange={ubah} />
          </label>
          <label>Tanggal selesai *
            <input type="date" name="tgl_selesai" required min={form.tgl_mulai} value={form.tgl_selesai} onChange={ubah} />
          </label>
        </div>
        <p>Estimasi durasi <output>{durasi(form.tgl_mulai, form.tgl_selesai)}</output></p>
      </section>
    </>
  );
}

function Lampiran({ draft, sibuk, unggah, hapus }) {
  const syarat = draft.dokumen_syarat ?? [];
  const wajib = syarat.filter((x) => x.wajib);
  return (
    <section>
      <h2>Dokumen pendukung</h2>
      <p>{wajib.length ? 'Lengkapi semua dokumen bertanda wajib sebelum mengirim permohonan.' : 'Tidak ada dokumen wajib. Anda dapat langsung mengirim permohonan.'}</p>
      {syarat.map((x) => (
        <div className="surat-lampiran" key={x.jenis}>
          <h3 id={`lampiran-${x.jenis}`} tabIndex={-1}>{x.label} {x.wajib && <span>Wajib</span>}</h3>
          <Upload label={x.label} berkas={x.berkas} nonaktif={sibuk}
            tautan={`${dasar}/${draft.id}/dokumen/${x.jenis}`}
            onPilih={(file) => unggah(x.jenis, file)} onHapus={() => hapus(x)} />
        </div>
      ))}
      <p>Admin Prodi akan memeriksa IPK dan nilai Anda berdasarkan dokumen dan data akademik resmi.</p>
    </section>
  );
}

export function AjukanRekomendasi() {
  const [params] = useSearchParams();
  const id = params.get('draft');
  const valid = /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
  const { data, memuat, error, muat } = useApi(valid ? `${dasar}/${id}` : null);

  if (memuat) return <Muat />;
  if (id !== null && (!valid || error || data?.status !== 'draft' || String(data.id) !== id)) {
    return (
      <div className="halaman">
        <h1 className="judul">Draf surat belum bisa dibuka</h1>
        <p role="alert">{error?.message ?? 'Draf tidak tersedia atau sudah dikirim. Pilih pengajuan dari riwayat.'}</p>
        <div className="baris-aksi">
          {error && <button className="btn garis" onClick={muat}>Coba lagi</button>}
          <Link className="btn isi" to={RIWAYAT}>Pilih dari riwayat</Link>
        </div>
      </div>
    );
  }
  return <FormRekomendasi key={id ?? 'baru'} awal={data} />;
}

function FormRekomendasi({ awal }) {
  const { me, muatMe, periode, infoPeriode } = useOutletContext();
  const navigate = useNavigate();
  const daftar = useApi(dasar);
  const kelayakan = useApi('/mahasiswa/kelayakan');
  const [draft, setDraft] = useState(awal);
  const [form, setForm] = useState(() => ({
    cuti: '', layak: '', ipk: String(awal?.ipk ?? me.ipk ?? ''),
    nama_perusahaan: awal?.nama_perusahaan ?? '', kepada: awal?.kepada ?? '',
    id_kategori: awal?.id_kategori ?? '', alamat_perusahaan: awal?.alamat_perusahaan ?? '',
    tgl_mulai: awal?.tgl_mulai ?? '', tgl_selesai: awal?.tgl_selesai ?? '',
  }));
  const [tahap, setTahap] = useState(0);
  const [proses, setProses] = useState('');
  const [galat, setGalat] = useState('');
  const [konfirmasi, setKonfirmasi] = useState(null);
  const berjalan = useRef(false);
  const judul = useRef(null);
  const sibuk = Boolean(proses);
  const jadwal = jadwalMagang(infoPeriode);
  const batas = daftar.data?.batas_periode;
  const kategori = daftar.error || daftar.memuat ? [] : daftar.data?.kategori ?? [];
  const kurang = draft?.dokumen_syarat?.filter((x) => x.wajib && !x.berkas) ?? [];
  const belumMemenuhi = kelayakan.data?.filter((x) => !x.ok).length;
  const alasan = [];
  if (!jadwal.buka) alasan.push(jadwal.pesan);
  if (!kategori.length) alasan.push(daftar.memuat ? 'Menunggu jenis perusahaan.' : 'Muat ulang jenis perusahaan untuk melanjutkan.');
  if (batas?.ditolak) alasan.push(batas.pesan);
  const hambatan = [];
  if (me.status_cuti || form.cuti === 'ya') hambatan.push('Pengajuan tidak tersedia bagi mahasiswa yang sedang atau pernah cuti akademik.');
  if (jadwal.surat && (form.layak === 'tidak' || (form.ipk !== '' && Number(form.ipk) < Number(periode.min_ipk)))) {
    hambatan.push(`IPK minimal untuk pengajuan ini adalah ${Number(periode.min_ipk).toFixed(2).replace('.', ',')}.`);
  }
  if (hambatan.length) alasan.push('Periksa kembali jawaban tentang cuti dan IPK.');
  if (tahap === 1 && kurang.length) alasan.push(`Belum diunggah — ${kurang.map((x) => x.label).join(', ')}.`);

  function ubah(e) {
    const { name, value } = e.target;
    e.target.setCustomValidity(value && !value.trim() ? 'Kolom ini tidak boleh hanya berisi spasi.' : '');
    setForm({ ...form, [name]: value });
    setGalat('');
  }

  function pindah(tujuan) {
    setGalat('');
    setTahap(tujuan);
    requestAnimationFrame(() => {
      judul.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  async function jalankan(aksi, tugas) {
    if (berjalan.current) return;
    berjalan.current = true;
    setProses(aksi);
    setGalat('');
    try {
      await tugas();
    } catch (e) {
      const pesan = e instanceof TypeError ? 'Koneksi terputus. Periksa jaringan dan coba lagi.' : e.message;
      if (aksi === 'unggah') throw new Error(pesan);
      setGalat(pesan);
    } finally {
      berjalan.current = false;
      setProses('');
    }
  }

  function simpan(e) {
    e.preventDefault();
    if (alasan.length) return;
    const drafSaja = e.nativeEvent.submitter?.value === 'simpan';
    jalankan(drafSaja ? 'simpan' : 'lanjut', async () => {
      const { cuti, layak, ...data } = form;
      const body = { ...data, konfirmasi_tidak_cuti: cuti === 'tidak', konfirmasi_ipk_layak: layak === 'ya' };
      const hasil = await api(draft ? `${dasar}/${draft.id}` : dasar, { method: draft ? 'PUT' : 'POST', body });
      setDraft(hasil);
      muatMe();
      if (drafSaja) {
        beritahu({ judul: 'Draf tersimpan', teks: `Lanjutkan permohonan untuk ${hasil.nama_perusahaan} dari riwayat.` });
        navigate(RIWAYAT);
      } else {
        kelayakan.muat();
        pindah(1);
      }
    });
  }

  function unggah(jenis, berkas) {
    return jalankan('unggah', async () => {
      setDraft(await api(`${dasar}/${draft.id}/dokumen/${jenis}`, { method: 'POST', berkas }));
    });
  }

  function hapus() {
    jalankan('hapus', async () => {
      setDraft(await api(`${dasar}/${draft.id}/dokumen/${konfirmasi.jenis}`, { method: 'DELETE' }));
      setKonfirmasi(null);
      requestAnimationFrame(() => document.getElementById(`lampiran-${konfirmasi.jenis}`)?.focus());
      beritahu({ judul: 'Lampiran dihapus', teks: konfirmasi.berkas.nama });
    });
  }

  function kirim() {
    if (alasan.length || tahap !== 1 || konfirmasi) return;
    jalankan('kirim', async () => {
      setDraft(await api(`${dasar}/${draft.id}/kirim`, { method: 'POST' }));
      muatMe();
      pindah(2);
    });
  }

  if (tahap === 2) return (
    <Berhasil judul="Permohonan surat terkirim" tujuan={`${RIWAYAT}/${draft.id}`}>
      {draft.nomor} · {draft.nama_perusahaan}. Admin Prodi akan memeriksa permohonan Anda.
    </Berhasil>
  );

  const petunjuk = (
    <>
      {alasan.length > 0 && <div className="surat-blokir" role="status">{alasan.map((teks) => <p key={teks}>{teks}</p>)}</div>}
      {hambatan.length > 0 && tahap === 0 && <p><a href="#syarat-awal">Kembali ke konfirmasi kelayakan</a></p>}
      {galat && !konfirmasi && <p className="pesan galat" role="alert">{galat}</p>}
    </>
  );

  return (
    <div className="halaman surat">
      <header>
        <h1 className="judul" ref={judul} tabIndex={-1}>{draft?.alasan_penolakan ? 'Perbaiki permohonan surat' : 'Ajukan surat rekomendasi magang'}</h1>
        <div className="surat-periode" role="status">
          <span>{jadwal.buka ? `Periode pengajuan · ${rentang(jadwal.surat.buka, jadwal.surat.tutup)}` : jadwal.pesan}</span>
          {jadwal.gagal && <button className="btn garis" type="button" onClick={infoPeriode.muat}>Coba lagi</button>}
        </div>
      </header>
      <Tabs items={[[SURAT, 'Ajukan surat', true], [RIWAYAT, 'Riwayat pengajuan']]} />
      {draft?.alasan_penolakan && (
        <div className="banner-peringatan" role="status"><strong>Catatan perbaikan dari Admin Prodi</strong>{draft.alasan_penolakan}</div>
      )}
      <Steps langkah={['Data pengajuan', 'Dokumen dan kirim']} aktif={tahap} />
      <div className="surat-ruang" id="isian-surat" tabIndex={-1}>
        {tahap === 0 ? (
          <form onSubmit={simpan} className="surat-form">
            <p className="surat-petunjuk">
              Untuk menyimpan draf atau melanjutkan, lengkapi semua kolom bertanda * termasuk kedua tanggal magang.
              <a className="surat-pintasan" href="#kelayakan-surat">
                {belumMemenuhi ? `Periksa ${belumMemenuhi} syarat yang belum terpenuhi` : 'Lihat kelayakan profil'}
              </a>
            </p>
            <fieldset disabled={sibuk}>
              <Formulir form={form} ubah={ubah} me={me} periode={periode} kategori={kategori} sumber={daftar} syaratSiap={Boolean(jadwal.surat)} hambatan={hambatan} />
            </fieldset>
            {petunjuk}
            <div className="surat-aksi">
              <button className="btn garis" type="submit" value="simpan" disabled={sibuk || !!alasan.length}>{proses === 'simpan' ? 'Menyimpan…' : 'Simpan draf'}</button>
              <button className="btn isi" type="submit" value="lanjut" disabled={sibuk || !!alasan.length}>{proses === 'lanjut' ? 'Menyimpan…' : 'Lanjut ke dokumen'}</button>
            </div>
          </form>
        ) : (
          <div className="surat-form">
            <div className="surat-petunjuk">
              <strong>{draft.nama_perusahaan}</strong>
              <p>{draft.nomor} · Draf tersimpan</p>
              <p>{draft.kepada} · {rentang(draft.tgl_mulai, draft.tgl_selesai)}</p>
            </div>
            <Lampiran draft={draft} sibuk={sibuk} unggah={unggah} hapus={(x) => { setGalat(''); setKonfirmasi(x); }} />
            {petunjuk}
            <div className="surat-aksi">
              <button className="btn garis" type="button" disabled={sibuk} onClick={() => pindah(0)}>Kembali</button>
              <button className="btn isi" type="button" disabled={sibuk || !!alasan.length} onClick={kirim}>{proses === 'kirim' ? 'Mengirim…' : 'Kirim permohonan surat'}</button>
            </div>
          </div>
        )}
        <aside className="surat-panduan">
          <Kelayakan sumber={kelayakan} />
          <DataMahasiswa me={me} periode={periode} />
          {draft && <Link className="btn garis" to={`${RIWAYAT}/${draft.id}`}>Lihat detail draf</Link>}
        </aside>
      </div>
      {konfirmasi && (
        <Dialog judul="Hapus lampiran?" onTutup={() => { setKonfirmasi(null); setGalat(''); }} sibuk={sibuk}>
          <p className="isi">{konfirmasi.label} · {konfirmasi.berkas.nama}</p>
          <p className="isi">Berkas ini akan dihapus dari draf. Jika masih diperlukan, Anda harus mengunggahnya lagi.</p>
          {galat && <p className="pesan galat" role="alert">Lampiran belum dihapus. {galat}</p>}
          <div className="dialog-aksi">
            <button type="button" className="btn garis" disabled={sibuk} onClick={() => { setKonfirmasi(null); setGalat(''); }}>Batal</button>
            <button type="button" className="btn garis bahaya" disabled={sibuk} onClick={hapus}>{sibuk ? 'Menghapus…' : 'Hapus lampiran'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
