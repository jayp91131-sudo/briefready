import { useCallback, useRef, useState } from 'react';

export function useClipboard(timeoutMs = 2000) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const copyText = useCallback(
    async (text: string, id = 'default'): Promise<boolean> => {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedId(id);
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, timeoutMs);
        return true;
      } catch {
        // Fallback for restricted clipboard environments
        try {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.focus();
          textarea.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(textarea);
          if (ok) {
            setCopiedId(id);
            if (timerRef.current) window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => {
              setCopiedId((prev) => (prev === id ? null : prev));
            }, timeoutMs);
          }
          return ok;
        } catch {
          return false;
        }
      }
    },
    [timeoutMs],
  );

  return { copiedId, copyText };
}
