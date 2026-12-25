const bentuk = {
  dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  surat: 'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h4',
  konversi: 'M3 7h17l-4-4 M21 17H4l4 4 M20 7l-4 4 M4 17l4-4',
  periode: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M8 15h3',
  penugasan: 'M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 20a7 6 0 0 1 10-5 M15 17l2 2 5-6',
  monitoring: 'M3 4v16h18 M8 16v-5 M13 16V5 M18 16V9',
  akun: 'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 20a7 6 0 0 1 14 0 M16 4a4 4 0 0 1 0 8 M18 15q4 1 4 5',
  matkul: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  perusahaan: 'M4 21V3h10v18 M14 9h6v12 M2 21h20 M8 7h2 M8 11h2 M8 15h2',
  dokumen: 'M3 5h7l2 3h9v12H3z M3 11h18',
  email: 'M2 5h20v14H2z M3 6l9 7 9-7',
  riwayat: 'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l3 2',
  profil: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 7 0 0 1 16 0',
  keluar: 'M10 3H4v18h6 M10 12h11l-4-4 M21 12l-4 4',
};

export default function IkonMenu({ nama }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={bentuk[nama]} />
    </svg>
  );
}
