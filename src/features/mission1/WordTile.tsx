// 단어 카드 (Figma UI/단어 카드): 한자 + 병음. 그림은 넣지 않는다 (명세 6.4절, v1.1).
// 상태: 기본, 선택됨(점선, 순서 번호), 힌트 장소(하늘색), 힌트 할 일(주황색).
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
