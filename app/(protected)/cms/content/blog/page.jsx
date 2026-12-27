'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Bold, Heading2, Link2, List, PenLine, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { RoleGuard } from '@/components/auth/role-guard';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CMS_ROLES } from '@/lib/roles';
import {
  useGetBlogPostsQuery, useLazyGetBlogPostQuery, useSaveBlogPostMutation, useDeleteBlogDraftMutation,
} from '@/redux/services/blogApi';

const empty = { title: '', slug: '', summary: '', body: '', status: 'draft' };
const tools = [
  [Heading2, 'Ara başlık', '## ', ''],
  [Bold, 'Kalın', '**', '**'],
  [List, 'Liste', '- ', ''],
  [Link2, 'Bağlantı', '[', '](https://)'],
];

function Editor({ initial, close }) {
  const [post, setPost] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [save, { isLoading, error }] = useSaveBlogPostMutation();
  const bodyRef = useRef(null);
  const published = initial.status === 'published';
  const dirty = post !== initial;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function field(name) {
    return {
      value: post[name],
      onChange: (event) => setPost({ ...post, [name]: event.target.value }),
    };
  }

  function format(label, before, after) {
    const area = bodyRef.current;
    const { selectionStart: start, selectionEnd: end, value } = area;
    const text = value.slice(start, end) || label;
    const prefix = !after && start && value[start - 1] !== '\n' ? '\n' + before : before;
    setPost({ ...post, body: value.slice(0, start) + prefix + text + after + value.slice(end) });
    area.focus();
    requestAnimationFrame(() => area.setSelectionRange(start + prefix.length, start + prefix.length + text.length));
  }

  async function submit(status) {
    if (published && status === 'draft' && !window.confirm('Yazı yayından kalkacak ve değişiklikler taslağa kaydedilecek. Devam edilsin mi?')) return;
    try {
      await save({ ...post, status }).unwrap();
      toast.success(status === 'draft' ? 'Taslak kaydedildi.' : 'Yazı yayımlandı.');
      close();
    } catch {
      // Keep the text in the editor and display the API error beside the actions.
    }
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" disabled={isLoading} onClick={() => {
        if (!dirty || window.confirm('Kaydedilmemiş değişiklikler silinsin mi?')) close();
      }}><ArrowLeft className="size-4" /> Yazılara dön</Button>
      <Card>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-semibold">{initial.revision == null ? 'Yeni yazı' : 'Yazıyı düzenle'}</h1>
            <Button variant="outline" onClick={() => setPreview(!preview)}>{preview ? 'Düzenle' : 'Önizle'}</Button>
          </div>
          {preview ? (
            <article className="mx-auto max-w-2xl space-y-5 break-words py-6">
              <h2 className="text-3xl font-bold">{post.title || 'Başlıksız yazı'}</h2>
              <p className="text-lg text-muted-foreground">{post.summary}</p>
              <div className="space-y-4 leading-7 [&_h2]:text-2xl [&_h3]:text-xl [&_a]:underline [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_pre]:overflow-auto">
                <ReactMarkdown skipHtml remarkPlugins={[remarkGfm]}>{post.body}</ReactMarkdown>
              </div>
            </article>
          ) : (
            <fieldset disabled={isLoading} className="min-w-0 space-y-4 text-sm">
              <label className="block space-y-2"><span>Başlık</span>
                <Input {...field('title')} maxLength={180} placeholder="Yazının başlığı" />
              </label>
              {initial.revision == null ? (
                <label className="block space-y-2"><span>Yazı adresi (ilk kayıttan sonra sabit kalır)</span>
                  <Input {...field('slug')} maxLength={120} placeholder="Boş bırakırsanız başlıktan oluşturulur" />
                </label>
              ) : <p className="break-all text-muted-foreground">/tr/blog/{post.slug}</p>}
              <label className="block space-y-2"><span>Kısa özet (isteğe bağlı)</span>
                <textarea {...field('summary')} rows={2} maxLength={400} className="w-full rounded-lg border border-input bg-background p-3" />
              </label>
              <div className="rounded-lg border border-input">
                <div className="flex flex-wrap items-center gap-1 border-b p-2">
                  <label htmlFor="blog-body" className="mr-auto pl-1">Yazı metni · Markdown</label>
                  {tools.map(([Icon, label, before, after]) => (
                    <Button key={label} variant="ghost" size="icon" title={label} aria-label={label}
                      onClick={() => format(label, before, after)}><Icon className="size-4" /></Button>
                  ))}
                </div>
                <textarea id="blog-body" {...field('body')} ref={bodyRef} rows={16} maxLength={100000}
                  className="block w-full rounded-b-lg bg-background p-4 text-base leading-7" placeholder="Yazmaya başlayın…" />
              </div>
            </fieldset>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error.normalizedMessage || 'Yazı kaydedilemedi.'}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" disabled={isLoading || !post.title.trim()} onClick={() => submit('draft')}>
              {published ? 'Yayından kaldır' : 'Taslağı kaydet'}
            </Button>
            <Button disabled={isLoading || !post.title.trim() || !post.body.trim()} onClick={() => submit('published')}>
              {published ? 'Yazıyı güncelle' : 'Yayımla'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Blog() {
  const { data: posts = [], isLoading, error, refetch } = useGetBlogPostsQuery();
  const [load, detail] = useLazyGetBlogPostQuery();
  const [remove, deletion] = useDeleteBlogDraftMutation();
  const [current, setCurrent] = useState(null);
  const busy = detail.isFetching || deletion.isLoading;

  async function edit(slug) {
    try {
      setCurrent(await load(slug).unwrap());
    } catch (err) {
      toast.error(err.normalizedMessage || 'Yazı yüklenemedi.');
    }
  }

  async function discard(post) {
    if (!window.confirm('“' + post.title + '” taslağı kalıcı olarak silinsin mi?')) return;
    try {
      await remove(post).unwrap();
      toast.success('Taslak silindi.');
    } catch (err) {
      toast.error(err.normalizedMessage || 'Taslak silinemedi.');
    }
  }

  if (current) return <Editor initial={current} close={() => setCurrent(null)} />;
  return (
    <>
      <PageHeader section="İçerikler" title="Mutiba Blog"
        actions={<Button disabled={busy} onClick={() => setCurrent(empty)}><Plus className="size-4" /> Yeni yazı</Button>} />
      <Card>
        {isLoading ? <Skeleton className="h-32" /> : error ? (
          <CardContent role="alert">{error.normalizedMessage} <Button variant="outline" onClick={refetch}>Tekrar dene</Button></CardContent>
        ) : !posts.length ? (
          <CardContent className="py-14 text-center text-muted-foreground">Henüz yazı yok. İlk yazınızı “Yeni yazı” ile oluşturun.</CardContent>
        ) : (
          <ul className="divide-y">
            {posts.map(post => (
              <li className="flex items-center gap-3 p-4" key={post.slug}>
                <button disabled={busy} className="min-w-0 flex-1 text-left hover:text-primary" onClick={() => edit(post.slug)}>
                  <span className="block break-words font-medium">{post.title}</span>
                  <span className="text-xs text-muted-foreground">Son düzenleme · {new Date(post.updatedAt).toLocaleDateString('tr-TR')}</span>
                </button>
                {post.status === 'draft' ? <Badge variant="muted">Taslak</Badge> : <Badge variant="success">Yayında</Badge>}
                <Button disabled={busy} size="icon" variant="ghost" aria-label="Düzenle" onClick={() => edit(post.slug)}><PenLine className="size-4" /></Button>
                {post.status === 'draft' && (
                  <Button disabled={busy} size="icon" variant="ghost" aria-label="Taslağı sil" onClick={() => discard(post)}><Trash2 className="size-4" /></Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function BlogPage() {
  return <RoleGuard allowedRoles={[CMS_ROLES.EDITOR]}><Blog /></RoleGuard>;
}
