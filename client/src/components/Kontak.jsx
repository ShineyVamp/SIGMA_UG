import { useId, useState } from 'react';

export function StatusEmail({ terverifikasi }) {
  if (typeof terverifikasi !== 'boolean') return null;
  return terverifikasi
    ? <span className="badge hijau">Email terverifikasi</span>
    : <span className="badge kuning">Email belum diverifikasi</span>;
}

export function NomorTelepon({ onChange, ...props }) {
  const id = useId();
  const [salah, setSalah] = useState(false);
  const periksa = (e) => setSalah(!e.currentTarget.validity.valid);
  function tolak(e) {
    e.preventDefault();
    periksa(e);
    const input = e.currentTarget;
    if (input.form.querySelector('input:invalid, select:invalid, textarea:invalid') === input) input.focus();
  }

  return (
    <div className="kolom-telepon">
      <label htmlFor={id}>Nomor telepon</label>
      <input {...props} id={id} name="no_telepon" type="tel" required pattern="08[0-9]{8,11}"
        aria-invalid={salah} aria-describedby={`${id}-aturan`} onInvalid={tolak} onBlur={periksa}
        onChange={(e) => { if (salah) periksa(e); onChange?.(e); }} />
      <p id={`${id}-aturan`} className={salah ? 'pesan galat' : 'petunjuk-sandi'} role={salah ? 'alert' : undefined}>
        {salah ? 'Nomor belum sesuai. ' : ''}Mulai dengan 08, gunakan 10–13 digit tanpa spasi.
      </p>
    </div>
  );
}
