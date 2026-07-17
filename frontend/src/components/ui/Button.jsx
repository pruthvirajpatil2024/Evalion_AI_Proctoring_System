import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from 'src/lib/utils';

const buttonVariants = cva(
  // border-0/appearance-none/bg-transparent here because Preflight is off app-wide,
  // so a native <button> otherwise keeps the browser's default bordered chrome;
  // variants below (e.g. "outline") re-add their own border on top of this.
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill border-0 bg-transparent text-sm font-semibold appearance-none ' +
    'transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 ' +
    'focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50 ' +
    'hover:-translate-y-0.5 active:translate-y-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-white shadow-sm hover:shadow-lg hover:shadow-primary/30',
        outline:
          'border-[1.5px] border-primary text-primary bg-transparent hover:bg-primary/10',
        ghost: 'bg-transparent text-current hover:bg-black/5 dark:hover:bg-white/10',
        secondary: 'bg-secondary text-white hover:shadow-lg hover:shadow-secondary/30',
        danger: 'bg-danger text-white hover:shadow-lg hover:shadow-danger/30',
        link: 'text-primary underline-offset-4 hover:underline hover:translate-y-0',
        icon: 'rounded-full bg-transparent text-current hover:bg-black/5 dark:hover:bg-white/10 hover:translate-y-0',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-8 px-4 text-xs',
        lg: 'h-12 px-7 text-base',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
