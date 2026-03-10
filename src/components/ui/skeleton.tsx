'use client';

import React from 'react';
import { cn } from '@/lib/utils';

type SkeletonShape = 'text' | 'circle' | 'rect';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: SkeletonShape;
  width?: string | number;
  height?: string | number;
}

const shapeStyles: Record<SkeletonShape, string> = {
  text: 'rounded-md',
  circle: 'rounded-full',
  rect: 'rounded-xl',
};

const defaultDimensions: Record<SkeletonShape, { width: string; height: string }> = {
  text: { width: '100%', height: '1rem' },
  circle: { width: '2.5rem', height: '2.5rem' },
  rect: { width: '100%', height: '5rem' },
};

export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, shape = 'text', width, height, style, ...props }, ref) => {
    const defaults = defaultDimensions[shape];

    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(
          'animate-shimmer bg-gradient-to-r',
          'from-gray-200 via-gray-100 to-gray-200',
          'dark:from-white/5 dark:via-white/10 dark:to-white/5',
          'bg-[length:200%_100%]',
          shapeStyles[shape],
          className
        )}
        style={{
          width: width ?? defaults.width,
          height: height ?? defaults.height,
          ...style,
        }}
        {...props}
      />
    );
  }
);

Skeleton.displayName = 'Skeleton';

export default Skeleton;
