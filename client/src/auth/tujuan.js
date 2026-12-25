const KUNCI = 'sigma-tujuan-masuk';

export function tujuanInternal(dari) {
  if (typeof dari !== 'string' || !/^\/(?![\\/])/.test(dari) || /[\\\r\n\t]/.test(dari)) return null;
  const url = new URL(dari, window.location.origin);
  if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return null;
  const rahasia = /(?:token|password|sandi|secret|api[_-]?key|^code$|^otp$)/i;
  const fragmen = new URLSearchParams(url.hash.slice(1));
  if ([...url.searchParams.keys(), ...fragmen.keys()].some(k => rahasia.test(k))) return null;
  return url.pathname + url.search + url.hash;
}

// Hanya rute tujuan yang perlu bertahan saat peramban meninggalkan aplikasi.
export function simpanTujuan(dari) {
  const tujuan = tujuanInternal(dari);
  try {
    if (tujuan) sessionStorage.setItem(KUNCI, tujuan);
    else sessionStorage.removeItem(KUNCI);
  } catch {
    return false;
  }
  return true;
}

export function bacaTujuan() {
  try {
    return tujuanInternal(sessionStorage.getItem(KUNCI));
  } catch {
    return null;
  }
}
