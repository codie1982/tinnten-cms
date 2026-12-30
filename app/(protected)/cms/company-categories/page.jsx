'use client';

import { useState } from 'react';
import {
  useCompanyTemplatesQuery,
  useLazyTemplatePreviewQuery,
  useSaveTemplateMutation,
} from '@/redux/services/companyTemplatesApi';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  FolderTree,
  GitBranch,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { CMS_ROLES } from '@/lib/roles';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageHeader } from '@/components/layout/page-header';
import {
  inputNames,
  keyFrom,
  newContent,
  scopeNames,
  states,
  validateDraft,
} from './editor.mjs';
import {
  Fields,
  GroupPicker,
  Icon,
  Label,
  Metadata,
  selectStyle,
} from './fields';

const tabs = [
  ['category', 'Firma Kategorileri', FolderTree],
  ['group', 'Özellik Grupları', Layers],
];
const message = (e) =>
  e?.normalizedMessage || e?.message || 'İşlem tamamlanamadı.';
function Status({ value }) {
  const colors = {
    draft: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    published: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    archived: 'bg-muted text-muted-foreground',
  };
  return (
    <span
      className={
        'rounded-full px-2.5 py-1 text-xs font-medium ' + colors[value]
      }
    >
      {states[value]}
    </span>
  );
}
function Usage({ record }) {
  if (!record?.dependencies?.length) return null;
  return (
    <aside className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
      <h3 className="mb-1 font-semibold">Bağlı firma kategorileri</h3>
      {record.dependencies.map((c) => (
        <div key={c.id} className="flex flex-wrap justify-between gap-1 py-1">
          <span>
            {c.label} · v{c.version} · {states[c.status]}
          </span>
          <span>Grup v{c.groupVersion}</span>
        </div>
      ))}
      <p className="mt-1 text-xs text-muted-foreground">
        Yeni grup sürümünü kullanmak için ilgili kategorinin taslağındaki sürümü
        değiştirin. Mevcut firma kopyaları korunur.
      </p>
    </aside>
  );
}
function Preview({ data, category }) {
  const [locale, setLocale] = useState('');
  const groups = category ? data.groups : [data];
  const translated = (item) => item.translations?.[locale] || item.label;
  const languages = new Set(
    [
      data.content,
      ...groups.flatMap((g) => [
        g.content,
        ...g.content.fields.flatMap((f) => [f, ...(f.options || [])]),
      ]),
    ].flatMap((x) => Object.keys(x.translations || {})),
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <Icon name={data.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{translated(data)}</h3>
          <p className="break-words text-sm text-muted-foreground">
            {data.subtitle}
          </p>
        </div>
        {!!languages.size && (
          <select
            aria-label="Önizleme dili"
            className={selectStyle + ' max-w-36'}
            value={locale}
            onChange={(e) => setLocale(e.target.value)}
          >
            <option value="">Varsayılan dil</option>
            {[...languages].map((lang) => (
              <option key={lang} value={lang}>
                {lang.toUpperCase()}
              </option>
            ))}
          </select>
        )}
      </div>
      <Usage record={data} />
      {data.issues.map((text) => (
        <p key={text} className="text-sm text-destructive">
          {text}
        </p>
      ))}
      {groups.map((group) => (
        <div key={group.id} className="divide-y rounded-xl border">
          {category && (
            <h4 className="flex items-center gap-2 bg-muted/40 p-3 text-sm font-semibold">
              <Icon name={group.icon} className="size-4" />
              {translated(group)}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                v{group.version}
              </span>
            </h4>
          )}
          {group.content.fields.map((f) => (
            <div key={f.id} className="space-y-1 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                {f.icon && <Icon name={f.icon} className="size-4" />}
                <strong className="flex-1 break-words">
                  {translated(f)}
                  {f.required ? ' *' : ''}
                </strong>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs">
                  {scopeNames[f.scope]}
                </span>
              </div>
              <div className="text-muted-foreground">
                {[
                  inputNames[f.input],
                  f.min != null && 'En az ' + f.min,
                  f.max != null && 'En çok ' + f.max,
                  f.unit,
                  f.options?.map(translated).join(', '),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              {f.help && <p>{f.help}</p>}
              <p className="text-xs text-muted-foreground">
                {[
                  f.visible && 'Müşteri',
                  f.assistant && 'Asistan',
                  f.searchable && 'Filtre',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Paylaşım kapalı'}
              </p>
            </div>
          ))}
        </div>
      ))}
      {!groups.length && (
        <p className="text-sm">Bu kategoride henüz özellik grubu yok.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Burada yalnızca alan tanımları gösterilir. Değerleri firma belirler.
      </p>
    </div>
  );
}

function Library() {
  const [kind, setKind] = useState('category');
  const category = kind === 'category';
  const [filter, setFilter] = useState('current');
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');
  const categories = useCompanyTemplatesQuery('category');
  const groups = useCompanyTemplatesQuery('group');
  const [getPreview, previewState] = useLazyTemplatePreviewQuery();
  const [save, saveState] = useSaveTemplateMutation();
  const busy = saveState.isLoading || previewState.isFetching;
  const source = category ? categories : groups;
  const rows = source.data || [];
  const latest = new Map();
  for (const row of rows)
    latest.set(row.key, Math.max(latest.get(row.key) || 0, row.version));
  const matches = rows.filter(
    (row) =>
      (filter === 'current'
        ? row.status !== 'archived'
        : filter === 'all' || row.status === filter) &&
      [
        row.label,
        row.key,
        row.subtitle,
        ...Object.values(row.translations || {}),
      ]
        .join(' ')
        .toLocaleLowerCase('tr')
        .includes(search.trim().toLocaleLowerCase('tr')),
  );
  const { record, mode, content, key } = panel || {};
  const isNew = mode === 'create',
    editing = isNew || mode === 'edit';
  const canVersion =
    record &&
    record.status !== 'draft' &&
    record.version === latest.get(record.key);
  const blocked = record?.dependencies?.some(
    (d) => d.groupVersion === record.version && d.status === 'published',
  );
  const close = () => {
    if (busy) return;
    if (
      panel?.dirty &&
      !window.confirm('Kaydedilmemiş değişikliklerden vazgeçilsin mi?')
    )
      return;
    setPanel(null);
    setError('');
  };
  function update(data) {
    const generated = isNew && (!key || key === keyFrom(content.label));
    setPanel({
      ...panel,
      content: data,
      dirty: true,
      key: generated ? keyFrom(data.label) : key,
    });
    setError('');
  }
  async function open(row, view = 'preview') {
    setError('');
    try {
      const entry = await getPreview({ kind, id: row.id }).unwrap();
      setPanel({
        record: entry,
        key: entry.key,
        content: entry.content,
        mode: view === 'edit' && entry.status !== 'draft' ? 'preview' : view,
      });
    } catch (e) {
      toast.error(message(e));
    }
  }
  async function submit(action) {
    setError('');
    try {
      const body = isNew ? { key: key.trim() } : { revision: record.revision };
      if (editing) {
        if (isNew && !/^[a-z0-9][a-z0-9_-]{0,95}$/.test(body.key))
          throw Error(
            'Anahtarda küçük Latin harfleri, rakam, alt çizgi ve tire kullanın.',
          );
        body.content = validateDraft(kind, JSON.parse(JSON.stringify(content)));
      }
      if (action === 'publish') body.preview = record.preview;
      const saved = await save({ kind, id: record?.id, action, body }).unwrap();
      setPanel(null);
      toast.success(
        {
          create: 'Taslak oluşturuldu.',
          edit: 'Taslak kaydedildi.',
          version: 'Yeni sürüm taslak olarak açıldı.',
          publish: 'Şablon yayımlandı.',
          archive: 'Sürüm arşivlendi.',
        }[action],
      );
      if (editing || action === 'version')
        await open(saved, action === 'version' ? 'edit' : 'preview');
    } catch (e) {
      setError(message(e));
    }
  }
  const title = category ? 'kategori' : 'grup';
  return (
    <>
      <Toaster position="top-right" />
      <PageHeader
        section="Firmalar"
        title="Firma Kategorileri"
        description="Faaliyetleri tanımlayın ve aynı özellik grubunu birden fazla kategoride kullanın."
        actions={
          <Button
            disabled={busy}
            onClick={() => {
              setError('');
              setPanel({ key: '', content: newContent(kind), mode: 'create' });
            }}
          >
            <Plus className="size-4" />
            {category ? 'Yeni kategori' : 'Yeni grup'}
          </Button>
        }
      />
      <nav
        className="mb-5 flex flex-wrap gap-4 border-b"
        aria-label="Şablon türü"
      >
        {tabs.map(([k, name, Glyph]) => (
          <button
            key={k}
            type="button"
            disabled={busy}
            aria-pressed={kind === k}
            className="flex items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-sm font-medium text-muted-foreground aria-pressed:border-primary aria-pressed:text-primary"
            onClick={() => {
              setKind(k);
              setSearch('');
              setFilter('current');
            }}
          >
            <Glyph className="size-4" />
            {name}
          </button>
        ))}
      </nav>
      <div className="rounded-xl border bg-card shadow-xs">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative min-w-40 flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Şablon ara"
              placeholder="Ad veya anahtarla ara"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Durum"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={selectStyle + ' max-w-48'}
          >
            <option value="current">Taslak ve yayında</option>
            <option value="all">Tüm sürümler</option>
            {Object.entries(states).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        {source.isLoading ? (
          <div className="p-8 text-sm">Yükleniyor…</div>
        ) : source.isError ? (
          <div role="alert" className="p-6 text-sm">
            {message(source.error)}{' '}
            <Button variant="outline" onClick={source.refetch}>
              Yeniden dene
            </Button>
          </div>
        ) : !matches.length ? (
          <div className="space-y-2 p-12 text-center">
            <Layers className="mx-auto size-8 text-muted-foreground" />
            <h3 className="font-semibold">
              {rows.length ? 'Eşleşen kayıt yok' : 'Henüz ' + title + ' yok'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {rows.length
                ? 'Aramayı veya durum filtresini değiştirin.'
                : category
                  ? 'Önce ortak alanları Özellik Grupları bölümünde tanımlayabilirsiniz.'
                  : 'Alanları ve hangi bilgilerin paylaşılacağını belirleyin.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {matches.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted/30"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon name={row.icon} />
                </span>
                <div className="min-w-40 flex-1">
                  <button
                    type="button"
                    onClick={() => open(row)}
                    disabled={busy}
                    className="text-left text-sm font-semibold hover:text-primary [overflow-wrap:anywhere]"
                  >
                    {row.label}
                  </button>
                  <div className="truncate text-xs text-muted-foreground">
                    {row.key} · v{row.version} · {row.count}{' '}
                    {category ? 'grup' : 'alan'}
                  </div>
                </div>
                <Status value={row.status} />
                <div className="flex flex-wrap gap-2 sm:min-w-64 sm:justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => open(row)}
                  >
                    <Eye className="size-4" />
                    Önizle
                  </Button>
                  {row.status === 'draft' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => open(row, 'edit')}
                    >
                      <Pencil className="size-4" />
                      Düzenle
                    </Button>
                  ) : (
                    row.version === latest.get(row.key) && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => open(row, 'version')}
                      >
                        <GitBranch className="size-4" />
                        Yeni sürüm
                      </Button>
                    )
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {panel && (
        <Dialog
          open
          onOpenChange={(value) => {
            if (!value) close();
          }}
        >
          <DialogContent className="max-h-[94dvh] w-[96vw] max-w-3xl overflow-hidden rounded-xl p-0">
            <header className="space-y-1 border-b px-5 py-4 pr-12">
              <DialogTitle>
                {isNew
                  ? 'Yeni ' + title
                  : {
                      edit: 'Taslağı düzenle',
                      version: 'Yeni sürüm oluştur',
                      preview: 'Önizleme',
                      archive: 'Sürümü arşivle',
                    }[mode]}
              </DialogTitle>
              <DialogDescription className="break-words">
                {record
                  ? record.key +
                    ' · v' +
                    record.version +
                    ' · ' +
                    states[record.status]
                  : 'Taslağı kaydedin ve yayımlamadan önce önizleyin.'}
              </DialogDescription>
            </header>
            <div className="min-h-0 space-y-5 overflow-y-auto p-5" key={mode}>
              {editing ? (
                <>
                  <Usage record={record} />
                  <Metadata
                    title={category ? 'Kategori adı' : 'Grup adı'}
                    category={category}
                    item={content}
                    update={(patch) => update({ ...content, ...patch })}
                  />
                  {isNew && (
                    <Label title="Kalıcı anahtar">
                      <Input
                        maxLength={96}
                        value={key}
                        onChange={(e) =>
                          setPanel({
                            ...panel,
                            key: e.target.value,
                            dirty: true,
                          })
                        }
                      />
                    </Label>
                  )}
                  {category ? (
                    groups.isError ? (
                      <p role="alert">Gruplar yüklenemedi.</p>
                    ) : (
                      <GroupPicker
                        groups={groups.data || []}
                        rows={content.groups}
                        setRows={(links) =>
                          update({ ...content, groups: links })
                        }
                      />
                    )
                  ) : (
                    <Fields data={content} setData={update} />
                  )}
                </>
              ) : mode === 'preview' ? (
                <Preview data={record} category={category} />
              ) : (
                <>
                  <Usage record={record} />
                  <p className="text-sm">
                    <strong>
                      {record.label} · v{record.version}
                    </strong>
                  </p>
                  <p className="text-sm">
                    {mode === 'version'
                      ? 'Bu sürümün içeriği yeni bir taslağa kopyalanacak. Yayındaki sürüm korunacak.'
                      : blocked
                        ? 'Bu sürüm yayındaki kategorilere bağlı. Önce kategorileri güncelleyin.'
                        : 'Bu sürüm yeni seçimlere kapatılacak. Firmaların mevcut kopyaları korunacak.'}
                  </p>
                </>
              )}
            </div>
            {error && (
              <div
                className="border-t px-5 py-2 text-sm text-destructive"
                role="alert"
              >
                {error}
              </div>
            )}
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-4">
              {busy && (
                <Loader2
                  aria-label="İşleniyor"
                  className="size-4 animate-spin"
                />
              )}
              {mode === 'preview' && record.status !== 'archived' && (
                <Button
                  className="mr-auto text-destructive"
                  disabled={busy}
                  variant="ghost"
                  onClick={() => setPanel({ ...panel, mode: 'archive' })}
                >
                  <Archive className="size-4" />
                  Arşivle
                </Button>
              )}
              <Button variant="outline" onClick={close} disabled={busy}>
                {mode === 'preview' ? 'Kapat' : 'Vazgeç'}
              </Button>
              {editing && (
                <Button
                  disabled={busy || (category && groups.isError)}
                  onClick={() => submit(mode)}
                >
                  Taslağı kaydet
                  <ArrowRight className="size-4" />
                </Button>
              )}
              {mode === 'version' && (
                <Button onClick={() => submit(mode)} disabled={busy}>
                  Taslak oluştur
                </Button>
              )}
              {mode === 'archive' && (
                <Button
                  variant="destructive"
                  onClick={() => submit(mode)}
                  disabled={busy || blocked}
                >
                  Arşivlemeyi onayla
                </Button>
              )}
              {mode === 'preview' && canVersion && (
                <Button
                  onClick={() => setPanel({ ...panel, mode: 'version' })}
                  disabled={busy}
                >
                  Yeni sürüm
                </Button>
              )}
              {mode === 'preview' && record.status === 'draft' && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setPanel({ ...panel, mode: 'edit' })}
                    disabled={busy}
                  >
                    <ArrowLeft className="size-4" />
                    Düzenle
                  </Button>
                  <Button
                    disabled={busy || !!record.issues.length}
                    onClick={() => submit('publish')}
                  >
                    <Check className="size-4" />
                    Yayımla
                  </Button>
                </>
              )}
            </footer>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export default function Page() {
  return (
    <RoleGuard allowedRoles={[CMS_ROLES.ADMIN]}>
      <Library />
    </RoleGuard>
  );
}
