import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Stack,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Chip,
} from '@mui/material';
import {
  FileText,
  ClipboardCheck,
  ShieldAlert,
  Smartphone,
  QrCode,
  CircleCheck,
} from 'lucide-react';
import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useGetQuestionsQuery, useGetExamsQuery } from 'src/slices/examApiSlice';
import { useSelector } from 'react-redux';
import { QRCodeSVG } from 'qrcode.react';
import io from 'socket.io-client';
import PageContainer from 'src/components/container/PageContainer';
import { getSocketHost } from 'src/utils/socketHost';

const INSTRUCTIONS = [
  <>This practice test consists of only <strong>MCQ questions</strong>, followed by a coding round.</>,
  <>There are a total of <strong>40 questions</strong>. Test duration is <strong>30 minutes</strong>.</>,
  <>There is <strong>negative marking</strong> for wrong answers.</>,
  <><strong>Do not switch tabs</strong> while taking the test &mdash; switching tabs will block or end the test automatically.</>,
  <>The test will only run in <strong>full screen mode</strong>. Exiting full screen will end the test automatically.</>,
  <>You may need blank sheets for rough work &mdash; please arrange them before starting.</>,
  <>Clicking <strong>Back</strong> or <strong>Next</strong> saves your answer, and questions can be reattempted until the test ends.</>,
  <>Click <strong>Finish Test</strong> once you are done, and view your score after completion.</>,
];

const DescriptionAndInstructions = () => {
  const navigate = useNavigate();

  const { examId } = useParams();
  const { data: questions, isLoading } = useGetQuestionsQuery(examId); // Fetch questions using examId
  const { data: userExamdata, isLoading: isExamsLoading } = useGetExamsQuery();
  const { userInfo } = useSelector((state) => state.auth);

  const exam = userExamdata?.find((e) => e.examId === examId);

  const isStudent = userInfo?.role === 'student';
  const attemptsCount = exam?.attemptsCount || 0;
  const attemptsAllowed = exam?.attemptsAllowed || 1;
  const isAttemptsExceeded = isStudent && attemptsCount >= attemptsAllowed;

  const [certify, setCertify] = useState(false);
  const [pairingOpen, setPairingOpen] = useState(false);
  const [localIp, setLocalIp] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [mobileConnected, setMobileConnected] = useState(false);
  const socketRef = useRef(null);

  // Fetch local network IP on mount
  useEffect(() => {
    fetch('/api/network-ip')
      .then((res) => res.json())
      .then((data) => {
        setLocalIp(data.ip);
        console.log('Detected local network IP:', data.ip);
      })
      .catch((err) => {
        console.error('Error fetching network IP:', err);
        setLocalIp(window.location.hostname);
      });
  }, []);

  const handleCertifyChange = () => {
    setCertify(!certify);
  };

  const handleStartPairing = () => {
    if (isAttemptsExceeded) {
      toast.error('You have reached the maximum allowed attempts for this exam.');
      return;
    }

    // Generate unique session ID
    const newSessionId = 'sess_' + Math.random().toString(36).substring(2, 15);
    setSessionId(newSessionId);
    setMobileConnected(false);
    setPairingOpen(true);

    // Initialize Socket.io connection for pairing
    const socketHost = getSocketHost();
    console.log('Connecting to socket for pairing:', socketHost);
    const socket = io(socketHost, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('Laptop connected for pairing');
      socket.emit('join-session', { sessionId: newSessionId, deviceType: 'laptop' });
    });

    socket.on('mobile-connected', () => {
      console.log('Mobile connected event received in pairing dialog');
      setMobileConnected(true);
      toast.success('Mobile proctor linked successfully!');
    });

    socket.on('mobile-disconnected', () => {
      console.log('Mobile disconnected event received in pairing dialog');
      setMobileConnected(false);
      toast.warning('Mobile proctor unlinked.');
    });

    socketRef.current = socket;
  };

  const handleClosePairing = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setPairingOpen(false);
  };

  const handleTest = () => {
    // Close the pairing socket connection
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setPairingOpen(false);

    // Reset tab switch count
    sessionStorage.setItem('tabSwitchCount', '0');

    // Request fullscreen
    const element = document.documentElement;
    if (element.requestFullscreen) {
      element.requestFullscreen().catch((err) => {
        console.error("Error entering fullscreen:", err);
      });
    } else if (element.mozRequestFullScreen) {
      element.mozRequestFullScreen();
    } else if (element.webkitRequestFullscreen) {
      element.webkitRequestFullscreen();
    } else if (element.msRequestFullscreen) {
      element.msRequestFullscreen();
    }

    // Navigate using the pairing session ID as the testId
    navigate(`/exam/${examId}/${sessionId}`);
  };

  if (isLoading || isExamsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box maxWidth="820px" mx="auto" px={2} py={4}>
      <Card elevation={2} sx={{ borderRadius: '16px', mb: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={2} alignItems="center" mb={2}>
            <Box sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}>
              <FileText size={24} />
            </Box>
            <Box>
              <Typography variant="h3" fontWeight={700}>
                {exam?.examName || 'Exam'} &mdash; Overview
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Read the instructions carefully before you begin.
              </Typography>
            </Box>
          </Stack>

          <Typography color="text.secondary" mb={3}>
            This practice test will allow you to measure your Python skills at the beginner level by
            the way of various multiple choice questions. We recommend you to score at least 75% in
            this test before moving to the next level questionnaire. It will help you in identifying
            your strength and development areas.
          </Typography>

          <Stack direction="row" spacing={1} alignItems="center" mb={1} color="primary.main">
            <ClipboardCheck size={20} />
            <Typography variant="h5" fontWeight={700} color="text.primary">
              Test Instructions
            </Typography>
          </Stack>
          <Stack spacing={1.2} mb={3} mt={2}>
            {INSTRUCTIONS.map((text, index) => (
              <Stack direction="row" spacing={1.5} key={index} alignItems="flex-start">
                <Chip
                  label={index + 1}
                  size="small"
                  color="primary"
                  sx={{ fontWeight: 700, height: 22, minWidth: 22, mt: 0.2 }}
                />
                <Typography variant="body1">{text}</Typography>
              </Stack>
            ))}
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center" mb={1} color="error.main">
            <ShieldAlert size={20} />
            <Typography variant="h5" fontWeight={700} color="text.primary">
              Confirmation
            </Typography>
          </Stack>
          <Typography color="text.secondary" mb={3}>
            Your actions shall be proctored and any signs of wrongdoing may lead to suspension or
            cancellation of your test.
          </Typography>

          <Stack direction="column" alignItems="center" spacing={3}>
            {isStudent && exam && (
              <Box textAlign="center">
                <Typography variant="h5" color={isAttemptsExceeded ? 'error.main' : 'text.primary'}>
                  Attempts Used: {attemptsCount} / {attemptsAllowed}
                </Typography>
                {isAttemptsExceeded ? (
                  <Typography variant="body2" color="error.main" fontWeight={600} mt={1}>
                    You have reached the maximum allowed attempts for this exam.
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary" mt={0.5}>
                    You have {attemptsAllowed - attemptsCount} remaining attempt(s).
                  </Typography>
                )}
              </Box>
            )}
            <FormControlLabel
              control={<Checkbox checked={certify} disabled={isAttemptsExceeded} onChange={handleCertifyChange} color="primary" />}
              label="I certify that I have carefully read and agree to all of the instructions mentioned above"
            />
            <Button
              variant="contained"
              color="primary"
              size="large"
              disabled={!certify || isAttemptsExceeded}
              onClick={handleStartPairing}
              sx={{ px: 5 }}
            >
              Start Test
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Mobile Pairing Dialog */}
      <Dialog
        open={pairingOpen}
        onClose={handleClosePairing}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '16px',
            p: 1,
          },
        }}
      >
        <DialogTitle sx={{ textAlign: 'center' }}>
          <Stack direction="row" spacing={1} justifyContent="center" alignItems="center" color="primary.main">
            <Smartphone size={22} />
            <Typography variant="h5" fontWeight={700}>
              Mobile Pairing Required
            </Typography>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" align="center" mb={2}>
            Please scan the QR code below using your mobile phone to join the proctored session.
          </Typography>

          <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" my={2}>
            {sessionId && (
              <Box
                p={2}
                bgcolor="#ffffff"
                borderRadius="12px"
                boxShadow={4}
                sx={{ display: 'inline-block' }}
              >
                <QRCodeSVG
                  value={`${window.location.protocol}//${localIp || window.location.hostname}:3000/mobile-proctor/${sessionId}`}
                  size={200}
                />
              </Box>
            )}

            <Box mt={3} display="flex" flexDirection="column" alignItems="center">
              {mobileConnected ? (
                <Stack direction="row" spacing={1} alignItems="center" color="success.main">
                  <CircleCheck size={20} />
                  <Typography variant="h6" fontWeight={700}>
                    Mobile Connected!
                  </Typography>
                </Stack>
              ) : (
                <Stack direction="row" alignItems="center" gap={1.5}>
                  <CircularProgress size={18} color="warning" />
                  <Typography variant="body2" color="warning.main" fontWeight={600}>
                    Waiting for mobile connection...
                  </Typography>
                </Stack>
              )}
            </Box>
          </Box>

          <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center" color="text.secondary">
            <QrCode size={14} />
            <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>
              {window.location.protocol}//{localIp || window.location.hostname}:3000/mobile-proctor/{sessionId}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'space-between', px: 3, pb: 2 }}>
          <Button onClick={handleClosePairing} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleTest}
            variant="contained"
            color="primary"
            disabled={!mobileConnected}
          >
            Start Exam
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default function ExamDetails() {
  return (
    <PageContainer title="Exam Overview" description="Exam instructions and confirmation">
      <DescriptionAndInstructions />
    </PageContainer>
  );
}
