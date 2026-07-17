import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from 'src/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-xs font-semibold transition-colors duration-200',
  {
    variants: {
      variant: {
        default: 'bg-primary/15 text-primary',
        success: 'bg-success/15 text-success',
        warning: 'bg-warning/15 text-warning',
        danger: 'bg-danger/15 text-danger',
        outline: 'border border-current text-slate-500 dark:text-slate-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const Badge = ({ className, variant, ...props }) => (
  <div className={cn(badgeVariants({ variant, className }))} {...props} />
);

export { Badge, badgeVariants };
