import { Classification } from '../../types';

interface StatusBadgeProps {
  classification: Classification;
  label?: string;
}

const TONE_CLASSES: Record<Classification, string> = {
  confirmed: 'text-[#1F6F78]',
  unclear: 'text-[#94631E]',
  missing: 'text-[#9A3931]',
};

const DEFAULT_LABELS: Record<Classification, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
};

/**
 * Reusable status indicator component (Directive equivalent).
 */
export function StatusBadge({ classification, label }: StatusBadgeProps) {
  return (
    <span className={`font-mono text-xs ${TONE_CLASSES[classification]}`}>
      {label ?? DEFAULT_LABELS[classification]}
    </span>
  );
}
