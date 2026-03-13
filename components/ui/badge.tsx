import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default:
          'bg-indigo-600 text-white',
        secondary:
          'bg-gray-100 text-gray-700',
        destructive:
          'bg-red-100 text-red-700 font-semibold',
        outline:
          'border border-gray-300 text-gray-700 bg-white',
        success:
          'bg-emerald-100 text-emerald-700',
        warning:
          'bg-amber-100 text-amber-700',
        critical:
          'bg-red-100 text-red-800 font-bold',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
