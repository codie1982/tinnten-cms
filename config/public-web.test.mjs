import assert from 'node:assert/strict';
import test from 'node:test';

const mutibaSender = '"Mutiba" <no-reply@mutiba.com>';
const legacySender = '"Mutiba" <no-reply@tinten.ai>';
const variableNames = ['NEXT_PUBLIC_SITE_URL', 'NEXT_PUBLIC_MAIL_FROM', 'NEXT_PUBLIC_DIRECT_MAIL_SENDERS'];

async function loadConfig(scenario, env) {
  const originalValues = variableNames.map((key) => process.env[key]);
  const setValue = (key, value) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  try {
    for (const key of variableNames) setValue(key, env[key]);
    return await import(`./public-web.js?${scenario}`);
  } finally {
    variableNames.forEach((key, index) => setValue(key, originalValues[index]));
  }
}

test('verified sender defaults to Mutiba on a legacy site preview and retains the old mailbox', async () => {
  const config = await loadConfig('legacy-preview', { NEXT_PUBLIC_SITE_URL: 'https://tinten.ai' });

  assert.equal(config.PUBLIC_SITE_ORIGIN, 'https://tinten.ai');
  assert.equal(config.DEFAULT_MAIL_FROM, mutibaSender);
  assert.deepEqual(config.DIRECT_MAIL_SENDERS, [mutibaSender, legacySender]);
  assert.equal(config.findConfiguredMailSender('NO-REPLY@TINTEN.AI'), legacySender);
  assert.equal(config.findConfiguredMailSender('no-reply@mutiba.com'), mutibaSender);
  assert.equal(config.findConfiguredMailSender('test@example.com'), undefined);
});

test('configured sender format remains selected and inbox addresses match configured channels', async () => {
  const primary = '"Mutiba" <mail@example.com>';
  const legacy = '"TintenAI" <no-reply@tinten.ai>';
  const support = '"Destek" <support@tinten.ai>';
  const config = await loadConfig('configured-senders', {
    NEXT_PUBLIC_MAIL_FROM: primary,
    NEXT_PUBLIC_DIRECT_MAIL_SENDERS: `${support}, ${legacy}, ${primary}`,
  });

  assert.equal(config.DEFAULT_MAIL_FROM, primary);
  assert.deepEqual(config.DIRECT_MAIL_SENDERS, [primary, support, legacy]);
  assert.equal(config.findConfiguredMailSender(legacy), legacy);
  assert.equal(config.findConfiguredMailSender(' SUPPORT@TINTEN.AI '), support);
  assert.equal(config.findConfiguredMailSender('"Incoming display name" <Support@tinten.ai>'), support);
});
