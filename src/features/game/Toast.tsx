// 화면 위쪽에 잠깐 떴다 사라지는 안내 (4초).
// 1초마다 화면이 다시 그려져도 타이머가 처음부터 다시 시작되지 않도록, 글자가 바뀔 때만 타이머를 다시 건다.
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
