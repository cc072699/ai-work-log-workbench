import React from 'react';
import { STATUS_TONE_CLASS, resolveStatusTone } from './format';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  if (!status) {
    return null;
  }
  const tone = resolveStatusTone(status);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] leading-4 ${STATUS_TONE_CLASS[tone]} ${className}`}
    >
      {status}
    </span>
  );
};
