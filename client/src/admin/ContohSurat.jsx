const CONTOH = {
  nomor_surat: '001/REK/SI-UG/XI/2026', kepada: 'HRD', perusahaan: 'PT Contoh', alamat_perusahaan: 'Depok',
  nama: 'Mahasiswa Contoh', alamat: 'Depok', npm: '11123001', semester: '7', tahun_akademik: 'PTA 2026/2027',
  no_hp: '081200000000', lama: '3 bulan', bulan_mulai: 'Februari 2027', bulan_selesai: 'Mei 2027',
  tanggal_surat: '26-11-2026', angkatan: '2023', kegiatan: 'Magang Mandiri', total_sks: '3 (tiga)',
};

function teks(baris) {
  const isi = baris.replace(/\{\{(\w+)\}\}/g, (_, kunci) => Object.hasOwn(CONTOH, kunci) ? CONTOH[kunci] : '');
  return isi.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((bagian, i) => {
    if (i % 2 === 0) return bagian;
    return bagian.startsWith('**') ? <strong key={i}>{bagian.slice(2, -2)}</strong> : <em key={i}>{bagian.slice(1, -1)}</em>;
  });
}

function Blok({ isi }) {
  const baris = isi.split(/\r?\n/);
  const [kode, posisi, arah] = baris[0].startsWith('@') ? baris.shift().trim().split(/\s+/) : [];
  if (kode === '@halaman') return <hr aria-label="Halaman berikutnya" />;
  if (kode === '@jarak') return <div style={{ height: Math.max(0, Math.min(80, Number(posisi) || 0)) }} />;
  if (kode === '@tabel-matkul') return <p className="contoh-mk">IT01 · Contoh mata kuliah · 3 SKS · Semester 7</p>;
  if (kode === '@dua-kolom' || kode === '@baris') {
    const dua = kode === '@dua-kolom';
    return baris.map((l, i) => {
      const [kiri, ...kanan] = l.split(dua ? '|' : ':');
      return (
        <div key={i} className={dua ? 'contoh-kolom' : 'contoh-baris'}>
          <span>{teks(kiri.trim())}</span>
          <span>{!dua && ': '}{teks(kanan.join(dua ? '|' : ':').trim())}</span>
        </div>
      );
    });
  }
  const kelas = { '@kop': 'contoh-kop', '@judul': 'contoh-judul', '@ttd': 'contoh-ttd', '@blok': 'contoh-blok' };
  return (
    <div className={kelas[kode]} style={arah === 'kanan' ? { textAlign: 'right' } : undefined}>
      {kode === '@ttd' && <em>[Tanda tangan]</em>}
      {baris.map((l, i) => <p key={i}>{teks(l)}</p>)}
    </div>
  );
}

export default function ContohSurat({ isi }) {
  const blok = isi.trim().split(/\r?\n[ \t]*\r?\n/).map((b) => b.trim()).filter(Boolean).slice(1);
  return (
    <>
      <p className="admin-redup">Simulasi dengan data contoh. Tata letak PDF, logo dan tanda tangan dapat berbeda.</p>
      <article className="contoh-surat" aria-label="Simulasi isi surat" tabIndex={0}>
        {blok.length ? blok.map((b, i) => <Blok key={i} isi={b} />) : <p>Tidak ada isi surat setelah blok profil.</p>}
      </article>
      <details className="templat-petunjuk">
        <summary>Lihat teks sumber</summary>
        <pre>{isi}</pre>
      </details>
    </>
  );
}
