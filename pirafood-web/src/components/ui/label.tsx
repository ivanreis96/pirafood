import { cn } from '@/lib/utils';
import type { LabelHTMLAttributes, ReactElement } from 'react';

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>): ReactElement {
  return (
    <label className={cn('mb-1 block text-sm font-medium text-[#2b2118]', className)} {...props} />
  );
}
