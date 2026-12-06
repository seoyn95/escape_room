// 버튼 하나의 "보내는 중 / 결과 안내"를 관리한다. 보내는 동안 같은 버튼을 또 누를 수 없다.
import { useCallback, useRef, useState } from 'react';
import type { ActionResult, ApiResponse, StudentAction } from '../../shared/api';
import type { SendAction } from './useGameActions';

export interface Feedback {
  tone: 'error' | 'success' | 'info';
  text: string;
}

export function useActionRunner(send: SendAction) {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const busy = useRef(false);

  const run = useCallback(
    async (action: StudentAction): Promise<ApiResponse<ActionResult> | null> => {
      if (busy.current) return null;
      busy.current = true;
      setPending(true);
      setFeedback(null);
      try {
        const result = await send(action);
        if (result.ok) {
          const { outcome, message } = result.data;
          if (message) setFeedback({ tone: outcome === 'WRONG' ? 'error' : 'success', text: message });
        } else {
          setFeedback({ tone: 'error', text: result.error.message });
        }
        return result;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [send],
  );

  return { run, pending, feedback, setFeedback };
}
