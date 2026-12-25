export function periksaPemetaan(baris, mataKuliah, semester) {
  const dipakai = new Set();
  return baris.map(({ id_matkul, sks_diakui, keterangan }) => {
    const id = Number(id_matkul);
    const mk = mataKuliah.get(id);
    if (!mk || !Number.isInteger(Number(mk.sks)) || Number(mk.sks) < 1) {
      return { kolom: 'hapus', pesan: 'Mata kuliah tidak tersedia. Hapus baris ini dan pilih kembali.' };
    }
    if (dipakai.has(id)) {
      return { kolom: 'hapus', pesan: `${mk.kode_mk} sudah dipilih. Hapus baris ganda ini.` };
    }
    dipakai.add(id);
    if (mk.semester != null && semester != null && Number(mk.semester) !== Number(semester)) {
      return { kolom: 'hapus', pesan: `${mk.kode_mk} untuk semester ${mk.semester}. Pilih mata kuliah semester ${semester}.` };
    }
    const sks = Number(sks_diakui);
    if (!Number.isInteger(sks) || sks < 1 || sks > mk.sks) {
      return { kolom: 'sks', pesan: Number(mk.sks) === 1 ? 'Masukkan 1 SKS.' : `Masukkan bilangan bulat dari 1 sampai ${mk.sks} SKS.` };
    }
    if (keterangan?.length > 200) {
      return { kolom: 'keterangan', pesan: 'Batasi keterangan hingga 200 karakter.' };
    }
    return null;
  });
}
