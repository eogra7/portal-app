import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  CircularProgress,
  Typography,
  Box,
  Paper,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { AgGridReact } from 'ag-grid-react';
import { themeAlpine } from 'ag-grid-community';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import { closeModal } from '../features/modal/modalSlice';
import type { RowData } from '../services/api';

type DisplayRow = {
  database: string;
  status: 'pending' | 'success' | 'error' | 'warning';
  systemMessage: string;
};

type GridContext = {
  onViewLogs: () => void;
};

// --- Cell renderers ---

function SystemMessageCellRenderer({
  value,
  data,
  node,
  context,
}: ICellRendererParams<DisplayRow, string, GridContext>) {
  const isError = data?.status === 'error';
  const showButtons = isError && node.rowIndex === 1;
  return (
    <Box display="flex" alignItems="center" height="100%" gap={1}>
      <span style={{ fontStyle: 'italic', flex: 1 }}>{value}</span>
      {showButtons && (
        <Box display="flex" gap={0.5} flexShrink={0}>
          <Button size="small" variant="text" onClick={() => context?.onViewLogs()}>
            View Logs
          </Button>
          <Button size="small" variant="text">
            Retry
          </Button>
        </Box>
      )}
    </Box>
  );
}

function StatusCellRenderer({ value }: ICellRendererParams) {
  return (
    <Box display="flex" alignItems="center" height="100%">
      {value === 'pending'  && <CircularProgress size={16} />}
      {value === 'success'  && <CheckCircleOutlineIcon color="success" fontSize="small" />}
      {value === 'error'    && <ErrorOutlineIcon color="error" fontSize="small" />}
      {value === 'warning'  && <WarningAmberIcon color="warning" fontSize="small" />}
    </Box>
  );
}

const columnDefs: ColDef<DisplayRow>[] = [
  { field: 'database',      headerName: 'Database',       flex: 1 },
  { field: 'status',        headerName: 'Status',         width: 90, cellRenderer: StatusCellRenderer },
  { field: 'systemMessage', headerName: 'System Message', flex: 2,   cellRenderer: SystemMessageCellRenderer },
];

// --- Data helpers ---

// DB v2 shown first, DB v1 second
const PENDING_ROWS: DisplayRow[] = [
  { database: 'DB v2', status: 'pending', systemMessage: 'Activating...' },
  { database: 'DB v1', status: 'pending', systemMessage: 'Activating...' },
];

function toDisplayRows(rows: RowData[]): DisplayRow[] {
  return [...rows].reverse().map((r) => ({
    database: r.database,
    status: r.rowStatus,
    systemMessage: r.systemMessage,
  }));
}

// --- Error log view ---

function ErrorLogView({ errorRow }: { errorRow: DisplayRow | undefined }) {
  const errorData = {
    error: errorRow?.systemMessage ?? 'Unknown error',
    code: 500,
    detail: 'Unable to complete model activation in downstream database service.',
  };

  return (
    <Box>
      <Typography variant="body2" color="text.secondary">
        Strategy cannot be activated. Please try again or contact Support with a description
        and steps to reproduce.
      </Typography>
      <Paper variant="outlined" sx={{ mt: 2 }}>
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2">Error Details</Typography>
        </Box>
        <Box
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <Typography variant="body2" color="text.secondary">Error code</Typography>
          <Typography variant="body2" fontWeight={600}>500</Typography>

          <Typography variant="body2" color="text.secondary">Data</Typography>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 1,
              bgcolor: 'grey.100',
              borderRadius: 1,
              fontSize: '0.72rem',
              fontFamily: 'monospace',
              overflowX: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
            }}
          >
            {JSON.stringify(errorData, null, 2)}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}

// --- Main modal ---

export default function ApprovalModal() {
  const dispatch = useDispatch();
  const { open, status, rows } = useSelector((state: RootState) => state.modal);
  const [view, setView] = useState<'main' | 'errorLog'>('main');

  // Reset to main view whenever the modal opens
  useEffect(() => {
    if (open) setView('main');
  }, [open]);

  const rowData: DisplayRow[] = status === 'pending' ? PENDING_ROWS : toDisplayRows(rows);
  const allSuccess = status !== 'pending' && rowData.every((r) => r.status === 'success');
  const errorRow = rowData.find((r) => r.status === 'error');

  const gridContext: GridContext = { onViewLogs: () => setView('errorLog') };

  return (
    <Dialog open={open} onClose={() => {}} disableEscapeKeyDown maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {view === 'errorLog' && (
          <IconButton size="small" color="primary" onClick={() => setView('main')} sx={{ ml: -0.5 }}>
            <ChevronLeftIcon />
          </IconButton>
        )}
        {view === 'errorLog' ? 'Activating Models Error Log' : 'Activating Strategies'}
      </DialogTitle>

      <DialogContent>
        {view === 'main' ? (
          <>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Please wait. Confirming model activation in downstream systems.
            </Typography>
            <div style={{ height: 160, width: '100%', marginTop: 12 }}>
              <AgGridReact<DisplayRow>
                theme={themeAlpine}
                rowData={rowData}
                columnDefs={columnDefs}
                headerHeight={36}
                rowHeight={44}
                context={gridContext}
              />
            </div>
          </>
        ) : (
          <ErrorLogView errorRow={errorRow} />
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        {view === 'errorLog' && (
          <Button variant="outlined" onClick={() => setView('main')} >
            Back
          </Button>
        )}
        <Button
          variant="contained"
          disabled={!allSuccess && view !== 'errorLog'}
          onClick={() => dispatch(closeModal())}
        >
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
