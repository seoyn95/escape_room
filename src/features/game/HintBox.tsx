// 두 번 이상 틀리면 "힌트 보기" 버튼이 나오고, 누르면 힌트를 보여 준다 (명세 F-24).
// 문제 힌트는 큰 보조 버튼과 말풍선, 잠금 힌트는 작은 버튼과 작은 알약 (Figma 2-11, 2-15).
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { SpeechBubble } from '../../components/SpeechBubble';
import { useActionRunner } from '../../hooks/useActionRunner';
import type { SendAction } from '../../hooks/useGameActions';

interface HintBoxProps {
  hintAvailable: boolean;
  hint: string | null;
  target: 'puzzle' | 'lock';
  send: SendAction;
}

export function HintBox({ hintAvailable, hint, target, send }: HintBoxProps) {
  const { run, pending } = useActionRunner(send);

  if (hint) {
    return target === 'puzzle' ? <SpeechBubble title="💡 힌트">{hint}</SpeechBubble> : <Chip color="beige">💡 힌트: {hint}</Chip>;
  }
  if (!hintAvailable) return null;
  return (
    <Button variant="secondary" size={target === 'puzzle' ? 'main' : 'small'} wide={target === 'puzzle'} loading={pending} onClick={() => run({ type: 'USE_HINT', target })}>
      💡 힌트 보기
    </Button>
  );
}
