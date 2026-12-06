// 첫 화면 (주소에 수업 번호 없이 들어온 경우).
import { Link } from 'react-router-dom';
import { StatusScreen } from '../components/StatusScreen';
import { GAME_TITLE } from '../content/labels';

export function HomePage() {
  return (
    <StatusScreen mark="🗝️" title={GAME_TITLE}>
      <p>선생님 화면의 QR 코드를 찍어서 입장하세요.</p>
      <p>
        <Link to="/teacher">교사용 화면</Link>
      </p>
    </StatusScreen>
  );
}
