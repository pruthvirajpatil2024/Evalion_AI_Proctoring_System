import React, { useState } from 'react';
import { Box, Button, Typography, Paper, Alert } from '@mui/material';
import { MonitorUp, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import { useScreenShare } from 'src/context/ScreenShareContext';

const ScreenShareGate = ({ onGranted }) => {
  const { startSharing } = useScreenShare();
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState(null);

  const handleShare = async () => {
    setIsRequesting(true);
    setError(null);
    try {
      await startSharing();
      toast.success('Screen sharing started.');
      onGranted?.();
    } catch (err) {
      console.error('Screen share request failed:', err);
      setError(
        'Screen sharing was not granted. You must share your screen to start the exam - please try again and choose "Entire Screen".',
      );
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh" py={4}>
      <Paper
        elevation={6}
        sx={{
          p: 4,
          width: '100%',
          maxWidth: '480px',
          borderRadius: '24px',
          textAlign: 'center',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box display="flex" justifyContent="center" mb={2}>
          <Box sx={{ color: 'primary.main', bgcolor: 'primary.light', p: 2, borderRadius: '50%' }}>
            <MonitorUp size={36} />
          </Box>
        </Box>

        <Typography variant="h3" fontWeight={700} gutterBottom>
          Screen Sharing Required
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          This exam requires you to share your entire screen for the duration of the test. When
          prompted, choose <strong>&quot;Entire Screen&quot;</strong> (not a single window or tab).
        </Typography>

        {error && (
          <Alert severity="error" icon={<ShieldAlert size={20} />} sx={{ borderRadius: '12px', textAlign: 'left', mb: 3 }}>
            {error}
          </Alert>
        )}

        <Button
          variant="contained"
          color="primary"
          size="large"
          disabled={isRequesting}
          onClick={handleShare}
          sx={{ borderRadius: '12px', py: 1.5, px: 4, fontWeight: 600 }}
        >
          {isRequesting ? 'Waiting for permission...' : 'Share My Screen'}
        </Button>
      </Paper>
    </Box>
  );
};

export default ScreenShareGate;
