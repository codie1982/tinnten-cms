import assert from 'node:assert/strict';
import test from 'node:test';
import {
  inputs,
  scopes,
} from '../../../../contracts/companyFeatures.generated.mjs';
import {
  choices,
  groupPermission,
  inputNames,
  keyFrom,
  reorder,
  scopeNames,
  typeChange,
  validateDraft,
} from './editor.mjs';

const field = {
  id: 'permanent',
  code: 'size',
  label: 'Ölçü',
  scope: 'product',
  input: 'text',
};
const group = { label: 'Ölçüler', fields: [field] };
test('Turkish names generate editable portable keys', () => {
  assert.equal(keyFrom(' İŞ & Eğitim Şubesi '), 'is-egitim-subesi');
  assert.equal(keyFrom('Çığ Işık'), 'cig-isik');
});
test('every supported type and scope can be previewed and validated', () => {
  for (const input of inputs) {
    assert.ok(inputNames[input]);
    for (const scope of scopes) {
      assert.ok(scopeNames[scope]);
      const entry = typeChange({ ...field, scope }, input);
      if (choices(input)) entry.options[0].label = 'Orta';
      assert.equal(
        validateDraft('group', { ...group, fields: [entry] }).fields[0].id,
        field.id,
      );
    }
  }
});
test('changing input type preserves the field id and removes stale range and choices', () => {
  const scale = typeChange(field, 'rating');
  assert.deepEqual([scale.min, scale.max], [1, 5]);
  const option = typeChange({ ...scale, unit: 'kg' }, 'select');
  assert.equal(option.unit, undefined);
  assert.deepEqual(typeChange(option, 'text'), field);
});
test('sharing revocation also restricts children and cannot be reversed implicitly', () => {
  const shared = {
    ...group,
    assistant: true,
    fields: [{ ...field, assistant: true }],
  };
  const next = groupPermission(shared, 'assistant', false);
  assert.equal(next.fields[0].assistant, false);
  assert.equal(
    groupPermission(next, 'assistant', true).fields[0].assistant,
    false,
  );
  assert.throws(() => validateDraft('group', { ...shared, assistant: false }));
  assert.throws(() =>
    validateDraft('group', {
      ...group,
      fields: [field, { ...field, id: 'x' }],
    }),
  );
});
test('reordering retains exact pinned versions and leaves the source alone', () => {
  const input = [
    { key: 'a', version: 1 },
    { key: 'b', version: 2 },
  ];
  assert.deepEqual(reorder(input, 1, -1), [input[1], input[0]]);
  assert.equal(input[0].key, 'a');
});
