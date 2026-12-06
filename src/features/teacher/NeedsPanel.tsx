// "확인이 필요해요" 목록 (Figma T-05). 항목을 누르면 그 모둠 상세로 간다.
import type { GroupId } from '../../../shared/types';
import type { TeacherSessionView } from '../../../shared/views';
import { Chip } from '../../components/Chip';
import { needs } from './groupText';
import styles from './Teacher.module.css';

export function NeedsPanel({ session, onOpen }: { session: TeacherSessionView; onOpen: (groupId: GroupId) => void }) {
  const items = needs(session);
  return (
    <section className={`${styles.panel} rise-in`} aria-label="확인이 필요해요">
      <h2 className={styles.panelTitle}>확인이 필요해요</h2>
      {items.length === 0 && <p className={styles.muted}>지금은 따로 확인할 일이 없어요.</p>}
      {items.map((item) => (
        <button key={item.title} type="button" className={styles.need} onClick={() => onOpen(item.groupId)}>
          <Chip color={item.color}>{item.title}</Chip>
          <span>{item.detail}</span>
        </button>
      ))}
    </section>
  );
}
