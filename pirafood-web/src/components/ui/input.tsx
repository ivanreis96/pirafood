import { cn } from '@/lib/utils';
import type { InputHTMLAttributes, ReactElement } from 'react';

export function Input({
  className,
  type = 'text',
  ...props
}: InputHTMLAttributes<HTMLInputElement>): ReactElement {
  return (
    <input
      type={type}
      className={cn(
        'w-full rounded-md border border-[#e7e1dc] bg-white px-3 py-2 text-sm text-[#2b2118]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e85d3f] focus-visible:ring-offset-1',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}
