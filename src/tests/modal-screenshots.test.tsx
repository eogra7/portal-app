import { describe, test, beforeAll } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
import ApprovalModal from '../components/ApprovalModal';
import { apiSlice } from '../services/api';
import modalReducer from '../features/modal/modalSlice';
import type { RowData } from '../services/api';

beforeAll(() => {
  ModuleRegistry.registerModules([AllCommunityModule]);
});

// --- Scenario data ---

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

// --- Helpers ---

type ModalStateOverride = {
  open?: boolean;
  status?: 'idle' | 'pending' | 'success';
  rows?: RowData[];
};

function makeStore(override: ModalStateOverride = {}) {
  return configureStore({
    reducer: {
      [apiSlice.reducerPath]: apiSlice.reducer,
      modal: modalReducer,
    },
    middleware: (getDefault) => getDefault().concat(apiSlice.middleware),
    preloadedState: {
      modal: {
        open: true,
        status: 'idle',
        rows: [],
        ...override,
      },
    },
  });
}

function ModalWithStore({ override }: { override?: ModalStateOverride }) {
  const store = makeStore(override);
  return (
    <Provider store={store}>
      <ApprovalModal />
    </Provider>
  );
}

// --- Tests ---

describe('Modal screenshots', () => {
  test('loading state — pending', async () => {
    render(<ModalWithStore override={{ status: 'pending' }} />);
    const FRAMES = 14;
    for (let i = 0; i < FRAMES; i++) {
      await page.screenshot({ path: `../../test-screenshots/pending-frame-${i}.png` });
      if (i < FRAMES - 1) await new Promise<void>(r => setTimeout(r, 100));
    }
  });

  for (const [name, rows] of Object.entries(SCENARIOS)) {
    test(`result state — ${name}`, async () => {
      render(<ModalWithStore override={{ status: 'success', rows }} />);
      await page.screenshot({ path: `../../test-screenshots/result-${name}.png` });
    });
  }
});
