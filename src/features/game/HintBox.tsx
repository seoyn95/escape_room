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
