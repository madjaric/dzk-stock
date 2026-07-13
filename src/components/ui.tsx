import React from 'react';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

// ─── Card ─────────────────────────────────────────────────────────────────────
export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...p }) => (
  <div className={cx('rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900', className)} {...p} />
);

// ─── Button ───────────────────────────────────────────────────────────────────
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger' | 'success';
  size?: 'xs' | 'sm' | 'md' | 'lg';
};
export const Button: React.FC<BtnProps> = ({ variant = 'primary', size = 'md', className, ...p }) => {
  const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-50 disabled:pointer-events-none select-none';
  const sizes = { xs: 'h-7 px-2.5 text-xs', sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm', lg: 'h-11 px-5 text-base' };
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800',
    ghost:   'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
    outline: 'border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
    danger:  'bg-rose-600 text-white hover:bg-rose-700',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  };
  return <button className={cx(base, sizes[size], variants[variant], className)} {...p} />;
};

// ─── Input ────────────────────────────────────────────────────────────────────
export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({ className, ...p }) => (
  <input className={cx(
    'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900',
    'placeholder:text-slate-400 outline-none transition',
    'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
    'dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
    className)} {...p} />
);

// ─── Textarea ─────────────────────────────────────────────────────────────────
export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({ className, ...p }) => (
  <textarea className={cx(
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900',
    'placeholder:text-slate-400 outline-none transition resize-none',
    'focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
    'dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
    className)} {...p} />
);

// ─── Select ───────────────────────────────────────────────────────────────────
export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({ className, ...p }) => (
  <select className={cx(
    'h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900',
    'outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20',
    'dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100',
    className)} {...p} />
);

// ─── Label ────────────────────────────────────────────────────────────────────
export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({ className, ...p }) => (
  <label className={cx('mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide', className)} {...p} />
);

// ─── Status badge ─────────────────────────────────────────────────────────────
const statusStyles: Record<string, string> = {
  'Poručeno':   'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  'Poslato':    'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  'Isporučeno': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  'Otkazano':   'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
};
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => (
  <span className={cx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
    statusStyles[status] ?? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>
    {status}
  </span>
);

// ─── Modal ────────────────────────────────────────────────────────────────────
export const Modal: React.FC<{
  open: boolean; onClose: () => void; title: string;
  children: React.ReactNode; wide?: boolean;
}> = ({ open, onClose, title, children, wide }) => {
  useModalKeyClose(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className={cx(
        'relative z-10 flex flex-col w-full rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900',
        'my-3 max-h-[calc(100vh-1.5rem)] sm:my-6 sm:max-h-[calc(100vh-3rem)]',
        wide ? 'max-w-5xl' : 'max-w-2xl')}>
        {/* Fixed header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} aria-label="Zatvori"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800">✕</button>
        </div>
        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-0">{children}</div>
      </div>
    </div>
  );
};

function useModalKeyClose(open: boolean, onClose: () => void) {
  React.useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

// ─── Combobox (dropdown + free text) ─────────────────────────────────────────
export const Combobox: React.FC<{
  value: string; options: string[]; placeholder?: string;
  onChange: (v: string) => void;
}> = ({ value, options, placeholder, onChange }) => {
  const [custom, setCustom] = React.useState(!options.includes(value) && value !== '');
  React.useEffect(() => {
    if (!options.includes(value) && value !== '') setCustom(true);
    else if (options.includes(value)) setCustom(false);
  }, [value, options]);

  if (custom) {
    return (
      <div className="flex gap-1.5">
        <Input value={value} placeholder={placeholder} autoFocus onChange={e => onChange(e.target.value)} />
        <Button type="button" variant="outline" size="md"
          onClick={() => { setCustom(false); onChange(''); }} title="Nazad na listu">↩</Button>
      </div>
    );
  }
  return (
    <Select value={value} onChange={e => {
      if (e.target.value === '__other__') { setCustom(true); onChange(''); }
      else onChange(e.target.value);
    }}>
      <option value="">— izaberi —</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
      <option value="__other__">Ostalo…</option>
    </Select>
  );
};

// ─── Section header ───────────────────────────────────────────────────────────
export const SectionHeader: React.FC<{ title: string; sub?: string; children?: React.ReactNode }> = ({ title, sub, children }) => (
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
      {sub && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{sub}</p>}
    </div>
    {children && <div className="flex items-center gap-2">{children}</div>}
  </div>
);
