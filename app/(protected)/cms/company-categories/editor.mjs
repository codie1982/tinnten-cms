import { validateGroup } from '../../../../contracts/companyFeatures.generated.mjs';

export const scopeNames = {
  company: 'Firma',
  branch: 'Şube (ileride)',
  shared: 'Ortak',
  product: 'Ürün',
};
export const inputNames = {
  text: 'Kısa metin',
  longText: 'Uzun metin',
  boolean: 'Var / yok',
  number: 'Sayı',
  integer: 'Tam sayı',
  decimal: 'Ondalıklı sayı',
  rating: 'Puan',
  select: 'Tek seçim',
  multiselect: 'Çoklu seçim',
  date: 'Tarih',
  time: 'Saat',
  dateRange: 'Tarih aralığı',
  color: 'Renk',
  media: 'Medya',
  url: 'Bağlantı',
};
export const states = {
  draft: 'Taslak',
  published: 'Yayında',
  archived: 'Arşiv',
};
export const numbered = (type) =>
  ['integer', 'decimal', 'number', 'rating'].includes(type);
export const choices = (type) => ['select', 'multiselect'].includes(type);
export const keyFrom = (label) =>
  label
    .toLocaleLowerCase('tr')
    .replaceAll('ı', 'i')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 96)
    .replace(/^-+|-+$/g, '');
export const id = () => crypto.randomUUID();
export function reorder(rows, index, delta) {
  const result = [...rows];
  const target = index + delta;
  if (target < 0 || target >= rows.length) return rows;
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}
export function typeChange(field, input) {
  const result = { ...field, input };
  if (!choices(input)) delete result.options;
  else result.options ??= [{ id: id(), label: '' }];
  if (!numbered(input))
    for (const key of ['min', 'max', 'unit']) delete result[key];
  if (input === 'rating') {
    result.min ??= 1;
    result.max ??= 5;
  }
  return result;
}
export function newContent(kind) {
  return kind === 'category'
    ? { label: '', icon: 'Building2', groups: [] }
    : { label: '', icon: 'Layers', fields: [] };
}
export function validateDraft(kind, content) {
  if (!content.label?.trim()) throw Error('Ad girin.');
  if (kind === 'group') {
    validateGroup(content);
    if (
      new Set(content.fields.map((f) => f.code)).size !== content.fields.length
    )
      throw Error('Alan kodları aynı olamaz.');
  }
  return content;
}
export function groupPermission(data, name, enabled) {
  return {
    ...data,
    [name]: enabled,
    fields: data.fields.map((f) => (!enabled ? { ...f, [name]: false } : f)),
  };
}
