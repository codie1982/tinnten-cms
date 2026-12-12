'use client';

import { CmsBrandMark } from '@/components/common/cms-brand-mark';

export function ScreenLoader() {
  return (
    <div
      role="status"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-muted/40"
    >
      <CmsBrandMark />
      <div className="text-muted-foreground font-medium text-sm">
        Yükleniyor…
      </div>
    </div>
  );
}
