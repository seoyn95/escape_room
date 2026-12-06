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
          const { code, message, traceId } = result.error;
          const operational = code === 'SERVER_ERROR' || code === 'TEMPORARY_UNAVAILABLE';
          setFeedback({ tone: 'error', text: operational && traceId ? `${message} 오류 추적 번호 ${traceId}` : message });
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
