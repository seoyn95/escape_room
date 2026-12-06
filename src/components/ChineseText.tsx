// 한자와 병음을 위아래로 보여 준다. 중국어는 lang="zh-Hans"로 표시해 알맞은 글꼴을 쓴다.
import styles from './ChineseText.module.css';

interface ChineseTextProps {
  hanzi: string;
  pinyin: string;
  size?: 'word' | 'sentence' | 'small';
  showPinyin?: boolean;
  align?: 'center' | 'start';
}

export function ChineseText({ hanzi, pinyin, size = 'word', showPinyin = true, align = 'center' }: ChineseTextProps) {
  return (
    <span className={`${styles.wrap} ${styles[size]} ${align === 'start' ? styles.start : ''}`}>
      <span lang="zh-Hans" className={styles.hanzi}>
        {hanzi}
      </span>
      {showPinyin && <span className={styles.pinyin}>{pinyin}</span>}
    </span>
  );
}
