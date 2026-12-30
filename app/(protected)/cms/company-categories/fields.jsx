import { useState } from 'react';
import { inputs, scopes } from '@/contracts/companyFeatures.generated.mjs';
import {
  Accessibility,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  Car,
  ClipboardList,
  Cpu,
  Dumbbell,
  GraduationCap,
  Heart,
  Home,
  Info,
  Languages,
  Layers,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  choices,
  groupPermission,
  id,
  inputNames,
  keyFrom,
  numbered,
  reorder,
  scopeNames,
  typeChange,
} from './editor.mjs';

const icons = {
  Building2,
  Layers,
  Accessibility,
  BookOpen,
  Car,
  ClipboardList,
  Cpu,
  Dumbbell,
  GraduationCap,
  Heart,
  Home,
  Info,
  MapPin,
  Package,
  ShoppingBag,
  Star,
  Tag,
  Utensils,
};
export function Icon({ name, className = 'size-5' }) {
  const Glyph = Object.hasOwn(icons, name) ? icons[name] : Layers;
  return <Glyph className={className} aria-hidden="true" />;
}
export const selectStyle =
  'h-9 w-full rounded-lg border border-input bg-background px-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring';
export function Label({ title, children }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium">
      {title}
      {children}
    </label>
  );
}
export function Action({ label, onClick, disabled, children }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
function Move({ rows, index, setRows }) {
  return (
    <div className="flex shrink-0">
      <Action
        label="Yukarı taşı"
        disabled={!index}
        onClick={() => setRows(reorder(rows, index, -1))}
      >
        <ArrowUp className="size-4" />
      </Action>
      <Action
        label="Aşağı taşı"
        disabled={index === rows.length - 1}
        onClick={() => setRows(reorder(rows, index, 1))}
      >
        <ArrowDown className="size-4" />
      </Action>
      <Action
        label="Kaldır"
        onClick={() => setRows(rows.filter((_, i) => index !== i))}
      >
        <Trash2 className="size-4 text-destructive" />
      </Action>
    </div>
  );
}
const langs = {
  en: 'İngilizce',
  de: 'Almanca',
  ar: 'Arapça',
  fr: 'Fransızca',
  es: 'İspanyolca',
  ru: 'Rusça',
  it: 'İtalyanca',
  el: 'Yunanca',
  nl: 'Felemenkçe',
  tr: 'Türkçe',
};
function LanguagesEditor({ item, update }) {
  const translations = item.translations ?? {};
  const [language, setLanguage] = useState('en');
  const [text, setText] = useState('');
  const names = Object.keys(translations);
  const remove = (lang) => {
    const result = { ...translations };
    delete result[lang];
    update({ translations: Object.keys(result).length ? result : undefined });
  };
  return (
    <details className="text-sm">
      <summary className="cursor-pointer list-none text-primary">
        <Languages className="mr-1 inline size-4" /> Ad çevirileri (
        {names.length})
      </summary>
      <div className="mt-2 space-y-2">
        {names.map((lang) => (
          <div key={lang} className="flex items-center gap-2">
            <span className="w-24 truncate">{langs[lang] || lang}</span>
            <Input
              aria-label={lang + ' çevirisi'}
              maxLength={160}
              value={translations[lang]}
              onChange={(e) =>
                update({
                  translations: { ...translations, [lang]: e.target.value },
                })
              }
            />
            <Action label="Çeviriyi kaldır" onClick={() => remove(lang)}>
              <Trash2 className="size-4" />
            </Action>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Çeviri dili"
            className={selectStyle + ' max-w-32'}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {Object.entries(langs).map(([lang, name]) => (
              <option value={lang} key={lang}>
                {name}
              </option>
            ))}
          </select>
          <Input
            className="min-w-24 flex-1"
            placeholder="Çevrilmiş ad"
            aria-label="Çevrilmiş ad"
            value={text}
            maxLength={160}
            onChange={(e) => setText(e.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            disabled={names.includes(language) || !text.trim()}
            onClick={() => {
              update({
                translations: { ...translations, [language]: text.trim() },
              });
              setText('');
            }}
          >
            Çeviri ekle
          </Button>
        </div>
      </div>
    </details>
  );
}
export function Metadata({ item, update, title, category = false }) {
  const note = category ? 'subtitle' : 'help';
  return (
    <div className="space-y-3">
      <Label title={title}>
        <Input
          maxLength={160}
          value={item.label}
          onChange={(e) => update({ label: e.target.value })}
        />
      </Label>
      <Label title={category ? 'Alt başlık' : 'Açıklama'}>
        <Input
          value={item[note] ?? ''}
          maxLength={category ? 500 : 1200}
          onChange={(e) => update({ [note]: e.target.value || undefined })}
        />
      </Label>
      <div>
        <span className="text-sm font-medium">Simge</span>
        <div className="mt-1 flex flex-wrap gap-1">
          {Object.keys(icons).map((name) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={item.icon === name}
              onClick={() =>
                update({ icon: item.icon === name ? undefined : name })
              }
              className="rounded-md border border-transparent p-2 text-muted-foreground hover:bg-muted aria-pressed:border-primary/30 aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              <Icon name={name} className="size-4" />
            </button>
          ))}
        </div>
      </div>
      <LanguagesEditor item={item} update={update} />
    </div>
  );
}

const permissionNames = {
  visible: 'Müşteriye göster',
  assistant: 'Asistanla paylaş',
  searchable: 'Filtrelemede kullan',
};
export function Policies({ data, parent, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {Object.entries(permissionNames).map(([key, name]) => (
        <label
          key={key}
          className="flex items-center gap-2 has-[:disabled]:opacity-50"
        >
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={!!data[key]}
            disabled={!!parent && !parent[key]}
            onChange={(e) =>
              onChange(
                parent
                  ? { ...data, [key]: e.target.checked }
                  : groupPermission(data, key, e.target.checked),
              )
            }
          />
          {name}
        </label>
      ))}
    </div>
  );
}
function Options({ field, update }) {
  const rows = field.options;
  const setRows = (options) => update({ options });
  return (
    <div className="space-y-2">
      {rows.map((item, index) => {
        const edit = (patch) =>
          setRows(rows.map((x) => (x.id === item.id ? { ...x, ...patch } : x)));
        return (
          <div className="space-y-1 rounded-lg bg-muted/40 p-2" key={item.id}>
            <div className="flex items-center gap-1">
              <Input
                aria-label={'Seçenek ' + (index + 1)}
                placeholder={'Seçenek ' + (index + 1)}
                value={item.label}
                onChange={(e) => edit({ label: e.target.value })}
              />
              <Move rows={rows} index={index} setRows={setRows} />
            </div>
            <LanguagesEditor item={item} update={edit} />
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setRows([...rows, { id: id(), label: '' }])}
      >
        <Plus className="size-4" />
        Seçenek ekle
      </Button>
    </div>
  );
}
export function Fields({ data, setData }) {
  const rows = data.fields;
  const setRows = (fields) =>
    setData({ ...data, fields: fields.map((f, order) => ({ ...f, order })) });
  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg bg-muted/50 p-3">
        <h3 className="text-sm font-medium">Grup izinleri</h3>
        <Policies data={data} onChange={setData} />
        <p className="text-xs text-muted-foreground">
          Grup izinlerini açtıktan sonra paylaşılacak alanları tek tek seçin.
        </p>
      </div>
      {rows.map((field, index) => {
        const replace = (next) =>
          setRows(rows.map((x) => (x.id === field.id ? next : x)));
        const update = (patch) => replace({ ...field, ...patch });
        return (
          <div key={field.id} className="rounded-lg border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold">Alan {index + 1}</h4>
              <Move rows={rows} index={index} setRows={setRows} />
            </div>
            <Metadata
              title="Alan adı"
              item={field}
              update={(patch) => {
                if (
                  patch.label !== undefined &&
                  (!field.code || field.code === keyFrom(field.label))
                )
                  patch.code = keyFrom(patch.label);
                update(patch);
              }}
            />
            <div className="my-3 grid gap-3 sm:grid-cols-3">
              <Label title="Alan kodu">
                <Input
                  value={field.code}
                  maxLength={96}
                  onChange={(e) => update({ code: e.target.value })}
                />
              </Label>
              <Label title="Alan tipi">
                <select
                  className={selectStyle}
                  aria-label="Alan tipi"
                  value={field.input}
                  onChange={(e) => replace(typeChange(field, e.target.value))}
                >
                  {inputs.map((v) => (
                    <option key={v} value={v}>
                      {inputNames[v]}
                    </option>
                  ))}
                </select>
              </Label>
              <Label title="Kapsam">
                <select
                  className={selectStyle}
                  aria-label="Kapsam"
                  value={field.scope}
                  onChange={(e) => update({ scope: e.target.value })}
                >
                  {scopes.map((v) => (
                    <option key={v} value={v}>
                      {scopeNames[v]}
                    </option>
                  ))}
                </select>
              </Label>
            </div>
            {numbered(field.input) && (
              <div className="mb-3 grid grid-cols-3 gap-2">
                {['min', 'max'].map((k) => (
                  <Label key={k} title={k === 'min' ? 'En az' : 'En çok'}>
                    <Input
                      type="number"
                      step="any"
                      value={field[k] ?? ''}
                      onChange={(e) =>
                        update({
                          [k]:
                            e.target.value === ''
                              ? undefined
                              : Number(e.target.value),
                        })
                      }
                    />
                  </Label>
                ))}
                <Label title="Birim">
                  <Input
                    value={field.unit || ''}
                    maxLength={40}
                    onChange={(e) =>
                      update({ unit: e.target.value || undefined })
                    }
                  />
                </Label>
              </div>
            )}
            {choices(field.input) && <Options field={field} update={update} />}
            <div className="mt-3 flex flex-wrap gap-4 border-t pt-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!field.required}
                  onChange={(e) => update({ required: e.target.checked })}
                />
                Zorunlu
              </label>
              <Policies data={field} parent={data} onChange={replace} />
            </div>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={() =>
          setRows([
            ...rows,
            { id: id(), code: '', label: '', input: 'text', scope: 'company' },
          ])
        }
      >
        <Plus className="size-4" />
        Alan ekle
      </Button>
    </div>
  );
}
export function GroupPicker({ rows, groups, setRows }) {
  const [search, setSearch] = useState('');
  const available = groups.filter((g) => g.status === 'published');
  const availableKeys = new Set(available.map((g) => g.key));
  const selected = new Set(rows.map((g) => g.key));
  const remaining = available.filter(
    (g) =>
      !selected.has(g.key) &&
      g.label.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')),
  );
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">Bağlı gruplar ({rows.length})</h3>
      {rows.map(({ key, version }, index) => {
        const versions = available.filter((g) => g.key === key);
        const found = versions.find((g) => g.version === version);
        return (
          <div
            key={key}
            className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm"
          >
            <Icon name={found?.icon} />
            <div className="min-w-24 flex-1 break-words">
              {found?.label || key}
            </div>
            <select
              className={selectStyle + ' max-w-32'}
              aria-label={key + ' sürümü'}
              value={version}
              onChange={(e) =>
                setRows(
                  rows.map((g) =>
                    g.key === key
                      ? { key, version: Number(e.target.value) }
                      : g,
                  ),
                )
              }
            >
              {!found && (
                <option disabled value={version}>
                  v{version} arşivde
                </option>
              )}
              {versions.map((g) => (
                <option key={g.id} value={g.version}>
                  v{g.version}
                </option>
              ))}
            </select>
            <Move rows={rows} index={index} setRows={setRows} />
          </div>
        );
      })}
      <Input
        aria-label="Grup ara"
        placeholder="Yayındaki grupları ara"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="max-h-60 divide-y overflow-auto rounded-lg border">
        {remaining.map((g) => (
          <button
            key={g.id}
            type="button"
            className="flex w-full items-center gap-3 p-3 text-left text-sm hover:bg-muted"
            onClick={() =>
              setRows([...rows, { key: g.key, version: g.version }])
            }
          >
            <Icon name={g.icon} className="size-4" />
            <span className="flex-1">
              {g.label} · v{g.version}
            </span>
            <span className="text-xs text-muted-foreground">
              {g.count} alan
            </span>
            <Plus className="size-4" />
          </button>
        ))}
        {!remaining.length && (
          <p className="px-3 py-4 text-sm text-muted-foreground">
            {availableKeys.size
              ? 'Eklenecek başka grup bulunamadı.'
              : 'Önce Özellik Grupları bölümünden bir grup yayımlayın.'}
          </p>
        )}
      </div>
    </div>
  );
}
