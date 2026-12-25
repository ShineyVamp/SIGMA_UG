import { useCallback, useEffect, useRef, useState } from 'react';

// `muat` mengambil ulang data setelah perubahan.
export function useData(path, ambil) {
  const [state, setState] = useState({ path, data: null, error: null, memuat: Boolean(path) });
  const aktif = useRef(null);

  const muat = useCallback(async () => {
    if (!path || aktif.current?.path !== path) return;
    aktif.current.permintaan?.abort();
    const permintaan = new AbortController();
    aktif.current.permintaan = permintaan;
    const { signal } = permintaan;
    setState((s) => s.memuat ? s : { ...s, memuat: true });
    try {
      const data = await ambil(path, { signal });
      if (!signal.aborted) setState({ path, data, error: null, memuat: false });
    } catch (error) {
      if (!signal.aborted) setState((s) => ({ ...s, error, memuat: false }));
    }
  }, [path, ambil]);

  useEffect(() => {
    aktif.current = { path };
    setState({ path, data: null, error: null, memuat: Boolean(path) });
    muat();
    return () => {
      aktif.current.permintaan?.abort();
      aktif.current = null;
    };
  }, [path, muat]);

  function perbarui(data) {
    if (!path || aktif.current?.path !== path) return;
    aktif.current.permintaan?.abort();
    setState({ path, data, error: null, memuat: false });
  }

  if (state.path !== path) return { data: null, error: null, memuat: Boolean(path), muat, perbarui };
  return { data: state.data, error: state.error, memuat: state.memuat, muat, perbarui };
}
