import { useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { api, useApi } from '../api';
import Tabel from '../components/Tabel.jsx';
import Muat from '../components/Muat.jsx';
import Dialog from '../components/Dialog.jsx';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import { GagalMuat, useTindakan } from './Tindakan.jsx';
import { KembaliPengaturan } from './Pengaturan.jsx';
import ContohSurat from './ContohSurat.jsx';
import './templat.css';

const JENIS = { rekomendasi: 'Surat Rekomendasi', konversi: 'Surat Konversi' };
const BATAS = 100 * 1024;
const drafBaru = (jenis_surat) => ({ jenis_surat, nama_template: '', isi_template: '' });

function masalahIsi({ isi_template: isi, jenis_surat: jenis }) {
  if (!isi.trim() || isi.includes('\0')) return 'Isi templat harus berupa teks UTF-8.';
  if (new TextEncoder().encode(isi).length > BATAS) return 'Ukuran templat maksimal 100 KB.';
  const [arahan, profil] = isi.trimStart().split(/\r?\n/, 1)[0].split(/\s+/);
  if (arahan !== '@profil' || profil !== jenis) return `Baris pertama harus diawali @profil ${jenis}.${Object.hasOwn(JENIS, profil) ? ` Jenis yang terbaca adalah ${JENIS[profil]}.` : ''}`;
  return '';
}

export default function TemplateSurat() {
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const filter = Object.hasOwn(JENIS, params.get('jenis')) ? params.get('jenis') : 'semua';
  const daftar = useApi('/admin/template-surat');
  const [form, setForm] = useState(() => drafBaru(filter === 'semua' ? 'rekomendasi' : filter));
  const [dialog, setDialog] = useState(null);
  const [pesan, setPesan] = useState('');
  const [area, setArea] = useState('');
  const editor = useRef(null);
  const { aktif, sibuk, galat, jalankan, hapusGalat } = useTindakan();
  const tampil = daftar.data?.filter((t) => filter === 'semua' || t.jenis_surat === filter) ?? [];
  const resmi = daftar.data?.find((t) => t.jenis_surat === dialog?.templat?.jenis_surat && t.is_aktif);
  const terisi = !!(form.nama_template || form.isi_template);
  const masalah = masalahIsi(form);
  const valid = !!form.nama_template.trim() && !masalah;

  function mulai(lokasi) {
    setArea(lokasi);
    setPesan('');
    hapusGalat();
  }

  function isiEditor(draf) {
    setForm(draf);
    setDialog(null);
    requestAnimationFrame(() => editor.current?.focus());
  }

  function ganti(draf, sumber, ubahJenis = false) {
    if (terisi) setDialog({ aksi: 'ganti', draf, sumber, ubahJenis });
    else isiEditor(draf);
  }

  function bacaBerkas(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    mulai('editor');
    jalankan('baca', async () => {
      if (file.size > BATAS) throw new Error('Pilih berkas berukuran maksimal 100 KB.');
      let isi;
      try {
        isi = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      } catch {
        throw new Error('Berkas tidak dapat dibaca. Gunakan teks UTF-8 (.txt).');
      }
      if (!isi.trim() || isi.includes('\0')) throw new Error('Isi berkas harus berupa teks yang tidak kosong.');
      const nama = file.name.replace(/\.[^.]+$/, '').slice(0, 100);
      ganti({ ...form, isi_template: isi, nama_template: form.nama_template || nama }, file.name);
    });
  }

  function buka(t, aksi) {
    mulai('daftar');
    if (aksi === 'hapus') return setDialog({ aksi, templat: t });
    jalankan(aksi, async () => {
      const detail = await api(`/admin/template-surat/${t.id}/isi`);
      if (aksi === 'salin') {
        const nama = `${detail.nama_template.slice(0, 90)} (Salinan)`;
        ganti({ jenis_surat: detail.jenis_surat, nama_template: nama, isi_template: detail.isi_template }, detail.nama_template);
      } else {
        setDialog({ aksi, templat: detail });
      }
    });
  }

  function simpan(e) {
    e.preventDefault();
    if (!valid) return;
    const bidang = e.currentTarget;
    mulai('editor');
    jalankan('simpan', async () => {
      await api('/admin/template-surat', { method: 'POST', body: { ...form, aktifkan: false } });
      bidang.reset();
      setForm(drafBaru(form.jenis_surat));
      setPesan(`“${form.nama_template.trim()}” tersimpan sebagai templat nonaktif. Tinjau dari daftar untuk mengaktifkannya.`);
      await daftar.muat();
    });
  }

  function jalankanKonfirmasi() {
    const { aksi, draf, templat: t } = dialog;
    if (aksi === 'ganti') return isiEditor(draf);
    const hapus = aksi === 'hapus';
    jalankan(aksi, async () => {
      const path = `/admin/template-surat/${t.id}`;
      await api(hapus ? path : `${path}/aktifkan`, { method: hapus ? 'DELETE' : 'PUT' });
      setPesan(hapus ? `“${t.nama_template}” dihapus.` : `“${t.nama_template}” kini aktif untuk ${JENIS[t.jenis_surat]}.`);
      await daftar.muat();
      setDialog(null);
    });
  }

  const umpanBalik = (
    <>
      {pesan && <p className="banner-ok" role="status">{pesan}</p>}
      {galat && !dialog && <p className="pesan galat" role="alert">{galat}</p>}
    </>
  );

  return (
    <div className="halaman admin-lebar kerja-admin">
      <KembaliPengaturan />
      <header className="admin-baris">
        <div>
          <h1>Templat Surat</h1>
          <p className="sub">Kelola teks untuk PDF surat rekomendasi dan surat konversi SKS. Hanya templat aktif yang digunakan untuk penerbitan.</p>
        </div>
        <button className="btn isi" disabled={sibuk} onClick={() => editor.current?.focus()}>{terisi ? 'Lanjutkan menyunting' : 'Buat templat'}</button>
      </header>
      <section className="templat-daftar" aria-label="Daftar templat">
        <div className="tab-garis" role="group" aria-label="Filter daftar templat">
          {Object.entries({ semua: 'Semua', ...JENIS }).map(([jenis, label]) => (
            <button key={jenis} type="button" aria-pressed={filter === jenis} className={filter === jenis ? 'aktif' : ''}
              onClick={() => setParams(jenis === 'semua' ? {} : { jenis }, { state })}>{label}</button>
          ))}
        </div>
        {area === 'daftar' && umpanBalik}
        {(aktif === 'salin' || aktif === 'tinjau') && <p role="status">Membaca templat…</p>}
        {daftar.error ? <GagalMuat judul="Daftar templat gagal dimuat." {...daftar} /> : !daftar.data ? <Muat /> : !tampil.length ? (
          <p className="admin-kosong">Belum ada templat untuk jenis surat ini.</p>
        ) : (
          <Tabel>
            <table>
              <thead><tr><th>Nama dan jenis surat</th><th>Status</th><th>Dipakai</th><th><span className="sr">Aksi</span></th></tr></thead>
              <tbody>
                {tampil.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.nama_template}</strong>
                      <small>{JENIS[t.jenis_surat]}{t.bawaan && ' · Bawaan sistem'}</small>
                    </td>
                    <td><span className={`badge ${t.is_aktif ? 'hijau' : 'abu'}`}>{t.is_aktif ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td>{t.dipakai} surat</td>
                    <td>
                      <div className="admin-aksi" role="group" aria-label={`Tindakan untuk ${t.nama_template}`}>
                        <button className="btn garis kecil" disabled={sibuk} onClick={() => buka(t, 'tinjau')}>{t.is_aktif ? 'Pratinjau' : 'Tinjau dan aktifkan'}</button>
                        <button className="btn garis kecil" disabled={sibuk} onClick={() => buka(t, 'salin')}>Salin ke Editor</button>
                        <UnduhBerkas className="btn garis kecil" path={`/admin/template-surat/${t.id}/isi?unduh=1`} nama={`${t.jenis_surat}-${t.id}.txt`}>Unduh (.txt)</UnduhBerkas>
                        {!t.bawaan && !t.is_aktif && t.dipakai === 0 && <button className="btn garis bahaya kecil" disabled={sibuk} onClick={() => buka(t, 'hapus')}>Hapus</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tabel>
        )}
      </section>

      <form className="kartu templat-editor" onSubmit={simpan}>
        <div className="admin-baris">
          <h2 ref={editor} tabIndex={-1}>Editor templat</h2>
          {terisi && <span role="status" className="admin-redup">Belum disimpan</span>}
        </div>
        <div className="grid-form">
          <label>Jenis surat
            <select disabled={sibuk} value={form.jenis_surat} onChange={(e) => {
              mulai('editor');
              ganti({ ...form, jenis_surat: e.target.value }, JENIS[e.target.value], true);
            }}>
              {Object.entries(JENIS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <label>Nama templat (wajib)
            <input required disabled={sibuk} maxLength={100} placeholder="Contoh Surat Rekomendasi 2026 Rev 1" value={form.nama_template}
              onChange={(e) => { mulai('editor'); setForm({ ...form, nama_template: e.target.value }); }} />
          </label>
          <label className="penuh">Muat dari berkas .txt (opsional, maksimal 100 KB)
            <input type="file" disabled={sibuk} accept=".txt,text/plain" onChange={bacaBerkas} />
          </label>
          <label className="penuh">Isi templat (wajib)
            <textarea required rows={10} disabled={sibuk} aria-describedby="profil-templat" aria-invalid={!!form.isi_template && !!masalah}
              placeholder={`@profil ${form.jenis_surat}\n\n@kop\nUNIVERSITAS GUNADARMA\nSK. No. 92/DIKTI/Kep/1996`}
              value={form.isi_template} onChange={(e) => { mulai('editor'); setForm({ ...form, isi_template: e.target.value }); }} />
          </label>
        </div>
        <p id="profil-templat" role="status" className={form.isi_template && masalah ? 'pesan galat' : 'admin-redup'}>
          {form.isi_template && masalah ? masalah : <>Awali dengan <code>@profil {form.jenis_surat}</code> lalu sisakan satu baris kosong sebelum blok berikutnya.</>}
        </p>
        <details className="templat-petunjuk">
          <summary>Panduan format templat</summary>
          <p>Pilih <strong>Salin ke Editor</strong> pada templat bawaan untuk melihat contoh lengkap. Sesuaikan <code>@profil rekomendasi</code> atau <code>@profil konversi</code> dengan jenis surat. Gunakan arahan seperti <code>@kop</code>, <code>@judul</code>, <code>@baris</code> dan variabel seperti <code>{'{{nomor_surat}}'}</code>, <code>{'{{nama}}'}</code>, <code>{'{{npm}}'}</code>.</p>
        </details>
        {aktif === 'baca' && <p role="status">Membaca berkas…</p>}
        {area === 'editor' && umpanBalik}
        <div className="admin-baris">
          <p className="admin-redup">Penyimpanan membuat versi baru. Templat resmi tetap aktif.</p>
          <div className="admin-aksi">
            <button type="button" className="btn garis" disabled={sibuk || !!masalah} onClick={() => { mulai('editor'); setDialog({ aksi: 'contoh', templat: form }); }}>Pratinjau draf</button>
            <button className="btn isi" type="submit" disabled={sibuk || !valid}>{aktif === 'simpan' ? 'Menyimpan…' : 'Simpan templat'}</button>
          </div>
        </div>
      </form>

      {dialog && (
        <DialogTemplat {...dialog} resmi={resmi} sibuk={sibuk} galat={galat} lanjut={jalankanKonfirmasi}
          tutup={() => { hapusGalat(); setDialog(null); }} />
      )}
    </div>
  );
}

function DialogTemplat({ aksi, sumber, ubahJenis, templat: t, resmi, sibuk, galat, lanjut, tutup }) {
  const ganti = aksi === 'ganti';
  const hapus = aksi === 'hapus';
  const aktivasi = aksi === 'tinjau' && !t.is_aktif;
  const judul = ganti ? (ubahJenis ? 'Ganti jenis surat?' : 'Ganti isi editor?') : hapus ? 'Hapus templat?' : 'Pratinjau templat';
  const tombol = ganti ? (ubahJenis ? 'Ganti jenis' : 'Ganti isi') : hapus ? 'Hapus templat' : 'Aktifkan templat';
  const masalah = aktivasi && masalahIsi(t);

  return (
    <Dialog judul={judul} lebar={ganti || hapus ? 480 : 760} onTutup={tutup} sibuk={sibuk}>
      {ganti ? (
        <p className="isi">{ubahJenis
          ? <>Jenis surat akan berubah menjadi <strong>{sumber}</strong>. Teks tetap ada. Sesuaikan profil sebelum menyimpan.</>
          : <>Isi dari <strong>{sumber}</strong> akan menimpa suntingan yang belum disimpan. Pilih Batal untuk menyimpan draf terlebih dahulu.</>}</p>
      ) : hapus ? (
        <p className="isi">Templat <strong>{t.nama_template}</strong> untuk {JENIS[t.jenis_surat]} akan dihapus permanen.</p>
      ) : (
        <div className="templat-tinjau">
          <p><strong>{t.nama_template || 'Draf'}</strong> · {JENIS[t.jenis_surat]}</p>
          <ContohSurat isi={t.isi_template} />
          {aktivasi && <p>Jika diaktifkan, surat baru akan memakai <strong>{t.nama_template}</strong>{resmi && <> menggantikan <strong>{resmi.nama_template}</strong></>}.</p>}
          {masalah && <p className="pesan galat" role="alert">{masalah}</p>}
        </div>
      )}
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
      <div className="dialog-aksi">
        <button className="btn garis" disabled={sibuk} onClick={tutup}>{ganti || hapus || aktivasi ? 'Batal' : 'Tutup'}</button>
        {(ganti || hapus || aktivasi) && (
          <button className={hapus ? 'btn garis bahaya' : 'btn isi'} disabled={sibuk || !!masalah} onClick={lanjut}>
            {sibuk ? 'Memproses…' : tombol}
          </button>
        )}
      </div>
    </Dialog>
  );
}
