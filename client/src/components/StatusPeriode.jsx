import { useData } from '../useData';

async function ambilPeriode(path, { signal }) {
  const res = await fetch(path, { signal });
  if (!res.ok) throw new Error('Periode gagal dimuat');
  return res.json();
}

export function usePeriode() {
  const { data, memuat, error, muat } = useData('/api/publik/periode', ambilPeriode);
  const gagal = Boolean(error || (!memuat && typeof data?.tersedia !== 'boolean'));
  const pesan = memuat ? 'Memuat periode…' : gagal ? 'Periode gagal dimuat' : '';
  return { data, memuat, gagal, pesan, muat };
}

export default function StatusPeriode({ info }) {
  const { data, memuat, gagal, pesan, muat } = info;
  return (
    <div className={`status-periode${gagal ? ' gagal' : ''}`}>
      <span role="status">
        {pesan || (data.tersedia ? data.tahun_akademik : 'Periode belum diumumkan')}
        {gagal && data?.tersedia && <small>Data terakhir {data.tahun_akademik}</small>}
      </span>
      {gagal && (
        <button type="button" disabled={memuat} onClick={muat} aria-label="Coba lagi memuat periode">Coba lagi</button>
      )}
    </div>
  );
}
