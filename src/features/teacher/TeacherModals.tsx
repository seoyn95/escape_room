// 교사 확인 창 (Figma T-07, T-08). 브라우저 기본 확인 창 대신 화면 안 창을 쓴다.
import type { PassReason } from '../../../shared/types';
import { Button } from '../../components/Button';
import { CardTitle } from '../../components/Card';
import { DotList, Modal } from '../../components/Modal';
import styles from './Teacher.module.css';

interface ConfirmModalProps {
  title: string;
  lines: string[];
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({ title, lines, confirmLabel, danger = false, onConfirm, onCancel }: ConfirmModalProps) {
  return (
    <Modal label={title} onClose={onCancel} width={560}>
      <CardTitle size="big">{title}</CardTitle>
      <DotList items={lines} />
      <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button variant="secondary" onClick={onCancel}>
        취소
      </Button>
    </Modal>
  );
}

export function PassReasonModal({ groupLabel, missionLabel, onPick, onCancel }: { groupLabel: string; missionLabel: string; onPick: (reason: PassReason) => void; onCancel: () => void }) {
  return (
    <Modal label={`${groupLabel} 교사 PASS`} onClose={onCancel} width={560}>
      <CardTitle size="big">{groupLabel} 교사 PASS</CardTitle>
      <p className={styles.modalText}>지금 문제({missionLabel})를 건너뛰어요. 열쇠는 주지 않고, 이 모둠의 PASS 1회를 사용해요.</p>
      <p>이유를 골라 주세요</p>
      <Button variant="secondary" onClick={() => onPick('technical_issue')}>
        기기나 연결 문제
      </Button>
      <Button variant="secondary" onClick={() => onPick('time_management')}>
        시간 관리
      </Button>
      <Button variant="secondary" onClick={onCancel}>
        취소
      </Button>
    </Modal>
  );
}
