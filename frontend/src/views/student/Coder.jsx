import React, { useState, useEffect } from 'react';
import { Editor } from '@monaco-editor/react';
import axiosInstance from '../../axios';
import Webcam from '../student/Components/WebCam';
import {
  Button,
  Box,
  Grid,
  Paper,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stack,
  CircularProgress,
  Chip,
  Tabs,
  Tab,
} from '@mui/material';
import { Play, Send, Terminal, Code2, CheckCircle2, XCircle, Timer } from 'lucide-react';
import { useSaveCheatingLogMutation } from 'src/slices/cheatingLogApiSlice'; // Adjust the import path
import { useGetExamsQuery } from 'src/slices/examApiSlice';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useCheatingLog } from 'src/context/CheatingLogContext';
import ProctoringEnforcer from '../../components/ProctoringEnforcer';
import { useAntiCheatRestrictions } from 'src/hooks/useAntiCheatRestrictions';
import { useWarningAutoSubmit } from 'src/hooks/useWarningAutoSubmit';
import { runCodeInBrowser, checkOutputMatch, isBrowserExecutable } from 'src/utils/runInBrowser';
import EmptyState from 'src/components/shared/EmptyState';

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export default function Coder() {
  const [answers, setAnswers] = useState({}); // { [questionId]: { code, language } }
  const [output, setOutput] = useState('');
  const [exampleResults, setExampleResults] = useState(null); // [{ pass, actual }] aligned with activeQuestion.examples
  const [hiddenTestSummary, setHiddenTestSummary] = useState(null); // { passed, total } per questionId
  const [isRunning, setIsRunning] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { examId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [resultId, setResultId] = useState(location.state?.resultId ?? null);
  const { userInfo } = useSelector((state) => state.auth);
  const { cheatingLog, updateCheatingLog } = useCheatingLog();
  const [saveCheatingLogMutation] = useSaveCheatingLogMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { data: exams } = useGetExamsQuery();
  const selectedExam = exams?.find((exam) => exam.examId === examId);
  const [timeLeft, setTimeLeft] = useState(null);

  useAntiCheatRestrictions({
    onScreenshotAttempt: () =>
      updateCheatingLog((prev) => ({
        screenshotAttemptCount: (prev.screenshotAttemptCount || 0) + 1,
      })),
  });

  useEffect(() => {
    if (userInfo) {
      updateCheatingLog({
        username: userInfo.name,
        email: userInfo.email,
      });
    }
  }, [userInfo]);

  // resultId ties this coding submission to the right MCQ attempt. Normally
  // it arrives via navigation state from the MCQ round; if that was lost
  // (e.g. a page refresh on the instructions page), fall back to looking up
  // this student's most recent attempt for this exam.
  useEffect(() => {
    if (resultId || !examId) return;

    const fetchLatestResultId = async () => {
      try {
        const response = await axiosInstance.get('/api/users/results/user', {
          withCredentials: true,
        });
        const match = response.data?.data?.find((r) => r.examId === examId);
        if (match) {
          setResultId(match._id);
        }
      } catch (error) {
        console.error('Error resolving exam attempt:', error);
      }
    };

    fetchLatestResultId();
  }, [resultId, examId]);

  // Fetch coding questions when component mounts
  useEffect(() => {
    const fetchCodingQuestions = async () => {
      try {
        setIsLoading(true);
        const response = await axiosInstance.get(`/api/coding/questions/exam/${examId}`, {
          withCredentials: true,
        });
        if (response.data.success && response.data.data?.length > 0) {
          const fetchedQuestions = response.data.data;
          setQuestions(fetchedQuestions);
          setActiveQuestionId(fetchedQuestions[0]._id);
          setAnswers(
            Object.fromEntries(
              fetchedQuestions.map((q) => [
                q._id,
                { code: `// ${q.description}\n\n// Write your code here...`, language: 'javascript' },
              ]),
            ),
          );
        } else {
          toast.error('No coding question found for this exam. Please contact your teacher.');
        }
      } catch (error) {
        console.error('Error fetching coding questions:', error);
        toast.error(error?.response?.data?.message || 'Failed to load coding question');
      } finally {
        setIsLoading(false);
      }
    };

    if (examId) {
      fetchCodingQuestions();
    }
  }, [examId]);

  const activeQuestion = questions.find((q) => q._id === activeQuestionId);
  const activeAnswer = answers[activeQuestionId] || { code: '', language: 'javascript' };

  const updateActiveAnswer = (patch) => {
    setAnswers((prev) => ({
      ...prev,
      [activeQuestionId]: { ...prev[activeQuestionId], ...patch },
    }));
  };

  // Coding-round timer, separate from the MCQ round's timer
  useEffect(() => {
    if (!selectedExam) return;
    setTimeLeft((selectedExam.codingDuration || 30) * 60);
  }, [selectedExam]);

  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      toast.warning("Time's up! Submitting your coding answers...");
      handleSubmit();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev === null ? null : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const runServerCode = async (language, code) => {
    let apiUrl;
    switch (language) {
      case 'python':
        apiUrl = '/run-python';
        break;
      case 'java':
        apiUrl = '/run-java';
        break;
      default:
        return { output: '', error: 'Unsupported language.' };
    }
    try {
      const response = await axiosInstance.post(apiUrl, { code }, { withCredentials: true });
      return { output: response.data.output || '', error: response.data.error || null };
    } catch (error) {
      return { output: '', error: 'Error running code.' };
    }
  };

  const runCode = async () => {
    setIsRunning(true);
    setExampleResults(null);
    try {
      if (isBrowserExecutable(activeAnswer.language)) {
        const result = await runCodeInBrowser(activeAnswer.code, activeAnswer.language);
        setOutput(result.error ? `Error: ${result.error}` : result.output || '(no output)');

        // Run again once per example so each gets its own `input` global and its own pass/fail
        if (activeQuestion?.examples?.length > 0) {
          const results = [];
          for (const example of activeQuestion.examples) {
            const exampleRun = await runCodeInBrowser(
              activeAnswer.code,
              activeAnswer.language,
              example.input,
            );
            results.push({
              actual: exampleRun.error ? `Error: ${exampleRun.error}` : exampleRun.output,
              pass: !exampleRun.error && checkOutputMatch(exampleRun.output, example.output),
            });
          }
          setExampleResults(results);
        }
      } else {
        const result = await runServerCode(activeAnswer.language, activeAnswer.code);
        setOutput(result.error || result.output);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const gradeAgainstHiddenTests = async (question, answer) => {
    if (!isBrowserExecutable(answer.language) || !question.testCases?.length) {
      return null;
    }
    let passed = 0;
    for (const testCase of question.testCases) {
      const result = await runCodeInBrowser(answer.code, answer.language, testCase.input);
      if (!result.error && checkOutputMatch(result.output, testCase.expectedOutput)) {
        passed += 1;
      }
    }
    return { passed, total: question.testCases.length };
  };

  const submitAllQuestions = async () => {
    if (!resultId) {
      throw new Error('Could not identify your exam attempt. Please restart the exam.');
    }

    for (const q of questions) {
      const answer = answers[q._id];
      if (!answer) continue;

      // JS/TS are graded here in the browser and the counts are reported to
      // the backend as a claim to check. Every other language has no
      // client-side interpreter, so the backend grades it authoritatively
      // against question.testCases - nothing to compute here for those.
      const summary = await gradeAgainstHiddenTests(q, answer);

      if (q._id === activeQuestionId && summary) {
        setHiddenTestSummary(summary);
      }

      await axiosInstance.post(
        '/api/coding/submit',
        {
          code: answer.code,
          language: answer.language,
          questionId: q._id,
          resultId,
          testCasesPassed: summary?.passed,
          testCasesTotal: summary?.total,
        },
        { withCredentials: true },
      );
    }
  };

  const handleSubmit = async () => {
    if (questions.length === 0) {
      toast.error('Questions not loaded properly. Please try again.');
      return;
    }

    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await submitAllQuestions();

      try {
        const logSnapshot = structuredClone(cheatingLog);
        const currentSwitches = parseInt(sessionStorage.getItem('tabSwitchCount'), 10) || 0;

        const updatedLog = {
          username: userInfo.name,
          email: userInfo.email,
          examId,
          resultId,

          noFaceCount: Number(logSnapshot.noFaceCount || 0),
          multipleFaceCount: Number(logSnapshot.multipleFaceCount || 0),
          cellPhoneCount: Number(logSnapshot.cellPhoneCount || 0),
          prohibitedObjectCount: Number(logSnapshot.prohibitedObjectCount || 0),
          tabSwitchCount: currentSwitches,
          screenshotAttemptCount: Number(logSnapshot.screenshotAttemptCount || 0),
          identityMismatchCount: Number(logSnapshot.identityMismatchCount || 0),
          screenShareViolationCount: Number(logSnapshot.screenShareViolationCount || 0),
          screenShareGranted: Boolean(logSnapshot.screenShareGranted),

          screenshots: [...(logSnapshot.screenshots ?? [])],
        };

        await saveCheatingLogMutation(updatedLog).unwrap();
        toast.success('Test submitted successfully!');
        navigate('/success');
      } catch (cheatingLogError) {
        console.error('Error saving cheating log:', cheatingLogError);
        toast.error('Test submitted but failed to save monitoring logs');
        navigate('/success');
      }
    } catch (error) {
      console.error('Error during submission:', error.response?.data || error);
      toast.error(
        error?.response?.data?.message || error?.data?.message || 'Failed to submit test',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await submitAllQuestions();
    } catch (error) {
      console.error('Error auto-submitting code:', error);
    }

    try {
      const logSnapshot = structuredClone(cheatingLog);
      const currentSwitches = parseInt(sessionStorage.getItem('tabSwitchCount'), 10) || 0;
      const updatedLog = {
        username: userInfo.name,
        email: userInfo.email,
        examId,
        resultId,

        noFaceCount: Number(logSnapshot.noFaceCount || 0),
        multipleFaceCount: Number(logSnapshot.multipleFaceCount || 0),
        cellPhoneCount: Number(logSnapshot.cellPhoneCount || 0),
        prohibitedObjectCount: Number(logSnapshot.prohibitedObjectCount || 0),
        tabSwitchCount: currentSwitches,
        screenshotAttemptCount: Number(logSnapshot.screenshotAttemptCount || 0),
        identityMismatchCount: Number(logSnapshot.identityMismatchCount || 0),
        screenShareViolationCount: Number(logSnapshot.screenShareViolationCount || 0),
        screenShareGranted: Boolean(logSnapshot.screenShareGranted),

        screenshots: [...(logSnapshot.screenshots ?? [])],
      };
      await saveCheatingLogMutation(updatedLog).unwrap();
      toast.error('Test automatically submitted due to multiple tab switches.');
      navigate('/success');
    } catch (error) {
      console.error('Error saving cheating log:', error);
      navigate('/success');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isStudent = userInfo && userInfo.role === 'student';

  // Single source of truth for ending the exam once the combined warning
  // total exceeds the limit - see useWarningAutoSubmit.
  useWarningAutoSubmit(handleAutoSubmit);

  return (
    <Box sx={{ p: 3, height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {isStudent && <ProctoringEnforcer />}
      {isLoading ? (
        <Box display="flex" justifyContent="center" alignItems="center" flex={1}>
          <CircularProgress />
        </Box>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No coding question found"
          subtitle="This exam does not have a coding question configured yet. Please contact your teacher."
        />
      ) : (
        <Grid container spacing={2} sx={{ flex: 1, minHeight: 0 }}>
          {/* Question Selector + Timer */}
          <Grid item xs={12}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
              {questions.length > 1 ? (
                <Tabs
                  value={activeQuestionId}
                  onChange={(e, value) => {
                    setActiveQuestionId(value);
                    setExampleResults(null);
                    setHiddenTestSummary(null);
                  }}
                  variant="scrollable"
                  scrollButtons="auto"
                >
                  {questions.map((q, index) => (
                    <Tab key={q._id} value={q._id} label={`Question ${index + 1}`} />
                  ))}
                </Tabs>
              ) : (
                <Box />
              )}
              {timeLeft !== null && (
                <Chip
                  icon={<Timer size={16} />}
                  label={formatTime(timeLeft)}
                  color={timeLeft <= 60 ? 'error' : 'primary'}
                  sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                />
              )}
            </Stack>
          </Grid>

          {/* Question Section */}
          <Grid item xs={12}>
            <Paper variant="outlined" sx={{ p: 2.5, mb: 1, borderRadius: '10px' }}>
              <Stack direction="row" spacing={1.5} alignItems="center" mb={1} color="primary.main">
                <Code2 size={20} />
                <Typography variant="h5" fontWeight={700} color="text.primary">
                  {activeQuestion?.question}
                </Typography>
              </Stack>
              <Typography variant="body1" color="text.secondary" mb={activeQuestion?.examples?.length ? 2 : 0}>
                {activeQuestion?.description}
              </Typography>

              {activeQuestion?.examples?.length > 0 && (
                <Box mb={activeQuestion?.constraints?.length ? 2 : 0}>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>
                    Examples
                  </Typography>
                  <Stack spacing={1}>
                    {activeQuestion.examples.map((example, index) => (
                      <Box key={index} sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: '8px' }}>
                        <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                          <Typography variant="body2" fontWeight={700}>
                            Example {index + 1}
                          </Typography>
                          {exampleResults?.[index] &&
                            (exampleResults[index].pass ? (
                              <Chip icon={<CheckCircle2 size={14} />} label="Passed" size="small" color="success" />
                            ) : (
                              <Chip icon={<XCircle size={14} />} label="Failed" size="small" color="error" />
                            ))}
                        </Stack>
                        <Typography variant="body2">
                          <strong>Input:</strong> {example.input}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Expected Output:</strong> {example.output}
                        </Typography>
                        {exampleResults?.[index] && (
                          <Typography variant="body2" color={exampleResults[index].pass ? 'success.main' : 'error.main'}>
                            <strong>Your Output:</strong> {exampleResults[index].actual || '(no output)'}
                          </Typography>
                        )}
                        {example.explanation && (
                          <Typography variant="body2" color="text.secondary">
                            <strong>Explanation:</strong> {example.explanation}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}

              {activeQuestion?.constraints?.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} mb={1}>
                    Constraints
                  </Typography>
                  <Stack spacing={0.5}>
                    {activeQuestion.constraints.map((constraint, index) => (
                      <Typography key={index} variant="body2" color="text.secondary">
                        - {constraint}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Main Content Area */}
          <Grid item xs={12} sx={{ display: 'flex', gap: 2, height: 'calc(100vh - 260px)' }}>
            {/* Code Editor Section */}
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ mb: 2 }}>
                <FormControl sx={{ minWidth: 200 }} size="small">
                  <InputLabel>Language</InputLabel>
                  <Select
                    value={activeAnswer.language}
                    label="Language"
                    onChange={(e) => {
                      updateActiveAnswer({ language: e.target.value });
                      setExampleResults(null);
                    }}
                  >
                    <MenuItem value="javascript">JavaScript</MenuItem>
                    <MenuItem value="typescript">TypeScript</MenuItem>
                    <MenuItem value="python">Python</MenuItem>
                    <MenuItem value="java">Java</MenuItem>
                  </Select>
                </FormControl>
                {!isBrowserExecutable(activeAnswer.language) && (
                  <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                    Live pass/fail preview isn't available for this language, but your final
                    submission will still be graded against all hidden test cases.
                  </Typography>
                )}
              </Box>

              <Box sx={{ flex: 1, minHeight: 0, height: 'calc(100% - 200px)', borderRadius: '10px', overflow: 'hidden' }}>
                <Editor
                  height="100%"
                  language={activeAnswer.language}
                  value={activeAnswer.code}
                  onChange={(value) => updateActiveAnswer({ code: value })}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </Box>

              {/* Output Section */}
              <Paper variant="outlined" sx={{ mt: 2, p: 2, height: '120px', overflow: 'auto', borderRadius: '10px' }}>
                <Stack direction="row" spacing={1} alignItems="center" mb={1} color="text.secondary">
                  <Terminal size={16} />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Output
                  </Typography>
                  {hiddenTestSummary && (
                    <Chip
                      size="small"
                      label={`${hiddenTestSummary.passed}/${hiddenTestSummary.total} hidden tests passed`}
                      color={hiddenTestSummary.passed === hiddenTestSummary.total ? 'success' : 'warning'}
                    />
                  )}
                </Stack>
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{output}</pre>
              </Paper>

              {/* Action Buttons */}
              <Stack direction="row" spacing={2} mt={2}>
                <Button
                  variant="outlined"
                  onClick={runCode}
                  startIcon={isRunning ? <CircularProgress size={16} /> : <Play size={16} />}
                  disabled={isRunning}
                  sx={{ minWidth: 120 }}
                >
                  {isRunning ? 'Running...' : 'Run Code'}
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSubmit}
                  startIcon={<Send size={16} />}
                  sx={{ minWidth: 120 }}
                >
                  Submit Test
                </Button>
              </Stack>
            </Box>

            {/* Webcam Section */}
            <Box sx={{ width: '320px', height: '240px', flexShrink: 0 }}>
              <Paper variant="outlined" sx={{ height: '100%', overflow: 'hidden', borderRadius: '10px' }}>
                <Webcam
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  cheatingLog={cheatingLog}
                  updateCheatingLog={updateCheatingLog}
                />
              </Paper>
            </Box>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
