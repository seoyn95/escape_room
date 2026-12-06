import { PICTURES } from '../content/images';
import styles from './KeyCount.module.css';

export function KeyCount({ keys, size = 20 }: { keys: number; size?: number }) {
  return (
    <span className={styles.keys} aria-label={`열쇠 2개 중 ${keys}개 모음`}>
      {[0, 1].map((i) => (
        <img key={i} src={PICTURES.key} width={size} height={size} alt="" className={i < keys ? '' : styles.dim} />
      ))}
      <span className={styles.count} style={{ fontSize: Math.round(size * 0.6) }}>
        {keys}/2
      </span>
    </span>
  );
}
