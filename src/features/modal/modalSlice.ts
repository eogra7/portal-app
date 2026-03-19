import { createSlice } from '@reduxjs/toolkit';
import { apiSlice } from '../../services/api';
import type { RowData } from '../../services/api';

type ModalStatus = 'idle' | 'pending' | 'success';

interface ModalState {
  open: boolean;
  status: ModalStatus;
  rows: RowData[];
}

const initialState: ModalState = {
  open: false,
  status: 'idle',
  rows: [],
};

const modalSlice = createSlice({
  name: 'modal',
  initialState,
  reducers: {
    openModal(state) {
      state.open = true;
      state.status = 'idle';
      state.rows = [];
    },
    closeModal(state) {
      state.open = false;
      state.status = 'idle';
      state.rows = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addMatcher(apiSlice.endpoints.approveAll.matchPending, (state) => {
        state.status = 'pending';
      })
      .addMatcher(apiSlice.endpoints.approveAll.matchFulfilled, (state, action) => {
        state.status = 'success';
        state.rows = action.payload.rows;
      });
  },
});

export const { openModal, closeModal } = modalSlice.actions;
export default modalSlice.reducer;
