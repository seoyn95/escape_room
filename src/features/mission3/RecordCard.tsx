// 장부 기록 카드 한 장 (Figma 5-04 ~ 5-07): 기록 이름, 번호, 날씨, 약속, 이동(교통수단 그림).
// 세 카드는 모양과 색이 모두 같다. 날씨는 글로만 구분한다 (명세 8.3절).
import type { LedgerRecordView } from '../../../shared/views';
import { PLACE_ACTION_LABEL, TOKENS, WEATHER_LABEL } from '../../../shared/vocabulary';
import { VehiclePic } from '../../components/VehiclePic';
import styles from './Mission3.module.css';

export function RecordCard({ record, selected = false }: { record: LedgerRecordView; selected?: boolean }) {
  const pa = PLACE_ACTION_LABEL[record.place];
  return (
    <div className={`${styles.record} ${selected ? styles.recordSelected : ''}`}>
      <div className={styles.recordHead}>
        <span className={styles.recordName}>기록 {record.id}</span>
        <span className={styles.recordNo}>NO. {record.code}</span>
        <span className={`${styles.radio} ${selected ? styles.radioOn : ''}`} aria-hidden="true">
          {selected ? '✓' : ''}
        </span>
      </div>
      <div className={styles.line}>
        <span className={styles.lineLabel}>날씨</span>
        {WEATHER_LABEL[record.weather]}
      </div>
      <div className={styles.line}>
        <span className={styles.lineLabel}>약속</span>
        {pa.place} / {pa.action}
      </div>
      <div className={styles.line}>
        <span className={styles.lineLabel}>이동</span>
        <VehiclePic vehicle={record.vehicle} width={30} />
        {TOKENS[record.vehicle].meaning}
      </div>
    </div>
  );
}
