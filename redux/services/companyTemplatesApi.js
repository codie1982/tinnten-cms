'use client';

import { ENDPOINTS } from '@/config/api';
import { baseApi } from './baseApi';

const url = (kind) => ENDPOINTS.companyTemplates[kind];
const data = (response) => response.data;
export const companyTemplatesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    companyTemplates: build.query({
      query: url,
      transformResponse: data,
      providesTags: ['CompanyTemplate'],
    }),
    templatePreview: build.query({
      query: ({ kind, id }) => url(kind) + '/' + id + '/preview',
      transformResponse: data,
      keepUnusedDataFor: 0,
    }),
    saveTemplate: build.mutation({
      query: ({ kind, id, action, body }) => ({
        url:
          url(kind) +
          (id ? '/' + id : '') +
          (['edit', 'create'].includes(action) ? '' : '/' + action),
        method: action === 'edit' ? 'PATCH' : 'POST',
        body,
      }),
      transformResponse: data,
      invalidatesTags: ['CompanyTemplate'],
    }),
  }),
});
export const {
  useCompanyTemplatesQuery,
  useLazyTemplatePreviewQuery,
  useSaveTemplateMutation,
} = companyTemplatesApi;
