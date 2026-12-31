import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversationCredits, formatCredits } from './credit.js';

test('preserves exact settled mixed and zero debits', () => {
  assert.equal(conversationCredits({ debited: '3.045', totalCost: 0.03 }), '3,045');
  assert.equal(conversationCredits({ debited: '0', totalCost: 0.005 }), '0');
  assert.equal(formatCredits(0.000015), '0,000015');
});

test('legacy estimates use the configured rate and label unknown amounts', () => {
  assert.equal(conversationCredits({ calls: 1, totalCost: 0.1, nativeCredits: 0.045 }, 50), '≈ 5,045');
  assert.equal(conversationCredits({ calls: 1, totalCost: 0 }), '—');
  assert.equal(conversationCredits({}), '—');
});
