import { useId, useState } from 'react';

export default function InputSandi({ label, tambahan, petunjuk, tandaWajib, className = '', ...props }) {
  const [lihat, setLihat] = useState(false);
  const id = useId();
  const bantuan = petunjuk ? `${id}-petunjuk` : undefined;
  const aksi = lihat ? 'Sembunyikan' : 'Tampilkan';
  return (
    <div className={`kolom-sandi ${className}`}>
      <div className="label-sandi">
        <label htmlFor={id}>{label}{tandaWajib && <span aria-hidden="true"> *</span>}</label>
        {tambahan}
      </div>
      <span className="sandi-bungkus">
        <input {...props} id={id} type={lihat ? 'text' : 'password'} aria-describedby={bantuan} />
        <button type="button" className="sandi-mata" aria-controls={id} disabled={props.disabled}
          aria-label={`${aksi} ${label.toLowerCase()}`} onClick={() => setLihat(!lihat)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {lihat && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </span>
      {petunjuk && <p id={bantuan} className="petunjuk-sandi">{petunjuk}</p>}
    </div>
  );
}
