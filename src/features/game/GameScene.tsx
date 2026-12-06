// 게임 화면 틀: 배경 그림 + 맨 위 상단 정보판. 화면마다 배경 그림만 골라 쓰면 된다.
// 상단 정보판은 GameScreen이 만들어 HudContext로 내려 준다.
import { createContext, useContext, type ReactNode } from 'react';
import { Scene } from '../../components/Scene';
import type { SceneName } from '../../content/images';

export const HudContext = createContext<ReactNode>(null);

export function GameScene({ bg, dim, children }: { bg: SceneName; dim?: number; children: ReactNode }) {
  const hud = useContext(HudContext);
  return (
    <Scene bg={bg} dim={dim}>
      {hud}
      {children}
    </Scene>
  );
}
