import { cn } from '@/lib/utils';
import type { HTMLAttributes, ReactElement } from 'react';

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>): ReactElement {
  return (
    <section
      className={cn('rounded-lg border border-[#e7e1dc] bg-white p-5', className)}
      {...props}
    />
  );
}
