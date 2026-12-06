// 공통 버튼 (Figma UI/버튼, UI/작은 버튼).
// 큰 버튼: 높이 56px 알약 모양. 작은 버튼: 높이 40px.
import type { ButtonHTMLAttributes } from 'react';
import styles from './Button.module.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary 주요, secondary 보조, danger 위험(진한 빨강), soft-danger 위험(옅은 빨강) */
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
