import type { TokenId } from '../../../shared/types';
import { TOKENS } from '../../../shared/vocabulary';
import styles from './WordTile.module.css';

interface WordTileProps {
  token: TokenId;
  order?: number | null;
  hintCategory?: 'place' | 'action' | null;
  disabled?: boolean;
  onClick?: () => void;
}

const HINT_LABEL = { place: '장소', action: '할 일' } as const;

export function WordTile({ token, order = null, hintCategory = null, disabled = false, onClick }: WordTileProps) {
  const word = TOKENS[token];
  const picked = order !== null;
  const classes = [styles.tile, picked ? styles.selected : hintCategory ? styles[hintCategory] : ''].join(' ');
  return (
    <button
      type="button"
      className={classes}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={picked}
      aria-label={`${word.hanzi} ${word.pinyin}${picked ? `, ${order}번째로 선택됨` : ''}${hintCategory ? `, ${HINT_LABEL[hintCategory]}` : ''}`}
    >
      {picked && <span className={styles.order}>{order}</span>}
      <span lang="zh-Hans" className={styles.hanzi}>
        {word.hanzi}
      </span>
      <span className={styles.pinyin}>{word.pinyin}</span>
      {hintCategory && !picked && <span className={styles.hintLabel}>{HINT_LABEL[hintCategory]}</span>}
    </button>
  );
}
