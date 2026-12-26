import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDPOINTS as routes } from '../config/api.js';
import { allowMailRequest, canWriteMail, connected, domainResource, flowDomain, jobMessage, sectionFlow } from './grnt-mail.mjs';

const historical = 'tinten.ai';
const profile = {
  configured: true, profile: 'grnt-cms', domain: 'mutiba.com',
  domains: ['mutiba.com', historical], managementDomain: historical,
  routes: { inbox: historical, history: historical, campaigns: historical, direct: 'mutiba.com' },
  readOnly: true, writable: {},
};
const active = { ...profile, readOnly: false, writable: { direct: true, blacklist: true, flt: true } };

test('the entire email catalog is routed through the dedicated Tinnten CMS bridge', () => {
  for (const family of ['email', 'emailTemplates', 'mailList', 'inbox', 'mailLog']) {
    for (const value of Object.values(routes[family])) {
      const url = typeof value === 'function' ? value('sample-id') : value;
      assert.ok(url.startsWith('/mail/cms/'), url);
      assert.equal(allowMailRequest(profile, url), url !== routes.inbox.cmsSync);
    }
  }
  assert.equal(routes.email.attachmentUpload, '/mail/cms/email/attachments/upload');
  assert.equal(routes.email.cronLists, '/mail/cms/email/cron-lists');
  assert.equal(routes.mailList.cmsSuppressions, '/mail/cms/mail-list/cms/suppressions');
  assert.equal(routes.mailLog.cmsList, '/mail/cms/maillog/cms');
  assert.equal(routes.inbox.cmsDetail, '/mail/cms/inbox/cms/detail');
  assert.equal(routes.emailTemplates.cmsDetail('welcome'), '/mail/cms/email-templates/cms/welcome');
  assert.ok(!routes.sms.cmsList.startsWith('/mail/'));
});

test('AWS sync needs an explicit POST and writable inbox', () => {
  const sync = routes.inbox.cmsSync;
  const inbox = { ...active, writable: { inbox: true } };
  assert.equal(sync, '/mail/cms/inbox/cms/sync');
  assert.ok(allowMailRequest(inbox, sync, 'POST'));
  for (const method of ['GET', 'PATCH', 'DELETE']) assert.ok(!allowMailRequest(inbox, sync, method));
  for (const denied of [profile, active, { ...inbox, readOnly: true }]) assert.ok(!allowMailRequest(denied, sync, 'POST'));
});

test('unavailable or legacy profile fails closed before any request except status', () => {
  for (const status of [null, {}, { ...profile, configured: false }, { ...active, profile: 'legacy' }, { ...active, profile: 'invalid' }]) {
    assert.equal(connected(status), false);
    assert.ok(allowMailRequest(status, routes.email.integration));
    assert.ok(!allowMailRequest(status, routes.email.sendDirect, 'POST'));
    assert.ok(!allowMailRequest(status, routes.mailList.cmsList));
    assert.ok(!allowMailRequest(status, domainResource(historical, 'settings')));
  }
});

test('read profiles can preview but cannot send, mutate campaigns, grant consent or remove mail', () => {
  assert.ok(allowMailRequest(profile, routes.email.previewDirect, 'POST'));
  for (const url of [routes.email.sendDirect, routes.email.campaignSchedule('id'), routes.email.cronListRun('id'),
    routes.mailList.cmsSuppressionRelease, routes.inbox.cmsDelete, routes.emailTemplates.cmsDetail('reset')]) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.ok(!allowMailRequest(profile, url, method));
  }
  assert.ok(!canWriteMail({ ...active, readOnly: true }, 'direct'));
  assert.ok(allowMailRequest(active, routes.email.sendDirect, 'POST'));
  assert.ok(allowMailRequest(active, routes.mailList.cmsSuppressions, 'POST'));
  assert.ok(allowMailRequest(active, routes.emailTemplates.cmsDetail('reset'), 'PUT'));
  assert.ok(!allowMailRequest(active, routes.email.cronListRun('id'), 'POST'));
  assert.ok(!allowMailRequest(active, routes.email.campaignSchedule('id'), 'POST'));
  assert.ok(!allowMailRequest(active, domainResource(historical, 'settings'), 'PATCH'));
  const manager = { ...active, writable: { campaigns: true, templates: true } };
  assert.ok(!allowMailRequest(manager, routes.email.campaignSend('id'), 'POST'));
  assert.ok(!allowMailRequest(manager, routes.email.campaignRestart('id'), 'POST'));
  assert.ok(!allowMailRequest(manager, routes.email.templateTestSend('id'), 'POST'));
  const drafts = { ...manager, campaignPreparation: true };
  for (const family of ['campaigns', 'templates']) {
    const root = routes.email[family];
    const item = root + '/aaaaaaaaaaaaaaaaaaaaaaaa';
    assert.ok(allowMailRequest(drafts, root, 'POST'));
    assert.ok(allowMailRequest(drafts, item, 'PATCH'));
    assert.ok(allowMailRequest(drafts, item + '/preview', 'POST'));
    assert.ok(!allowMailRequest(drafts, item, 'DELETE'));
    for (const op of ['schedule', 'continue', 'resume', 'restart', 'test-send', 'send', 'recurrence', 'pause']) {
      assert.ok(!allowMailRequest(drafts, item + '/' + op, 'POST'));
      assert.ok(!allowMailRequest(drafts, item + '/' + op, 'PATCH'));
    }
  }
});

test('domain and resource selection is bounded, including URL traversal', () => {
  assert.equal(flowDomain(profile, sectionFlow('/cms/email/inbox')), historical);
  assert.equal(flowDomain(profile, sectionFlow('/cms/email/campaigns/sample')), historical);
  assert.equal(flowDomain(profile, sectionFlow('/cms/email/compose')), 'mutiba.com');
  assert.equal(domainResource(historical, 'jobs/ab'), '/mail/domains/tinten.ai/jobs/ab');
  assert.equal(domainResource(historical, 'inbox/ab/attachments/0'), '/mail/domains/tinten.ai/inbox/ab/attachments/0');
  assert.ok(!allowMailRequest(profile, domainResource('tinnten.com', 'settings')));
  assert.throws(() => domainResource('chorono.com', 'settings'));
  for (const id of ['..', '../campaigns', '/inbox', '%2f', '?user=other', 'https://evil.example']) {
    assert.throws(() => routes.email.channel(id));
    assert.throws(() => domainResource(historical, id));
  }
});

test('queued and unknown jobs never masquerade as successful deliveries', () => {
  assert.match(jobMessage({ state: 'queued' }), /sıraya/);
  assert.match(jobMessage({ state: 'processing' }), /işleniyor/);
  assert.match(jobMessage({ state: 'review' }), /tekrar göndermeyin/);
  assert.match(jobMessage(null), /doğrulanamadı/);
  assert.match(jobMessage({ state: 'completed', result: { sent: 2 } }), /2 gönderildi/);
});
