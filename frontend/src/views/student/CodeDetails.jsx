import React, { useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Stack,
  Typography,
  Box,
  Chip,
} from '@mui/material';
import { Code2, ClipboardCheck, ShieldAlert } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useSelector } from 'react-redux';
import { useCheatingLog } from 'src/context/CheatingLogContext';
import { useSaveCheatingLogMutation } from 'src/slices/cheatingLogApiSlice';
import { toast } from 'react-toastify';
import ProctoringEnforcer from '../../components/ProctoringEnforcer';
import { useWarningAutoSubmit } from 'src/hooks/useWarningAutoSubmit';
import PageContainer from 'src/components/container/PageContainer';

const INSTRUCTIONS = [
  <>This practice test consists of only <strong>MCQ questions</strong>.</>,
  <>There are a total of <strong>40 questions</strong>. Test duration is <strong>30 minutes</strong>.</>,
  <>There is <strong>negative marking</strong> for wrong answers.</>,
  <><strong>Do not switch tabs</strong> while taking the test &mdash; switching tabs will block or end the test automatically.</>,
  <>The test will only run in <strong>full screen mode</strong>. Do not switch back to tab mode.</>,
  <>You may need blank sheets for rough work &mdash; please arrange them before starting.</>,
  <>Clicking <strong>Back</strong> or <strong>Next</strong> saves your answer, and questions can be reattempted until the test ends.</>,
  <>Click <strong>Finish Test</strong> once you are done, and view your score after completion.</>,
];

const CodeDetailsMore = () => {
  const [certify, setCertify] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const handleCertifyChange = () => {
    setCertify(!certify);
  };
  const { examId } = useParams();
  const { userInfo } = useSelector((state) => state.auth);
  const { cheatingLog } = useCheatingLog();
  const [saveCheatingLogMutation] = useSaveCheatingLogMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isStudent = userInfo?.role === 'student';

  const handleAutoSubmit = async () => {
    if (isSubmitting) return;
    try {
      setIsSubmitting(true);
      const currentSwitches = parseInt(sessionStorage.getItem('tabSwitchCount'), 10) || 0;
      const updatedLog = {
        ...cheatingLog,
        username: userInfo.name,
        email: userInfo.email,
        examId: examId,
        resultId: location.state?.resultId ?? null,
        noFaceCount: parseInt(cheatingLog.noFaceCount) || 0,
        multipleFaceCount: parseInt(cheatingLog.multipleFaceCount) || 0,
        cellPhoneCount: parseInt(cheatingLog.cellPhoneCount) || 0,
        prohibitedObjectCount: parseInt(cheatingLog.prohibitedObjectCount) || 0,
        tabSwitchCount: currentSwitches,
      };
      await saveCheatingLogMutation(updatedLog).unwrap();
      toast.error('Test automatically submitted due to multiple tab switches.');
      navigate('/Success');
    } catch (error) {
      console.error('Error saving cheating log:', error);
      navigate('/Success');
    } finally {
      setIsSubmitting(false);
    }
  };

  function handleCodeTest() {
    // Forward the resultId from the MCQ round so coding submissions land on
    // the correct attempt (Coder.jsx also falls back to looking it up itself
    // if this state was lost, e.g. from a page refresh here).
    navigate(`/exam/${examId}/code`, { state: { resultId: location.state?.resultId ?? null } });
  }

  // Single source of truth for ending the exam once the combined warning
  // total exceeds the limit - see useWarningAutoSubmit.
  useWarningAutoSubmit(handleAutoSubmit);

  return (
    <Box maxWidth="820px" mx="auto" px={2} py={4}>
      {isStudent && <ProctoringEnforcer />}
      <Card elevation={2} sx={{ borderRadius: '16px' }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={2} alignItems="center" mb={2}>
            <Box sx={{ p: 1.5, borderRadius: '10px', bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}>
              <Code2 size={24} />
            </Box>
            <Box>
              <Typography variant="h3" fontWeight={700}>
                Coding Round
              </Typography>
              <Typography variant="body2" color="text.secondary">
                MCQ round complete &mdash; here&apos;s what to expect next.
              </Typography>
            </Box>
          </Stack>

          <Typography color="text.secondary" mb={3}>
            This practice test will allow you to measure your Python skills at the beginner level by
            the way of various multiple choice questions. We recommend you to score at least 75% in
            this test before moving to the next level questionnaire.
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
            <FormControlLabel
              control={
                <Checkbox checked={certify} onChange={handleCertifyChange} color="primary" />
              }
              label="I certify that I have carefully read and agree to all of the instructions mentioned above"
            />
            <Button
              onClick={handleCodeTest}
              disabled={!certify}
              variant="contained"
              color="primary"
              size="large"
              sx={{ px: 5 }}
            >
              Start Coding Test
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export function CodeDetails() {
  return (
    <PageContainer title="Coding Round" description="Coding round instructions and confirmation">
      <CodeDetailsMore />
    </PageContainer>
  );
}

export default CodeDetails;
