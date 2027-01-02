'use client';

import { baseApi } from './baseApi';
import { ENDPOINTS } from '@/config/api';

const { list, post } = ENDPOINTS.blog;
export const blogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBlogPosts: build.query({
      query: () => list,
      transformResponse: (res) => res.data.items,
      providesTags: ['Blog'],
    }),
    getBlogPost: build.query({
      query: ({ slug, locale }) => ({ url: post(slug), params: { locale } }),
      transformResponse: (res) => res.data.post,
      keepUnusedDataFor: 0,
    }),
    saveBlogPost: build.mutation({
      query: ({ slug, ...body }) => body.revision == null
        ? { url: list, method: 'POST', body: { ...body, slug } }
        : { url: post(slug), method: 'PUT', body },
      transformResponse: (res) => res.data.post,
      invalidatesTags: ['Blog'],
    }),
    deleteBlogDraft: build.mutation({
      query: ({ slug, revision, locale }) => ({ url: post(slug), method: 'DELETE', body: { revision, locale } }),
      invalidatesTags: ['Blog'],
    }),
  }),
});

export const {
  useGetBlogPostsQuery, useLazyGetBlogPostQuery, useSaveBlogPostMutation, useDeleteBlogDraftMutation,
} = blogApi;
