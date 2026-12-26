'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLazyGetGrntResourceQuery } from '@/redux/services';

export function MailAttachmentDownload({ domain, resource, messageId, attachment }) {
  const [load, { isFetching }] = useLazyGetGrntResourceQuery();
  const [error, setError] = useState(false);
  const download = async () => {
    setError(false);
    const path = resource + '/' + encodeURIComponent(messageId) + '/attachments/' + encodeURIComponent(attachment.id);
    try {
      // Request a fresh short-lived URL for each click. Never use HTML from the message.
      const data = await load({ domain, resource: path }, false).unwrap();
      const url = new URL(data.url);
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
      window.location.assign(url.href);
    } catch {
      setError(true);
    }
  };
  return (
    <span className="inline-flex flex-col">
      <Button type="button" variant="outline" size="sm" onClick={download} disabled={isFetching}>
        <Download className="size-3" />{attachment.filename || 'Dosya eki'}
      </Button>
      {error && <span role="alert" className="text-xs text-destructive">Dosya indirilemedi.</span>}
    </span>
  );
}
