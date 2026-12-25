export default function ProgresDokumen({ disetujui, total, nama }) {
  if (!(total > 0)) return null;
  return (
    <div
      className="progres"
      role="progressbar"
      aria-label={nama ? `Persetujuan dokumen · ${nama}` : 'Persetujuan dokumen wajib'}
      aria-valuenow={disetujui}
      aria-valuemax={total}
      aria-valuetext={`${disetujui} dari ${total} dokumen disetujui`}
    >
      <span style={{ width: `${(disetujui / total) * 100}%` }} />
    </div>
  );
}
