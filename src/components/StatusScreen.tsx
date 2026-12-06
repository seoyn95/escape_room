// 불러오는 중이거나 들어갈 수 없을 때 보여 주는 화면 (Figma 1-03).
import type { ReactNode } from 'react';
import { Card, CardTitle } from './Card';
import { ModalIcon } from './Modal';
import { Scene, SceneSpacer } from './Scene';

export function StatusScreen({ mark = '…', title, children }: { mark?: string; title: string; children?: ReactNode }) {
  return (
    <Scene bg="entrance" dim={0.3}>
      <SceneSpacer />
      <Card center gap="normal" motion="pop">
        <ModalIcon mark={mark} />
        <CardTitle size="big">{title}</CardTitle>
        {children && <div style={{ lineHeight: 1.6 }}>{children}</div>}
      </Card>
      <SceneSpacer />
    </Scene>
  );
}
