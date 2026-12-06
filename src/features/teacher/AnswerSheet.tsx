// 모둠 정답표 (Figma T-06). 프로젝터 화면에는 절대 띄우지 않는다.
import type { TeacherAnswerView } from '../../../shared/views';
import { verbPhrase } from '../../../shared/vocabulary';
import { Chip } from '../../components/Chip';
import { OBJECT_LABELS } from '../../content/labels';
import styles from './Teacher.module.css';

export function AnswerSheet({ title, answers }: { title: string; answers: TeacherAnswerView }) {
  return (
    <section className={`${styles.panel} rise-in`} aria-label={title}>
      <div className={styles.groupHead}>
        <h2 className={styles.panelTitle}>{title}</h2>
        <Chip color="red">교사 전용</Chip>
      </div>
      <div className={styles.answer}>
        <span className={styles.answerLabel}>미션 1 비밀 편지</span>
        <span>단서 위치: {answers.m1.clueObjects.map((id) => OBJECT_LABELS[id].name).join(', ')}</span>
        <span lang="zh-Hans" className={styles.answerZh}>
          {answers.m1.sentence.hanzi}
        </span>
        <span>상자 비밀번호 {answers.m1.code}</span>
      </div>
      <div className={styles.answer}>
        <span className={styles.answerLabel}>미션 2 교통수단</span>
        <span lang="zh-Hans" className={styles.answerZh}>
          {answers.m2.phrases.map((p) => verbPhrase(p.verb, p.vehicle).hanzi).join(', ')}
        </span>
        <span>제어실 문 비밀번호 {answers.m2.code}</span>
      </div>
      <div className={styles.answer}>
        <span className={styles.answerLabel}>미션 3 비밀 기록</span>
        <span>정답 기록 {answers.m3.correctRecord}</span>
        <span>금고 비밀번호 {answers.m3.code}</span>
      </div>
    </section>
  );
}
