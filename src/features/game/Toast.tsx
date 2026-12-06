import { useEffect, useRef } from 'react';
import { Alert } from '../../components/Alert';
import styles from './Toast.module.css';

export function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    const timer = setTimeout(() => doneRef.current(), 4000);
    return () => clearTimeout(timer);
  }, [text]);
  return (
    <div className={styles.toast}>
      <Alert kind="info">{text}</Alert>
    </div>
  );
}
