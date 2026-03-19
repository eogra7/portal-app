import { AgGridReact } from 'ag-grid-react';
import { themeAlpine } from 'ag-grid-community';
import type { ColDef } from 'ag-grid-community';
import { useGetRequestsQuery, Request } from '../services/api';

const columnDefs: ColDef<Request>[] = [
  { field: 'id', headerName: 'ID', width: 80 },
  { field: 'name', headerName: 'Request Name', flex: 1 },
  { field: 'status', headerName: 'Status', width: 120 },
];

export default function RequestsGrid() {
  const { data: rowData = [], isLoading } = useGetRequestsQuery();

  return (
    <div style={{ height: 300, width: '100%' }}>
      <AgGridReact<Request>
        theme={themeAlpine}
        rowData={rowData}
        columnDefs={columnDefs}
        loading={isLoading}
      />
    </div>
  );
}
