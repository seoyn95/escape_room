// 주소별 화면 연결 (명세 10절 URL).
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StatusScreen } from '../components/StatusScreen';
import { HomePage } from '../screens/HomePage';
import { JoinPage } from '../screens/JoinPage';
import { PlayPage } from '../screens/PlayPage';
import { PresentPage } from '../screens/PresentPage';
import { TeacherHomePage } from '../screens/TeacherHomePage';
import { TeacherSessionPage } from '../screens/TeacherSessionPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/join/:sessionId" element={<JoinPage />} />
        <Route path="/play/:sessionId" element={<PlayPage />} />
        <Route path="/teacher" element={<TeacherHomePage />} />
        <Route path="/teacher/:sessionId" element={<TeacherSessionPage />} />
        <Route path="/present/:sessionId" element={<PresentPage />} />
        <Route path="*" element={<StatusScreen title="없는 주소예요">QR을 다시 찍어 주세요.</StatusScreen>} />
      </Routes>
    </BrowserRouter>
  );
}
