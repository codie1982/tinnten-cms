'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Inbox, RefreshCw, Send, Users, Megaphone } from 'lucide-react';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { canWriteMail } from '@/lib/grnt-mail.mjs';
import { CMS_ROLES, canAccess } from '@/lib/roles';
import {
  useGetMailIntegrationQuery, useGetGrntResourceQuery, useUpdateGrntSettingsMutation,
} from '@/redux/services';

const format = value => Number.isFinite(value) ? value.toLocaleString('tr-TR') : '—';
const sections = [
  ['Aktif aboneler', 'activeSubscribers', Users, 'lists'],
  ['Okunmamış', 'unread', Inbox, 'inbox'],
  ['Kampanyalar', 'campaigns', Megaphone, 'campaigns'],
  ['Gönderilen', 'sent', Send, 'history'],
];
const metrics = [
  ['Teslim edilen', 'delivered'], ['Açılan', 'opened'], ['Tıklanan', 'clicked'],
  ['Abonelikten çıkan', 'unsubscribed'], ['Başarısız', 'failed'],
  ['Sırada', 'queued'], ['İnceleme bekleyen', 'review'], ['Gelen iletiler', 'inbox'],
];

function DomainSettings({ domain, settings, admin, reload }) {
  const [save, { isLoading, isSuccess, error }] = useUpdateGrntSettingsMutation();
  const submit = async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await save({ domain, body: {
      brand: settings.brand, signature: form.get('signature'), ratePerSec: Number(form.get('ratePerSec')),
      defaultSender: form.get('defaultSender'),
    } });
    if (!result.error) reload();
  };
  const available = settings.senders?.filter(item => item.enabled) || [];
  return (
    <Card id="ayarlar">
      <CardHeader><CardTitle>Alan adı ayarları</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {settings.brand?.name} · {settings.domainId} · {settings.verified ? 'Doğrulandı' : 'Doğrulama bekliyor'}
        </p>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={!admin || !settings.managementEnabled || isLoading} className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Varsayılan gönderen
              <select className="rounded-md border bg-background p-2" name="defaultSender" defaultValue={settings.defaultSender} required>
                {!available.some(s => s.address === settings.defaultSender) &&
                  <option value="" disabled>Doğrulanmış bir adres seçin</option>}
                {available.map(s => <option key={s.address} value={s.address}>{s.address}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">Saniyedeki gönderim sınırı
              <Input type="number" name="ratePerSec" min={1} step={1} defaultValue={settings.ratePerSec} required />
            </label>
            <label className="grid gap-1 text-sm sm:col-span-2">E-posta imzası
              <textarea className="rounded-md border bg-background p-2" rows={3} name="signature" defaultValue={settings.signature} />
            </label>
            {admin && <Button disabled={!available.length || !settings.managementEnabled || isLoading} type="submit">
              {isLoading ? 'Kaydediliyor…' : 'Ayarları kaydet'}
            </Button>}
          </fieldset>
          {isSuccess && <p role="status" className="text-sm">Ayarlar kaydedildi.</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error.normalizedMessage}</p>}
        </form>
      </CardContent>
    </Card>
  );
}

function DomainReport({ domain, admin }) {
  const overview = useGetGrntResourceQuery({ domain, resource: 'overview' });
  const settings = useGetGrntResourceQuery({ domain, resource: 'settings' });
  const stats = useGetGrntResourceQuery({ domain, resource: 'statistics' });
  const reload = () => { overview.refetch(); settings.refetch(); stats.refetch(); };
  const pending = overview.isFetching || settings.isFetching || stats.isFetching;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-sm">
          {overview.data && <>
            <span className="rounded-md bg-muted px-3 py-1">Gönderim {overview.data.deliveryEnabled ? 'açık' : 'kapalı'}</span>
            <span className="rounded-md bg-muted px-3 py-1">Toplu gönderim {overview.data.campaignsEnabled ? 'açık' : 'kapalı'}</span>
          </>}
        </div>
        <Button type="button" onClick={reload} variant="outline" disabled={pending}>
          <RefreshCw className={pending ? 'size-4 animate-spin' : 'size-4'} /> Yenile
        </Button>
      </div>
      {[overview, settings, stats].some(q => q.error) &&
        <Alert variant="warning"><AlertDescription>Bazı veriler alınamadı. Alan adı erişimini ve bağlantıyı kontrol edin.</AlertDescription></Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map(([label, key, Icon, page]) => (
          <Link key={key} href={'/cms/email/' + page}>
            <Card><CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between text-sm text-muted-foreground">{label}<Icon className="size-4" /></div>
              <div className="text-2xl font-semibold tabular-nums">{format(overview.data?.[key])}</div>
            </CardContent></Card>
          </Link>
        ))}
      </div>
      <Card id="istatistikler">
        <CardHeader><CardTitle>Gönderim istatistikleri</CardTitle></CardHeader>
        <CardContent>
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {metrics.map(([label, key]) => <div key={key} className="flex justify-between gap-3 border-b py-3 text-sm">
              <dt className="text-muted-foreground">{label}</dt><dd className="font-medium tabular-nums">{format(stats.data?.[key])}</dd>
            </div>)}
          </dl>
        </CardContent>
      </Card>
      {settings.data && <DomainSettings domain={domain} admin={admin} settings={settings.data} reload={reload} />}
    </>
  );
}

export default function Page() {
  const { data: session } = useSession();
  const authorized = canAccess(session?.roles || [], [CMS_ROLES.EDITOR]);
  const integration = useGetMailIntegrationQuery(undefined, { skip: !authorized });
  const [selected, setSelected] = useState('');
  const domain = integration.data?.domains?.includes(selected) ? selected : integration.data?.managementDomain || integration.data?.domain;
  return (
    <RoleGuard allowedRoles={[CMS_ROLES.EDITOR]}>
      <PageHeader section="Email" title="E-posta yönetimi" description="Alan adına göre gönderimleri ve abonelikleri izleyin." />
      <div className="space-y-5">
        {integration.isLoading ? <p role="status">E-posta ayarları yükleniyor…</p> :
          !integration.data?.configured ? (
            <Alert variant="info"><AlertDescription>
              GRNT Mail raporlarına şu anda erişilemiyor.
            </AlertDescription></Alert>
          ) : (
            <>
              <label className="flex items-center gap-3 text-sm">Rapor ve ayarların alan adı
                <select className="rounded-md border bg-background p-2" value={domain} onChange={event => setSelected(event.target.value)}>
                  {integration.data.domains.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <DomainReport key={domain} domain={domain} admin={canWriteMail(integration.data, 'settings') && canAccess(session?.roles || [], [CMS_ROLES.ADMIN])} />
            </>
          )}
      </div>
    </RoleGuard>
  );
}
