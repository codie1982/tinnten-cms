'use client';

import { baseApi } from './baseApi';
import { ENDPOINTS } from '@/config/api';

/** Dökümanlar (docs) CMS servisi — kategoriler, dökümanlar, çok-dil + çeviri. */
export const docsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getDocsMeta: build.query({
      query: () => ENDPOINTS.docs.meta,
      transformResponse: (res) => res?.data ?? res,
    }),

    // ── Kategoriler ──
    getDocCategories: build.query({
      query: (locale) => ({ url: ENDPOINTS.docs.categories, params: locale ? { locale } : undefined }),
      transformResponse: (res) => (res?.data ?? res)?.items ?? [],
      providesTags: [{ type: 'DocCategory', id: 'LIST' }],
    }),
    createDocCategory: build.mutation({
      query: (body) => ({ url: ENDPOINTS.docs.categories, method: 'POST', body }),
      invalidatesTags: [{ type: 'DocCategory', id: 'LIST' }, { type: 'Doc', id: 'NAVIGATION' }],
    }),
    updateDocCategory: build.mutation({
      query: ({ id, ...body }) => ({ url: ENDPOINTS.docs.category(id), method: 'PUT', body }),
      invalidatesTags: [{ type: 'DocCategory', id: 'LIST' }, { type: 'Doc', id: 'NAVIGATION' }],
    }),
    deleteDocCategory: build.mutation({
      query: (id) => ({ url: ENDPOINTS.docs.category(id), method: 'DELETE' }),
      invalidatesTags: [{ type: 'DocCategory', id: 'LIST' }, { type: 'Doc', id: 'LIST' }, { type: 'Doc', id: 'NAVIGATION' }],
    }),

    // ── Dökümanlar ──
    getDocsList: build.query({
      query: (params = {}) => ({ url: ENDPOINTS.docs.list, params }), // { category, locale, query, page, limit }
      transformResponse: (res) => res?.data ?? res,
      providesTags: [{ type: 'Doc', id: 'LIST' }],
    }),
    getDoc: build.query({
      query: ({ slug, locale }) => ({ url: ENDPOINTS.docs.detail(slug), params: { locale } }),
      transformResponse: (res) => res?.data ?? res, // { doc, locale, locales }
      providesTags: (r, e, { slug }) => [{ type: 'Doc', id: slug }],
    }),
    saveDoc: build.mutation({
      query: (body) => ({ url: ENDPOINTS.docs.save, method: 'POST', body }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: (r, e, body) => [{ type: 'Doc', id: body.slug }, { type: 'Doc', id: 'LIST' }],
    }),
    deleteDoc: build.mutation({
      query: ({ slug, locale }) => ({ url: ENDPOINTS.docs.detail(slug), method: 'DELETE', params: locale ? { locale } : undefined }),
      invalidatesTags: (r, e, { slug }) => [{ type: 'Doc', id: slug }, { type: 'Doc', id: 'LIST' }],
    }),
    translateDoc: build.mutation({
      // Hedef dil başına paralel OpenAI çağrısı yapar; uzun dökümanlarda
      // varsayılan istek timeout'unu (API_TIMEOUT) aşabilir.
      query: ({ slug, ...body }) => ({ url: ENDPOINTS.docs.translate(slug), method: 'POST', body, timeout: 90_000 }),
      transformResponse: (res) => res?.data ?? res, // { translated, failed }
      invalidatesTags: (r, e, { slug }) => [{ type: 'Doc', id: slug }, { type: 'Doc', id: 'LIST' }],
    }),
    getDocPages: build.query({
      query: (params = {}) => ({ url: ENDPOINTS.docs.pages, params }),
      transformResponse: (res) => res?.data ?? res,
      providesTags: [{ type: 'Doc', id: 'LIST' }],
    }),
    createDocPage: build.mutation({
      query: (body) => ({ url: ENDPOINTS.docs.pages, method: 'POST', body }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: [{ type: 'Doc', id: 'LIST' }],
    }),
    getDocPage: build.query({
      query: ({ pageId, locale }) => ({ url: ENDPOINTS.docs.page(pageId), params: { locale } }),
      transformResponse: (res) => res?.data ?? res,
      providesTags: (r, e, { pageId }) => [{ type: 'Doc', id: pageId }],
    }),
    saveDocPageLocale: build.mutation({
      query: ({ pageId, locale, ...body }) => ({ url: ENDPOINTS.docs.pageLocale(pageId, locale), method: 'PUT', body }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: (r, e, { pageId }) => [{ type: 'Doc', id: pageId }, { type: 'Doc', id: 'LIST' }],
    }),
    publishDocPageLocale: build.mutation({
      query: ({ pageId, locale }) => ({ url: ENDPOINTS.docs.pagePublish(pageId, locale), method: 'POST' }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: (r, e, { pageId }) => [{ type: 'Doc', id: pageId }, { type: 'Doc', id: 'LIST' }],
    }),
    unpublishDocPageLocale: build.mutation({
      query: ({ pageId, locale }) => ({ url: ENDPOINTS.docs.pageUnpublish(pageId, locale), method: 'POST' }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: (r, e, { pageId }) => [{ type: 'Doc', id: pageId }, { type: 'Doc', id: 'LIST' }],
    }),
    deleteDocPage: build.mutation({
      query: ({ pageId, locale }) => ({ url: ENDPOINTS.docs.page(pageId), method: 'DELETE', params: locale ? { locale } : undefined }),
      invalidatesTags: [{ type: 'Doc', id: 'LIST' }],
    }),
    getDocNavigation: build.query({
      query: (locale = 'tr') => ({ url: ENDPOINTS.docs.navigation, params: { locale } }),
      transformResponse: (res) => res?.data ?? res,
      providesTags: [{ type: 'Doc', id: 'NAVIGATION' }],
    }),
    saveDocNavigation: build.mutation({
      query: (body) => ({ url: ENDPOINTS.docs.navigation, method: 'PUT', body }),
      transformResponse: (res) => res?.data ?? res,
      invalidatesTags: [{ type: 'Doc', id: 'NAVIGATION' }, { type: 'Doc', id: 'LIST' }, { type: 'DocCategory', id: 'LIST' }],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetDocsMetaQuery,
  useGetDocCategoriesQuery,
  useCreateDocCategoryMutation,
  useUpdateDocCategoryMutation,
  useDeleteDocCategoryMutation,
  useGetDocsListQuery,
  useGetDocQuery,
  useSaveDocMutation,
  useDeleteDocMutation,
  useTranslateDocMutation,
  useGetDocPagesQuery,
  useCreateDocPageMutation,
  useGetDocPageQuery,
  useSaveDocPageLocaleMutation,
  usePublishDocPageLocaleMutation,
  useUnpublishDocPageLocaleMutation,
  useDeleteDocPageMutation,
  useGetDocNavigationQuery,
  useSaveDocNavigationMutation,
} = docsApi;
