import React from 'react';
import { Skeleton } from '@client/src/components/ui/skeleton';

export const PersonalReviewSkeleton: React.FC = () => {
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_: unknown, index: number) => (
          <div key={index} className="space-y-2 rounded-2xl border border-stone-200/90 bg-white p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-10" />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_: unknown, index: number) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-stone-200/90 bg-white p-5"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
};
