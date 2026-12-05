'use client';

import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { cx, Input } from '@/components/ui';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { visible?: boolean; onVisibleChange?: (v: boolean) => void };

/** Password field with a show/hide toggle. Can be controlled (visible + onVisibleChange) so callers can re-hide it. */
export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput({ className, visible, onVisibleChange, ...rest }, ref) {
  const [own, setOwn] = useState(false);
  const shown = visible ?? own;
  const toggle = () => (onVisibleChange ? onVisibleChange(!shown) : setOwn(!shown));
  return (
    <span className="relative block">
      <Input ref={ref} type={shown ? 'text' : 'password'} className={cx('pr-11', className)} {...rest} />
      <button
        type="button"
        onClick={toggle}
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        title={shown ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-md text-slate-500 hover:text-pine"
      >
        {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </span>
  );
});
