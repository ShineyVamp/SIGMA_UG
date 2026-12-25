import { useRef, useState } from 'react';
import { ukuranBerkas } from '../format';
import TautanBerkas from './Berkas.jsx';

const MAKS = 2 * 1024 * 1024;

export default function Upload({ label, berkas, tautan, onPilih, onHapus, terkunci = false, nonaktif = false }) {
  const [proses, setProses] = useState('');
  const [galat, setGalat] = useState(null);
  const [seret, setSeret] = useState(false);
  const input = useRef(null);
  const berjalan = useRef(false);
  const diblokir = terkunci || nonaktif || Boolean(proses);

  async function jalankan(pesan, aksi) {
    if (diblokir || berjalan.current) return;
    berjalan.current = true;
    setProses(pesan);
    setGalat(null);
    try {
      await aksi();
    } catch (e) {
      setGalat(e.message);
    } finally {
      berjalan.current = false;
      setProses('');
    }
  }

  function pilih(file) {
    if (!file || diblokir || berjalan.current) return;
    if (file.type !== 'application/pdf') return setGalat('Pilih berkas dalam format PDF.');
    if (file.size > MAKS) return setGalat('Ukuran PDF melebihi 2 MB. Pilih berkas yang lebih kecil.');
    jalankan('Mengunggah…', () => onPilih(file));
  }

  function bukaPemilih() {
    if (!diblokir && !berjalan.current) input.current.click();
  }

  return (
    <div className="unggah" role="group" aria-label={label}>
      <input ref={input} type="file" accept="application/pdf" hidden disabled={diblokir}
        onChange={(event) => {
          const file = event.target.files[0];
          event.target.value = '';
          pilih(file);
        }} />
      <div
        className={`${berkas ? 'berkas' : 'dropzone'}${seret && !diblokir ? ' seret' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = diblokir ? 'none' : 'copy';
          setSeret(!diblokir);
        }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSeret(false); }}
        onDrop={(event) => {
          event.preventDefault();
          setSeret(false);
          pilih(event.dataTransfer.files[0]);
        }}
      >
        {berkas ? (
          <>
            <div className="berkas-isi">
              <p className="berkas-nama">{berkas.nama}</p>
              {berkas.ukuran != null && <span>{ukuranBerkas(berkas.ukuran)}</span>}
            </div>
            <div className="berkas-aksi">
              <span className="badge hijau" role="status">{proses || (seret && !diblokir ? 'Lepas untuk mengganti' : 'Terunggah')}</span>
              {tautan && <TautanBerkas className="aksi-kecil" label={`Lihat unggahan ${label}`} path={tautan}>Lihat</TautanBerkas>}
              {!terkunci && <button type="button" className="aksi-kecil" disabled={diblokir} aria-label={`Ganti ${label}`} onClick={bukaPemilih}>Ganti</button>}
              {!terkunci && onHapus && (
                <button type="button" className="aksi-kecil hapus" disabled={diblokir}
                  onClick={() => { setGalat(null); onHapus(); }}>Hapus</button>
              )}
            </div>
          </>
        ) : (
          <>
            <p role="status">{proses || (terkunci ? 'Unggahan terkunci' : 'Seret PDF ke sini (maks. 2 MB)')}</p>
            <button type="button" className="btn garis kecil" disabled={diblokir} aria-label={`Pilih File ${label}`} onClick={bukaPemilih}>Pilih File</button>
          </>
        )}
      </div>
      {galat && <p className="pesan galat" role="alert">{galat}</p>}
    </div>
  );
}
