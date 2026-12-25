import { useApi } from '../api';

export function usePeriode() {
  const { data, memuat, error, muat } = useApi('/publik/periode');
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
