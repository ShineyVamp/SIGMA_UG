import ProfilStaf from '../components/ProfilStaf.jsx';
import { inisial } from './DosenShell.jsx';

export default function ProfilDosen() {
  return <ProfilStaf peran="dosen" inisial={inisial} />;
}
