import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'soft-danger';
  size?: 'main' | 'small';
  wide?: boolean;
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'main', wide = false, loading = false, className, children, disabled, ...rest }: ButtonProps) {
  const classes = [styles.button, styles[size], styles[variant], wide ? styles.wide : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <button type="button" className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? '보내는 중...' : children}
    </button>
  );
}
