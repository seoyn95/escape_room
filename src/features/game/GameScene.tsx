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
