import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  Grid,
  Card,
  CardContent,
  CardMedia,
  IconButton,
  Tooltip,
  Chip,
} from '@mui/material';
import { Search, ShieldAlert, Users, ImageOff, Image as ImageIcon, X } from 'lucide-react';
import { useGetExamsQuery } from 'src/slices/examApiSlice';
import { useGetCheatingLogsQuery } from 'src/slices/cheatingLogApiSlice';
import CustomTextField from 'src/components/forms/theme-elements/CustomTextField';
import EmptyState from 'src/components/shared/EmptyState';
import { getTotalWarnings, WARNING_AUTO_SUBMIT_THRESHOLD } from 'src/utils/warningTotal';

export default function CheatingTable() {
  const resolveUploadcareUrl = (url) => {
    if (!url) return '';

    // already CDN or transformed
    if (url.includes('ucarecd.net') || url.includes('-/preview')) {
      return url;
    }

    const match = url.match(/([a-f0-9-]{36})/i);
    if (!match) return url;

    const fileId = match[1];

    // IMPORTANT: your working CDN host (auto derived fallback)
    const CDN_BASE = 'https://2c4f6r8c52.ucarecd.net';

    return `${CDN_BASE}/${fileId}/`;
  };
  const [filter, setFilter] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [cheatingLogs, setCheatingLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);

  const { data: examsData, isLoading: examsLoading, error: examsError } = useGetExamsQuery();
  const {
    data: cheatingLogsData,
    isLoading: logsLoading,
    error: logsError,
  } = useGetCheatingLogsQuery(selectedExamId, {
    skip: !selectedExamId,
  });

  useEffect(() => {
    if (examsData && examsData.length > 0) {
      const firstExam = examsData[0];
      setSelectedExamId(firstExam.examId);
    }
  }, [examsData]);

  useEffect(() => {
    if (cheatingLogsData) {
      setCheatingLogs(Array.isArray(cheatingLogsData) ? cheatingLogsData : []);
    }
  }, [cheatingLogsData]);

  const filteredUsers = cheatingLogs.filter(
    (log) =>
      log.username?.toLowerCase().includes(filter.toLowerCase()) ||
      log.email?.toLowerCase().includes(filter.toLowerCase()),
  );

  const handleViewScreenshots = (log) => {
    setSelectedLog(log);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedLog(null);
  };

  const getViolationColor = (count) => {
    if (count > 5) return 'error';
    if (count > 2) return 'warning';
    return 'success';
  };

  const totalFlaggedStudents = cheatingLogs.filter((log) => getTotalWarnings(log) > 0).length;

  const screenShareStatus = (log) => {
    if (!log.screenShareGranted) return { label: 'Not Shared', color: 'error' };
    if ((log.screenShareViolationCount || 0) > 0) return { label: 'Partial/Flagged', color: 'warning' };
    return { label: 'Full Screen', color: 'success' };
  };

  const totalScreenshots = cheatingLogs.reduce((acc, curr) => acc + (curr.screenshots?.length || 0), 0);

  if (examsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (examsError) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Error loading exams"
        subtitle={examsError.data?.message || examsError.error || 'Unknown error'}
      />
    );
  }

  if (!examsData || examsData.length === 0) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="No exams available"
        subtitle="Create an exam first to start monitoring proctoring activity."
      />
    );
  }

  return (
    <Box>
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={4}>
          <Card variant="outlined" sx={{ borderRadius: '12px' }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                Students Monitored
              </Typography>
              <Typography variant="h4" fontWeight={700} mt={0.5}>
                {cheatingLogs.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card variant="outlined" sx={{ borderRadius: '12px' }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                Flagged Students
              </Typography>
              <Typography variant="h4" fontWeight={700} mt={0.5} color={totalFlaggedStudents > 0 ? 'error.main' : 'success.main'}>
                {totalFlaggedStudents}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card variant="outlined" sx={{ borderRadius: '12px' }}>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                Evidence Captured
              </Typography>
              <Typography variant="h4" fontWeight={700} mt={0.5}>
                {totalScreenshots}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: '12px' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel id="cheating-select-exam-label">Select Exam</InputLabel>
              <Select
                labelId="cheating-select-exam-label"
                label="Select Exam"
                value={selectedExamId || ''}
                onChange={(e) => setSelectedExamId(e.target.value)}
              >
                {examsData.map((exam) => (
                  <MenuItem key={exam.examId} value={exam.examId}>
                    {exam.examName || 'Unnamed Exam'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <CustomTextField
              label="Filter by Name or Email"
              variant="outlined"
              fullWidth
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              InputProps={{
                startAdornment: <Search size={18} style={{ marginRight: 8, opacity: 0.6 }} />,
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      {logsLoading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      ) : logsError ? (
        <EmptyState
          icon={ShieldAlert}
          title="Error loading logs"
          subtitle={logsError.data?.message || logsError.error || 'Unknown error'}
        />
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '12px' }}>
          <Table>
            <TableHead sx={{ backgroundColor: 'action.hover' }}>
              <TableRow>
                <TableCell><strong>#</strong></TableCell>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell align="center"><strong>No Face</strong></TableCell>
                <TableCell align="center"><strong>Multiple Faces</strong></TableCell>
                <TableCell align="center"><strong>Cell Phone</strong></TableCell>
                <TableCell align="center"><strong>Prohibited Object</strong></TableCell>
                <TableCell align="center"><strong>Identity Mismatch</strong></TableCell>
                <TableCell align="center"><strong>Screen Share</strong></TableCell>
                <TableCell align="center"><strong>Total Warnings</strong></TableCell>
                <TableCell align="center"><strong>Screenshots</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11}>
                    <EmptyState
                      icon={Users}
                      title="No cheating logs found"
                      subtitle="No proctoring activity has been recorded for this exam yet."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((log, index) => {
                  const totalWarnings = getTotalWarnings(log);
                  const shareStatus = screenShareStatus(log);
                  return (
                  <TableRow key={index} hover>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{log.username}</TableCell>
                    <TableCell>{log.email}</TableCell>
                    <TableCell align="center">
                      <Chip label={log.noFaceCount} color={getViolationColor(log.noFaceCount)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={log.multipleFaceCount} color={getViolationColor(log.multipleFaceCount)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={log.cellPhoneCount} color={getViolationColor(log.cellPhoneCount)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={log.prohibitedObjectCount} color={getViolationColor(log.prohibitedObjectCount)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={log.identityMismatchCount || 0} color={getViolationColor(log.identityMismatchCount)} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={shareStatus.label} color={shareStatus.color} size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title={totalWarnings > WARNING_AUTO_SUBMIT_THRESHOLD ? 'Test was auto-ended - warning limit exceeded' : ''}>
                        <span>
                          <Chip
                            label={`${totalWarnings}/${WARNING_AUTO_SUBMIT_THRESHOLD}`}
                            color={totalWarnings > WARNING_AUTO_SUBMIT_THRESHOLD ? 'error' : getViolationColor(totalWarnings)}
                            size="small"
                          />
                        </span>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title={log.screenshots?.length ? 'View Screenshots' : 'No screenshots captured'}>
                        <span>
                          <IconButton
                            onClick={() => handleViewScreenshots(log)}
                            disabled={!log.screenshots?.length}
                            color={log.screenshots?.length ? 'primary' : 'default'}
                          >
                            {log.screenshots?.length ? <ImageIcon size={20} /> : <ImageOff size={20} />}
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Screenshots Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" fontWeight={700}>
              Screenshots &mdash; {selectedLog?.username}
            </Typography>
            <IconButton onClick={handleCloseDialog}>
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            {selectedLog?.screenshots?.map((screenshot, index) => (
              <Grid item xs={12} sm={6} md={4} key={index}>
                <Card variant="outlined" sx={{ borderRadius: '12px', overflow: 'hidden' }}>
                  <CardMedia
                    component="img"
                    height="200"
                    image={resolveUploadcareUrl(screenshot.url)}
                    alt={`Violation - ${screenshot.type}`}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent>
                    <Typography variant="subtitle2" color="text.secondary">
                      Type: {screenshot.type}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Detected: {new Date(screenshot.detectedAt).toLocaleString()}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </DialogContent>
      </Dialog>
    </Box>
  );
}
