export const languages = {
  tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', fr: 'Fransızca', es: 'İspanyolca',
  it: 'İtalyanca', el: 'Yunanca', ru: 'Rusça', ar: 'Arapça',
};

export function groupPosts(posts) {
  const groups = new Map();
  for (const post of posts) {
    if (!groups.has(post.articleId)) groups.set(post.articleId, {});
    groups.get(post.articleId)[post.locale] = post;
  }
  return groups;
}

export function availableLocales(versions = {}) {
  return Object.keys(languages).filter(locale => !versions[locale]);
}
