const _rsd = new Intl.NumberFormat('sr-Latn-RS', {
  style: 'decimal',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** "4.200 RSD" */
export const fmtRsd = (n: number): string => _rsd.format(Math.round(n || 0)) + ' RSD';

/** Short: "4.2k RSD" for chart axis labels */
export const fmtRsdShort = (n: number): string => {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M RSD';
  if (Math.abs(n) >= 1_000)     return (n / 1_000).toFixed(0)     + 'k RSD';
  return fmtRsd(n);
};

export const fmtNum = (n: number, dec = 1): string =>
  new Intl.NumberFormat('sr-Latn-RS', { maximumFractionDigits: dec }).format(n || 0);

export const fmtPct = (n: number): string => fmtNum(n, 1) + ' %';

const MONTHS_SR = ['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Avg','Sep','Okt','Nov','Dec'];
export const monthLabel = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS_SR[m - 1]} '${String(y).slice(2)}`;
};
