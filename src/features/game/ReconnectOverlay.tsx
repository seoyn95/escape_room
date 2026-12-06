// 연결이 끊겼을 때 기존 화면 위에 띄우는 안내 (Figma 6-05, 명세 S-15).
import { Card, CardTitle } from '../../components/Card';
import { ModalIcon } from '../../components/Modal';
import styles from './ReconnectOverlay.module.css';

export function ReconnectOverlay() {
  return (
    <div className={styles.backdrop} role="status">
      <Card center motion="pop" label="다시 연결 중">
        <ModalIcon mark="↻" />
        <CardTitle size="big">다시 연결하고 있어요</CardTitle>
        <p className={styles.text}>인터넷 연결을 확인해 주세요. 연결되면 하던 곳부터 이어서 할 수 있어요.</p>
        <p className={styles.muted}>계속 연결되지 않으면 선생님께 알려 주세요.</p>
      </Card>
    </div>
  );
}
