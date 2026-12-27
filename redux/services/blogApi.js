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
      query: (slug) => post(slug),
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
      query: ({ slug, revision }) => ({ url: post(slug), method: 'DELETE', body: { revision } }),
      invalidatesTags: ['Blog'],
    }),
  }),
});

export const {
  useGetBlogPostsQuery, useLazyGetBlogPostQuery, useSaveBlogPostMutation, useDeleteBlogDraftMutation,
} = blogApi;
