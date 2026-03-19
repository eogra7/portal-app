import { Box, Button, Container, Typography } from '@mui/material';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from './app/store';
import { openModal } from './features/modal/modalSlice';
import { useApproveAllMutation } from './services/api';
import RequestsGrid from './components/RequestsGrid';
import ApprovalModal from './components/ApprovalModal';

export default function App() {
  const dispatch = useDispatch<AppDispatch>();
  const [approveAll] = useApproveAllMutation();

  const handleApprove = () => {
    dispatch(openModal());
    approveAll();
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Approval Requests
      </Typography>
      <RequestsGrid />
      <Box mt={3} display="flex" justifyContent="flex-end">
        <Button variant="contained" size="large" onClick={handleApprove}>
          Approve
        </Button>
      </Box>
      <ApprovalModal />
    </Container>
  );
}
