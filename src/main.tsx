// 앱 시작점.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// 글꼴은 앱과 함께 배포한다 (외부 글꼴 서버를 쓰지 않음, 명세 9.1절)
import '@fontsource/jua/400.css';
import '@fontsource/noto-sans-kr/400.css';
import '@fontsource/noto-sans-kr/500.css';
import '@fontsource/noto-sans-kr/700.css';
import { App } from './app/App';
import './styles/tokens.css';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
