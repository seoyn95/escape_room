import { useEffect, useRef, type ReactNode } from 'react';
import styles from './Modal.module.css';

interface ModalProps {
  label: string;
  children: ReactNode;
  onClose?: () => void;
  width?: number;
}

export function Modal({ label, children, onClose, width = 358 }: ModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>('button, input, select')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onClose) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className={styles.backdrop}>
      <div ref={boxRef} className={`${styles.box} pop-in`} style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export function ModalIcon({ mark, tone = 'orange' }: { mark: string; tone?: 'orange' | 'green' }) {
  return (
    <span className={`${styles.icon} ${styles[tone]}`} aria-hidden="true">
      {mark}
    </span>
  );
}

export function DotList({ items }: { items: string[] }) {
  return (
    <ul className={styles.dots}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
