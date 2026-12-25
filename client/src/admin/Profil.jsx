import { Link } from 'react-router-dom';
import ProfilStaf from '../components/ProfilStaf.jsx';
import { inisial } from './AdminShell.jsx';

export default function ProfilAdmin() {
  return (
    <ProfilStaf peran="admin" inisial={inisial}>
      <section className="staf-prodi">
        <h2>Pengaturan prodi</h2>
        <p className="sub">Data untuk pengajuan surat dan konversi SKS.</p>
        <nav aria-label="Pengaturan prodi">
          <Link to="/admin/mata-kuliah">Mata Kuliah</Link>
          <Link to="/admin/kategori-perusahaan">Kategori Perusahaan</Link>
          <Link to="/admin/template-surat">Templat Surat</Link>
        </nav>
      </section>
    </ProfilStaf>
  );
}
