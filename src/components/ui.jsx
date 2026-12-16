import { motion } from 'framer-motion';
import { sfx } from '../lib/sound.js';

export function Button({ children, onClick, variant = 'primary', className = '', disabled, type = 'button', ...rest }) {
  const styles = {
    primary: 'bg-hot text-ink border-black',
    dark: 'bg-panel2 text-white border-black',
    ghost: 'bg-transparent text-white border-line',
    red: 'bg-p1 text-white border-black',
    blue: 'bg-p2 text-white border-black',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      className={`press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-[3px] px-4 py-2 font-bold disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = '', ...rest }) {
  return (
    <div className={`rounded-2xl border-[3px] border-black bg-panel shadow-[0_6px_0_#000] ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function Screen({ children, className = '' }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className={`mx-auto w-full max-w-5xl px-4 pb-16 ${className}`}
    >
      {children}
    </motion.main>
  );
}

export function SectionTitle({ children, sub }) {
  return (
    <div className="mb-3">
      <h2 className="font-display text-2xl leading-tight sm:text-3xl">{children}</h2>
      {sub && <p className="mt-1 text-[15px] text-mute">{sub}</p>}
    </div>
  );
}
