'use client';

import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { LockKeyhole } from 'lucide-react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CMS_ROLES, canAccess } from '@/lib/roles';
import { canWriteMail, connected, flowDomain, sectionFlow } from '@/lib/grnt-mail.mjs';
import { useGetMailIntegrationQuery } from '@/redux/services';

export default function EmailLayout({ children }) {
  const pathname = usePathname();
  const sms = pathname === '/cms/email/sms' || pathname.startsWith('/cms/email/sms/');
  const { data: session } = useSession();
  const authorized = canAccess(session?.roles || [], [CMS_ROLES.EDITOR]);
  const integration = useGetMailIntegrationQuery(undefined, {
    skip: sms || !authorized,
    refetchOnMountOrArgChange: true,
    pollingInterval: 60000,
  });
  if (sms) return children;

  const status = integration.currentData;
  const flow = sectionFlow(pathname);
  const domain = flowDomain(status, flow);
  const ready = !integration.isError && connected(status) && domain;
  const readOnly = ready && !canWriteMail(status, flow);
  return (
    <RoleGuard allowedRoles={[CMS_ROLES.EDITOR]}>
      {integration.isLoading ? (
        <p role="status" className="text-sm text-muted-foreground">E-posta bağlantısı kontrol ediliyor…</p>
      ) : !ready ? (
        <Alert variant="warning">
          <AlertTitle>GRNT Mail bağlantısı kurulamadı</AlertTitle>
          <AlertDescription>
            E-posta verileri alınamadı. Bağlantı ve alan adı erişimini kontrol edin.
            <Button type="button" variant="outline" size="sm" className="ms-3"
              disabled={integration.isFetching} onClick={() => integration.refetch()}>Yeniden dene</Button>
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {readOnly && (
            <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
              <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
              GRNT Mail · {domain} · Bu bölüm şu anda salt okunur.
            </div>
          )}
          {children}
        </>
      )}
    </RoleGuard>
  );
}
