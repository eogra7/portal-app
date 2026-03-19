import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';

export interface Request {
  id: number;
  name: string;
  status: string;
}

export interface RowData {
  database: string;
  rowStatus: 'success' | 'error' | 'warning';
  systemMessage: string;
}

const FAKE_REQUESTS: Request[] = [
  { id: 1, name: 'Budget Increase Q2', status: 'Pending' },
  { id: 2, name: 'Vendor Onboarding - Acme', status: 'Pending' },
  { id: 3, name: 'PTO Request - J. Smith', status: 'Pending' },
  { id: 4, name: 'Software License Renewal', status: 'Pending' },
  { id: 5, name: 'Office Supply Order', status: 'Pending' },
];

const SCENARIOS: Record<string, RowData[]> = {
  success: [
    { database: 'DB v1', rowStatus: 'success', systemMessage: 'Activated successfully.' },
    { database: 'DB v2', rowStatus: 'success', systemMessage: 'Activated successfully.' },
  ],
  error: [
    { database: 'DB v1', rowStatus: 'error', systemMessage: 'Connection refused.' },
    { database: 'DB v2', rowStatus: 'error', systemMessage: 'Connection refused.' },
  ],
  warning: [
    { database: 'DB v1', rowStatus: 'warning', systemMessage: 'Activated with warnings.' },
    { database: 'DB v2', rowStatus: 'warning', systemMessage: 'Activated with warnings.' },
  ],
  mixed: [
    { database: 'DB v1', rowStatus: 'success', systemMessage: 'Activated successfully.' },
    { database: 'DB v2', rowStatus: 'error', systemMessage: 'Schema mismatch detected.' },
  ],
  partial: [
    { database: 'DB v1', rowStatus: 'success', systemMessage: 'Activated successfully.' },
    { database: 'DB v2', rowStatus: 'warning', systemMessage: 'Degraded mode active.' },
  ],
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const fakeBaseQuery: BaseQueryFn<{ delay?: number; result: unknown }> = async ({
  delay = 0,
  result,
}) => {
  await sleep(delay);
  return { data: result };
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery,
  endpoints: (builder) => ({
    getRequests: builder.query<Request[], void>({
      query: () => ({ result: FAKE_REQUESTS }),
    }),
    approveAll: builder.mutation<{ rows: RowData[] }, void>({
      query: () => {
        const scenario =
          new URLSearchParams(window.location.search).get('scenario') ?? 'success';
        return {
          delay: 1500,
          result: { rows: SCENARIOS[scenario] ?? SCENARIOS.success },
        };
      },
    }),
  }),
});

export const { useGetRequestsQuery, useApproveAllMutation } = apiSlice;
