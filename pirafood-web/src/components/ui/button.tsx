import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes, ReactElement } from 'react';

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-md bg-[#e85d3f] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#cf4930] disabled:cursor-not-allowed disabled:opacity-60',
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export function Button({ className, type = 'button', ...props }: ButtonProps): ReactElement {
  return <button className={buttonVariants({ className })} type={type} {...props} />;
}
