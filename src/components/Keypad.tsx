// 세 자리 비밀번호 입력 (Figma UI/키패드). 입력 칸 + 1~9, 지움, 0, 확인. 확인 키가 제출 버튼이다.
// 입력 칸을 직접 눌러 기기 키보드로 넣어도 되고, 아래 키로 넣어도 된다.
import styles from './Keypad.module.css';

interface KeypadProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  submitting?: boolean;
  length?: number;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Keypad({ value, onChange, onSubmit, disabled = false, submitting = false, length = 3 }: KeypadProps) {
  const add = (digit: string) => {
    if (value.length < length) onChange(value + digit);
  };
  const blocked = disabled || submitting;
  const shown = Array.from({ length }, (_, i) => value[i] ?? '_').join('  ');

  return (
    <section className={`${styles.keypad} rise-in`} style={{ animationDelay: '0.2s' }} aria-label="비밀번호 키패드">
      <label className={styles.display}>
        <span className="visually-hidden">비밀번호 세 자리</span>
        <span className={styles.shown} aria-hidden="true">
          {shown}
        </span>
        <input
          className={styles.input}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={length}
          value={value}
          disabled={blocked}
          onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, '').slice(0, length))}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && value.length === length) onSubmit();
          }}
        />
      </label>
      <div className={styles.grid}>
        {KEYS.map((key) => (
          <button key={key} type="button" className={styles.key} disabled={blocked} onClick={() => add(key)}>
            {key}
          </button>
        ))}
        <button type="button" className={`${styles.key} ${styles.word}`} disabled={blocked || value.length === 0} onClick={() => onChange(value.slice(0, -1))}>
          지움
        </button>
        <button type="button" className={styles.key} disabled={blocked} onClick={() => add('0')}>
          0
        </button>
        <button type="button" className={`${styles.key} ${styles.word} ${styles.confirm}`} disabled={blocked || value.length !== length} onClick={onSubmit}>
          {submitting ? '확인 중' : '확인'}
        </button>
      </div>
    </section>
  );
}
