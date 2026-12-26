// The CMS only uses authenticated paths on its own project backend.
const approvedDomains = new Set(['mutiba.com', 'tinten.ai', 'tinnten.com']);

export function mailSegment(value) {
  if (typeof value !== 'string' || !/^[\w-][\w.-]{0,159}$/.test(value)) {
    throw new Error('Geçersiz e-posta kayıt kimliği.');
  }
  return encodeURIComponent(value);
}

export function domainResource(domain, resource) {
  if (!approvedDomains.has(domain) || typeof resource !== 'string' ||
      !/^(?:overview|statistics|settings|senders|jobs\/[\w-]+|(?:inbox|messages)\/[\w-]+\/attachments\/\d+)$/.test(resource)) {
    throw new Error('E-posta alanı veya işlem desteklenmiyor.');
  }
  return '/mail/domains/' + domain + '/' + resource;
}

export function connected(status) {
  return status?.configured === true && ['grnt-cms', 'grnt'].includes(status.profile) &&
    Array.isArray(status.domains) && status.domains.length > 0 &&
    status.domains.every(domain => approvedDomains.has(domain));
}

export function canWriteMail(status, flow) {
  return connected(status) && status.readOnly === false && status.writable?.[flow] === true;
}

export function sectionFlow(path) {
  const section = path.split('/').filter(Boolean).slice(2).join('/');
  if (section === 'compose') return 'direct';
  if (section === 'inbox' || section === 'history') return section;
  if (section === 'templates') return 'flt';
  if (section.startsWith('campaign-templates')) return 'templates';
  if (section.startsWith('channels') || section.startsWith('lists/channels')) return 'channels';
  if (section.startsWith('cron-lists') || section.startsWith('lists/cron-lists')) return 'recipes';
  if (section.startsWith('lists')) return 'subscribers';
  if (section.startsWith('campaigns') || section.startsWith('merge-variables')) return 'campaigns';
  return 'settings';
}

export function flowDomain(status, flow) {
  if (!connected(status)) return null;
  const domain = status.routes?.[flow] || (flow === 'direct' ? status.domain : status.managementDomain) || status.domain;
  return status.domains.includes(domain) ? domain : null;
}

// Mutations wait for this session's explicit grant. The server rechecks every request.
export function allowMailRequest(status, url, method = 'GET') {
  if (url === '/mail/cms/email/grnt-status') return method === 'GET';
  if (!connected(status)) return false;
  if (url.startsWith('/mail/domains/')) {
    const [, , , domain, ...parts] = url.split('/');
    if (!status.domains.includes(domain)) return false;
    return method === 'GET' || (method === 'PATCH' && parts.join('/') === 'settings' && canWriteMail(status, 'settings'));
  }
  if (!url.startsWith('/mail/cms/')) return false;
  const resource = url.slice('/mail/cms/'.length);
  if (resource === 'inbox/cms/sync') return method === 'POST' && canWriteMail(status, 'inbox');
  if (method === 'GET') return true;
  if (status.campaignPreparation && /^email\/(?:campaigns|templates|media-assets|merge-variables)(?:\/|$)/.test(resource)) {
    const route = /^email\/(campaigns|templates)(?:\/([a-f0-9]{24})(\/preview)?)?$/.exec(resource);
    if (!route || !canWriteMail(status, route[1])) return false;
    return method === 'POST' ? !route[2] || !!route[3] : method === 'PATCH' && !!route[2] && !route[3];
  }
  if (/^email\/(?:campaigns|templates)\/[^/]+\/(?:send|continue|restart|test-send)$/.test(resource)) return false;
  if (method === 'POST' && resource === 'email/preview-direct') return true;
  if (/^email\/(?:send-direct|attachments\/upload)$/.test(resource)) return canWriteMail(status, 'direct');
  if (/^email-templates\/cms(?:\/|$)/.test(resource)) return canWriteMail(status, 'flt');
  if (/^mail-list\/cms\/suppressions(?:\/|$)/.test(resource)) return canWriteMail(status, 'blacklist');
  if (/^inbox\/cms(?:\/read)?$/.test(resource)) return canWriteMail(status, 'inbox');
  if (/^email\/(?:templates|media-assets)(?:\/|$)/.test(resource)) return canWriteMail(status, 'templates');
  if (/^email\/channels(?:\/|$)/.test(resource)) return canWriteMail(status, 'channels');
  if (/^email\/cron-lists(?:\/|$)/.test(resource)) return canWriteMail(status, 'recipes');
  if (/^email\/(?:campaigns|merge-variables)(?:\/|$)/.test(resource)) return canWriteMail(status, 'campaigns');
  return false;
}

export function jobMessage(job) {
  if (job?.state === 'review') return 'Gönderim sonucu incelemede. Aynı iletiyi tekrar göndermeyin.';
  if (job?.state === 'completed') {
    const { sent = 0, skipped = 0, failed = 0 } = job.result || {};
    return [sent + ' gönderildi', skipped + ' atlandı', failed + ' başarısız'].join(' · ');
  }
  if (job?.state === 'processing') return 'E-posta işleniyor.';
  if (job?.state === 'queued') return 'E-posta sıraya alındı.';
  return 'Gönderim sonucu doğrulanamadı. Gönderilenler bölümünü kontrol edin.';
}
