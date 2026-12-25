import Tabel from '../components/Tabel.jsx';
import { useOutletContext } from 'react-router-dom';
import { useApi } from '../api';
import Badge from '../components/Badge.jsx';
import TautanBerkas from '../components/Berkas.jsx';
import Muat from '../components/Muat.jsx';
import UnduhBerkas from '../components/UnduhBerkas.jsx';
import { GagalDokumen } from '../components/Dokumen.jsx';
import { EMAIL_PRODI } from '../konfigurasi';
import { durasi, rentang, tanggalAngka } from '../format';
import './mahasiswa.css';

function AksiArsip({ item, jenis, path, nama }) {
  const label = `${jenis} · ${item.nama_perusahaan} · ${labelPeriode(item)}`;
  return (
    <div className="dok-aksi">
      <TautanBerkas className="btn garis" path={path} label={`Lihat ${label}`}>Lihat</TautanBerkas>
      <UnduhBerkas className="btn garis" path={path} nama={nama} label={label}>Unduh PDF</UnduhBerkas>
    </div>
  );
}

function labelPeriode(item) {
  const parts = [];
  if (item.semester) parts.push(`Semester ${item.semester}`);
  if (item.tahun_akademik) parts.push(item.tahun_akademik);
  return parts.length ? parts.join(' · ') : '–';
}

export default function RiwayatMagang() {
  const { me } = useOutletContext();
  const { data, error, muat } = useApi('/mahasiswa/riwayat-magang');
  const terkunci = Boolean(data?.akun_terkunci ?? me?.akun_terkunci);

  return (
    <div className="halaman dok">
      <header className="halaman-kepala">
        <div>
          <h1 className="judul">Riwayat Magang Mahasiswa</h1>
          <p className="sub">Lihat pelaksanaan magang, surat, nilai dan konversi SKS untuk setiap periode.</p>
        </div>
      </header>

      {terkunci && (
        <p className="banner-peringatan" role="status">
          <strong>Akun terkunci setelah periode magang kedua selesai</strong>
          Anda tetap dapat melihat dan mengunduh arsip. Jika ada data yang keliru, hubungi
          {' '}<a className="dok-tautan" href={`mailto:${EMAIL_PRODI}`}>Prodi Sistem Informasi di {EMAIL_PRODI}</a> dan sebutkan periode serta data yang perlu diperiksa.
        </p>
      )}

      {error ? (
        <GagalDokumen muat={muat}>Arsip belum bisa dimuat. {error.message}</GagalDokumen>
      ) : !data ? (
        <Muat />
      ) : data.daftar.length === 0 && data.riwayat_manual.length === 0 ? (
        <section className="dok-blok">
          <p className="kosong">Belum ada riwayat pengajuan atau pelaksanaan magang.</p>
        </section>
      ) : (
        <>
          {data.daftar.map((item) => (
            <section key={item.id} className="dok-arsip">
              <div className="dok-baris">
                <div>
                  <h2>{item.nama_perusahaan}</h2>
                  <p className="sub">
                    {labelPeriode(item)}
                    {item.nama_periode ? ` (${item.nama_periode})` : ''}
                  </p>
                </div>
                <Badge nilai={item.penerimaan?.status ?? item.status_rekomendasi} />
              </div>

              <dl className="dok-meta">
                <div><dt>Posisi</dt><dd>{item.posisi ?? '–'}</dd></div>
                <div><dt>Pelaksanaan</dt><dd>{item.tgl_mulai && item.tgl_selesai
                  ? `${rentang(item.tgl_mulai, item.tgl_selesai)} (${durasi(item.tgl_mulai, item.tgl_selesai)})` : '–'}</dd></div>
                <div><dt>Dosen pendamping</dt><dd>{item.konversi?.dosen_pendamping ?? '–'}</dd></div>
                <div><dt>Total konversi</dt><dd>{item.konversi ? `${item.konversi.total_sks} SKS` : '–'}</dd></div>
              </dl>

              <h3 className="dok-judul">Arsip Bukti Surat</h3>
              <ul className="dok-daftar">
                <li className="dok-baris">
                  <span>
                    Surat Rekomendasi
                    {item.surat_rekomendasi
                      ? ` · ${item.surat_rekomendasi.nomor_surat} (${tanggalAngka(item.surat_rekomendasi.diterbitkan_pada)})`
                      : ` · ${item.nomor_rekomendasi} (belum terbit)`}
                  </span>
                  {item.surat_rekomendasi ? (
                    <AksiArsip item={item} jenis="surat rekomendasi" path={`/mahasiswa/rekomendasi/${item.id}/surat`}
                      nama={`Surat Rekomendasi ${item.surat_rekomendasi.nomor_surat.replaceAll('/', '-')}.pdf`} />
                  ) : (
                    <Badge nilai={item.status_rekomendasi} />
                  )}
                </li>
                <li className="dok-baris">
                  <span>
                    Surat Konversi SKS
                    {item.konversi?.surat_konversi
                      ? ` · ${item.konversi.surat_konversi.nomor_surat} (${tanggalAngka(item.konversi.surat_konversi.diterbitkan_pada)})`
                      : item.penerimaan?.pilih_konversi === false
                        ? ' · Tidak mengambil konversi (Magang Mandiri)'
                        : item.konversi
                          ? ` · ${item.konversi.nomor} (belum terbit)`
                          : ' · Belum diajukan'}
                  </span>
                  {item.konversi?.surat_konversi ? (
                    <AksiArsip item={item} jenis="surat konversi SKS" path={`/mahasiswa/konversi/${item.konversi.id}/surat`}
                      nama={`Surat Konversi ${item.konversi.surat_konversi.nomor_surat.replaceAll('/', '-')}.pdf`} />
                  ) : (
                    item.konversi && <Badge nilai={item.konversi.status} />
                  )}
                </li>
                {item.penerimaan?.surat_penerimaan && (
                  <li className="dok-baris">
                    <span>Surat Penerimaan Perusahaan</span>
                    <AksiArsip item={item} jenis="surat penerimaan perusahaan" path={`/mahasiswa/penerimaan/${item.penerimaan.id}/surat-penerimaan`}
                      nama={`Surat Penerimaan ${item.nama_perusahaan}.pdf`} />
                  </li>
                )}
              </ul>

              <h3 className="dok-judul">Nilai Magang</h3>
              {item.nilai_magang ? (
                <ul className="dok-daftar">
                  <li className="dok-baris">
                    <span>
                      Nilai Akhir Mitra ({item.nilai_magang.nama_berkas})
                      {item.nilai_magang.diperiksa_pada ? ` · diperiksa ${tanggalAngka(item.nilai_magang.diperiksa_pada)}` : ''}
                    </span>
                    <Badge nilai={item.nilai_magang.status} />
                    <AksiArsip item={item} jenis="nilai akhir mitra" path={`/mahasiswa/riwayat-magang/${item.nilai_magang.id_penerimaan}/nilai`}
                      nama={item.nilai_magang.nama_berkas} />
                  </li>
                </ul>
              ) : (
                <p className="sub">Belum ada berkas nilai magang yang diunggah.</p>
              )}

              {item.konversi?.matkul?.length > 0 && (
                <>
                  <h3 className="dok-judul">Mata Kuliah Konversi</h3>
                  <Tabel>
                    <table>
                      <thead><tr><th>Kode</th><th>Mata Kuliah</th><th>Semester</th><th>SKS Diakui</th></tr></thead>
                      <tbody>
                        {item.konversi.matkul.map((mk) => (
                          <tr key={mk.kode_mk}>
                            <td>{mk.kode_mk}</td>
                            <td>{mk.nama_mk}</td>
                            <td>{mk.semester ?? item.semester ?? '–'}</td>
                            <td>{mk.sks_diakui} SKS</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </Tabel>
                </>
              )}
            </section>
          ))}

          {data.riwayat_manual.length > 0 && (
            <section className="dok-blok">
              <h2>Riwayat Magang Tercatat Lainnya</h2>
              <Tabel style={{ marginTop: 12 }}>
                <table>
                  <thead><tr><th>Perusahaan</th><th>Tahun</th></tr></thead>
                  <tbody>
                    {data.riwayat_manual.map((r) => (
                      <tr key={r.id}><td>{r.nama_perusahaan}</td><td>{r.tahun}</td></tr>
                    ))}
                  </tbody>
                </table>
              </Tabel>
            </section>
          )}
        </>
      )}
    </div>
  );
}
