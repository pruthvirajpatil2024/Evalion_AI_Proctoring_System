import React, { useState, useEffect } from 'react';
import {
  Grid,
  Box,
  Card,
  CardContent,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import Chart from 'react-apexcharts';
import { Download, AlertTriangle, UserCheck, ShieldAlert, Award } from 'lucide-react';
import { useGetExamsQuery, useGetAllResultsQuery } from 'src/slices/examApiSlice';
import { useGetCheatingLogsQuery } from 'src/slices/cheatingLogApiSlice';
import PageContainer from 'src/components/container/PageContainer';
import DashboardCard from 'src/components/shared/DashboardCard';
import { jsPDF } from 'jspdf';
import { getTotalWarnings, WARNING_AUTO_SUBMIT_THRESHOLD } from 'src/utils/warningTotal';

// Helper to resolve Uploadcare CDN URLs
const resolveUploadcareUrl = (url) => {
  if (!url) return '';
  if (url.includes('ucarecd.net') || url.includes('-/preview')) {
    return url;
  }
  const match = url.match(/([a-f0-9-]{36})/i);
  if (!match) return url;
  const fileId = match[1];
  const CDN_BASE = 'https://2c4f6r8c52.ucarecd.net';
  return `${CDN_BASE}/${fileId}/`;
};

// Helper to convert Image URL to Base64 (for embedding in PDF)
const getBase64ImageFromUrl = async (imageUrl) => {
  try {
    const resolvedUrl = resolveUploadcareUrl(imageUrl);
    const res = await fetch(resolvedUrl, { mode: 'cors' });
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.error('Error fetching image for base64:', err);
    return null;
  }
};

const TeacherDashboard = () => {
  const [selectedExamId, setSelectedExamId] = useState('all');
  const [pdfLoadingStudentId, setPdfLoadingStudentId] = useState(null);

  // Fetch all exams
  const { data: exams = [], isLoading: examsLoading } = useGetExamsQuery();

  // Fetch all results
  const { data: allResultsData, isLoading: resultsLoading, refetch: refetchResults } = useGetAllResultsQuery();
  const allResults = allResultsData?.data || [];

  // Fetch cheating logs for selected exam (if one is selected, else we'll fetch them individually or use a fallback)
  // To get cheating logs for all exams, we can fetch them per exam
  const { data: cheatingLogs = [], refetch: refetchLogs } = useGetCheatingLogsQuery(
    selectedExamId !== 'all' ? selectedExamId : 'all',
    { skip: selectedExamId === 'all' }
  );

  // If "all" is selected, we need all cheating logs.
  // The backend API `getCheatingLogsByExamId` only supports examId.
  // So if "all" is selected, we can aggregate from the results or fetch logs individually.
  // But wait! We can also fetch the logs for the specific exam when selected.
  // Let's handle loading state elegantly.
  const [aggregatedLogs, setAggregatedLogs] = useState([]);
  const [isAggregatingLogs, setIsAggregatingLogs] = useState(false);

  useEffect(() => {
    refetchResults();
  }, [refetchResults]);

  useEffect(() => {
    const fetchAllLogs = async () => {
      if (selectedExamId === 'all') {
        setIsAggregatingLogs(true);
        try {
          const logsPromises = exams.map(async (exam) => {
            const res = await fetch(`/api/users/cheatingLogs/${exam.examId}`);
            if (res.ok) {
              return res.json();
            }
            return [];
          });
          const resolvedLogs = await Promise.all(logsPromises);
          setAggregatedLogs(resolvedLogs.flat());
        } catch (err) {
          console.error('Error aggregating cheating logs:', err);
        } finally {
          setIsAggregatingLogs(false);
        }
      } else {
        refetchLogs();
      }
    };

    if (exams.length > 0) {
      fetchAllLogs();
    }
  }, [selectedExamId, exams, refetchLogs]);

  const activeLogs = selectedExamId === 'all' ? aggregatedLogs : cheatingLogs;

  // A student can have multiple attempts of the same exam, each with its own
  // CheatingLog. Matching by email alone (the old behavior) always returned
  // the same log for every attempt - match by resultId first so each
  // attempt gets its own proctoring record. For legacy logs saved before
  // resultId existed, fall back to the log (without a resultId) whose
  // createdAt is closest to this attempt's - a cheating log is always saved
  // within seconds of its Result, so this is a much better guess than
  // "whichever matches first," though it can't be perfect for old data since
  // the link was never actually captured at save time.
  const findStudentLog = (logs, result) => {
    const byAttempt = result?._id && logs.find((log) => log.resultId && String(log.resultId) === String(result._id));
    if (byAttempt) return byAttempt;

    const candidates = logs.filter(
      (log) =>
        !log.resultId &&
        log.email?.toLowerCase() === result?.userId?.email?.toLowerCase() &&
        log.examId === result?.examId,
    );
    if (candidates.length <= 1) return candidates[0];

    const resultTime = new Date(result?.createdAt).getTime();
    return candidates.reduce((closest, log) => {
      const diff = Math.abs(new Date(log.createdAt).getTime() - resultTime);
      const closestDiff = Math.abs(new Date(closest.createdAt).getTime() - resultTime);
      return diff < closestDiff ? log : closest;
    });
  };

  // Loading indicator
  if (examsLoading || resultsLoading || isAggregatingLogs) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  // Filter results for selected exam
  const filteredResults = selectedExamId === 'all'
    ? allResults
    : allResults.filter(r => r.examId === selectedExamId);

  // Calculate statistics
  const totalSubmissions = filteredResults.length;
  const averageScore = totalSubmissions > 0
    ? filteredResults.reduce((acc, curr) => acc + (curr.percentage || 0), 0) / totalSubmissions
    : 0;

  const totalTabSwitches = activeLogs.reduce((acc, curr) => acc + (curr.tabSwitchCount || 0), 0);
  const totalNoFace = activeLogs.reduce((acc, curr) => acc + (curr.noFaceCount || 0), 0);
  const totalMultiFace = activeLogs.reduce((acc, curr) => acc + (curr.multipleFaceCount || 0), 0);
  const totalCellPhone = activeLogs.reduce((acc, curr) => acc + (curr.cellPhoneCount || 0), 0);
  const totalProhibited = activeLogs.reduce((acc, curr) => acc + (curr.prohibitedObjectCount || 0), 0);
  const totalScreenshotAttempts = activeLogs.reduce((acc, curr) => acc + (curr.screenshotAttemptCount || 0), 0);
  const totalFlags = totalTabSwitches + totalNoFace + totalMultiFace + totalCellPhone + totalProhibited + totalScreenshotAttempts;

  // Chart 1: Scores distribution or Average Score per Exam
  let chart1Options = {};
  let chart1Series = [];
  let chart1Type = 'bar';

  if (selectedExamId === 'all') {
    // Show average score per exam
    const examAverages = exams.map(exam => {
      const examRes = allResults.filter(r => r.examId === exam.examId);
      const avg = examRes.length > 0
        ? examRes.reduce((acc, curr) => acc + (curr.totalScore || (curr.totalMarks + (curr.codingMarks || 0))), 0) / examRes.length
        : 0;
      return { name: exam.examName, avg: Math.round(avg) };
    });

    chart1Options = {
      chart: { id: 'exams-avg-scores', toolbar: { show: false } },
      xaxis: { categories: examAverages.map(e => e.name) },
      colors: ['#5D87FF'],
      plotOptions: { bar: { borderRadius: 4, horizontal: false, columnWidth: '40%' } },
      dataLabels: { enabled: true },
      title: { text: 'Average Score per Exam', style: { fontSize: '16px', fontWeight: 600 } }
    };
    chart1Series = [{ name: 'Average Score', data: examAverages.map(e => e.avg) }];
  } else {
    // Show score range distribution for selected exam
    const scoreRanges = { '0-25%': 0, '26-50%': 0, '51-75%': 0, '76-100%': 0 };
    filteredResults.forEach(r => {
      const percent = r.percentage || 0;
      if (percent <= 25) scoreRanges['0-25%']++;
      else if (percent <= 50) scoreRanges['26-50%']++;
      else if (percent <= 75) scoreRanges['51-75%']++;
      else scoreRanges['76-100%']++;
    });

    chart1Options = {
      chart: { id: 'exam-score-distribution', toolbar: { show: false } },
      xaxis: { categories: Object.keys(scoreRanges) },
      colors: ['#49BEFF'],
      plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
      title: { text: 'Score Distribution (Percentage)', style: { fontSize: '16px', fontWeight: 600 } }
    };
    chart1Series = [{ name: 'Number of Students', data: Object.values(scoreRanges) }];
  }

  // Chart 2: Donut of Cheating Detections
  const donutOptions = {
    chart: { type: 'donut' },
    labels: ['Tab Switches', 'No Face Visible', 'Multiple Faces', 'Cell Phone', 'Prohibited Object', 'Screenshot Attempts'],
    colors: ['#FA896B', '#FFAE1F', '#5D87FF', '#49BEFF', '#13DEB9', '#7C8FAC'],
    legend: { position: 'bottom' },
    title: { text: 'Proctoring Flags Breakdown', align: 'center', style: { fontSize: '16px', fontWeight: 600 } },
    plotOptions: { pie: { donut: { size: '65%' } } }
  };
  const donutSeries = [totalTabSwitches, totalNoFace, totalMultiFace, totalCellPhone, totalProhibited, totalScreenshotAttempts];

  // PDF Download handler
  const downloadReport = async (result) => {
    setPdfLoadingStudentId(result._id);
    try {
      const studentLog = findStudentLog(activeLogs, result);
      const examName = exams.find(e => e.examId === result.examId)?.examName || 'Exam';
      
      const doc = new jsPDF();
      const primaryColor = [93, 135, 255]; // #5D87FF
      const darkColor = [42, 53, 71]; // #2A3547

      // Banner Header
      doc.setFillColor(...primaryColor);
      doc.rect(0, 0, 210, 40, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('EVALION PROCTORING REPORT', 14, 25);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 140, 25);

      // Student and Exam Details
      doc.setTextColor(...darkColor);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Student & Exam Details', 14, 55);

      doc.setLineWidth(0.5);
      doc.setDrawColor(229, 234, 239);
      doc.line(14, 58, 196, 58);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Student Name: ${result.userId?.name || 'N/A'}`, 14, 68);
      doc.text(`Student Email: ${result.userId?.email || 'N/A'}`, 14, 74);
      doc.text(`Exam Name: ${examName}`, 14, 80);
      doc.text(`Attempt Date: ${new Date(result.createdAt).toLocaleString()}`, 14, 86);

      // Scores
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Performance Score Details', 14, 102);
      doc.line(14, 105, 196, 105);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`MCQ Score: ${result.totalMarks} Marks (${result.percentage?.toFixed(1) || 0}%)`, 14, 115);
      doc.text(`Coding Score: ${result.codingMarks || 0} Marks`, 14, 121);
      doc.text(`Total Aggregated Score: ${result.totalScore || (result.totalMarks + (result.codingMarks || 0))} Marks`, 14, 127);

      const codingSub = result.codingSubmissions?.[0];
      if (codingSub) {
        doc.text(`Coding Submission Status: ${codingSub.status?.toUpperCase() || 'SUBMITTED'}`, 14, 133);
        doc.text(`Coding Language: ${codingSub.language || 'N/A'}`, 14, 139);
      } else {
        doc.text('Coding Submission: No Submission', 14, 133);
      }

      // Proctoring Log summary
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Proctoring Logs Summary', 14, 155);
      doc.line(14, 158, 196, 158);

      const log = studentLog || {
        tabSwitchCount: 0,
        noFaceCount: 0,
        multipleFaceCount: 0,
        cellPhoneCount: 0,
        prohibitedObjectCount: 0,
        identityMismatchCount: 0,
        screenShareViolationCount: 0,
        screenShareGranted: false,
        screenshots: []
      };

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Tab Switch Violations: ${log.tabSwitchCount}`, 14, 168);
      doc.text(`No Face Detected Count: ${log.noFaceCount}`, 14, 174);
      doc.text(`Multiple Faces Detected: ${log.multipleFaceCount}`, 14, 180);
      doc.text(`Cell Phone Detections: ${log.cellPhoneCount}`, 14, 186);
      doc.text(`Prohibited Object Detections: ${log.prohibitedObjectCount}`, 14, 192);
      doc.text(`Identity Mismatch Detections: ${log.identityMismatchCount || 0}`, 14, 198);
      doc.text(`Screen Sharing: ${log.screenShareGranted ? 'Granted' : 'Not Granted'}`, 14, 204);
      doc.text(`Screen Share Violations: ${log.screenShareViolationCount || 0}`, 14, 210);

      const totalWarnings = getTotalWarnings(log);
      doc.setFont('helvetica', 'bold');
      if (totalWarnings > WARNING_AUTO_SUBMIT_THRESHOLD) {
        doc.setTextColor(250, 137, 107); // error/warning
        doc.text(
          `TOTAL WARNINGS SENT: ${totalWarnings} (Test Auto-Ended - Warning Limit Exceeded)`,
          14,
          220,
        );
      } else if (totalWarnings > 0) {
        doc.setTextColor(250, 137, 107); // error/warning
        doc.text(`TOTAL WARNINGS SENT: ${totalWarnings} (Action Recommended / Potential Misconduct)`, 14, 220);
      } else {
        doc.setTextColor(19, 222, 185); // success
        doc.text('TOTAL WARNINGS SENT: 0 (Clean & Verified Attempt)', 14, 220);
      }
      doc.setTextColor(...darkColor);

      // Screenshots Evidence Section
      if (log.screenshots && log.screenshots.length > 0) {
        doc.addPage();
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Proctoring Evidence Screenshots', 14, 20);
        doc.line(14, 23, 196, 23);

        let yPos = 30;
        for (let i = 0; i < log.screenshots.length; i++) {
          const img = log.screenshots[i];
          
          if (yPos + 80 > 285) {
            doc.addPage();
            yPos = 20;
          }

          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.text(`Evidence #${i + 1} - Type: ${img.type} - Detected At: ${new Date(img.detectedAt).toLocaleString()}`, 14, yPos);

          try {
            const base64Img = await getBase64ImageFromUrl(img.url);
            if (base64Img) {
              doc.addImage(base64Img, 'JPEG', 14, yPos + 4, 90, 65);
              yPos += 75;
            } else {
              doc.setFont('helvetica', 'italic');
              doc.text(`[Screenshot load failed: ${img.url}]`, 14, yPos + 10);
              yPos += 20;
            }
          } catch (err) {
            console.error('Failed to add image to PDF:', err);
            doc.setFont('helvetica', 'italic');
            doc.text('[Failed to render image payload]', 14, yPos + 10);
            yPos += 20;
          }
        }
      }

      doc.save(`Evalion_Report_${result.userId?.name || 'Student'}_${examName}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setPdfLoadingStudentId(null);
    }
  };

  return (
    <PageContainer title="Teacher Dashboard" description="Overview of student performance and proctoring analytics">
      <Grid container spacing={3}>
        {/* Exam Selection Header */}
        <Grid item xs={12}>
          <Card elevation={2} sx={{ borderRadius: '12px' }}>
            <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="h3" fontWeight={700} color="text.primary">
                  {selectedExamId === 'all' ? 'All Exams Analytics' : `${exams.find(e => e.examId === selectedExamId)?.examName} Analytics`}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Monitor exam submissions, score distributions, and real-time proctoring security flags.
                </Typography>
              </Box>
              <FormControl sx={{ minWidth: 250 }}>
                <InputLabel id="exam-select-label">Select Exam</InputLabel>
                <Select
                  labelId="exam-select-label"
                  id="exam-select"
                  value={selectedExamId}
                  label="Select Exam"
                  onChange={(e) => setSelectedExamId(e.target.value)}
                >
                  <MenuItem value="all">All Exams</MenuItem>
                  {exams.map((exam) => (
                    <MenuItem key={exam._id} value={exam.examId}>
                      {exam.examName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>

        {/* KPI Metrics */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'primary.light', borderRadius: '12px', border: '1px solid rgba(93, 135, 255, 0.2)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                    Submissions
                  </Typography>
                  <Typography variant="h2" fontWeight={700} color="primary.main" mt={1}>
                    {totalSubmissions}
                  </Typography>
                </Box>
                <Box p={1.5} bgcolor="primary.main" borderRadius="8px" color="white" display="flex">
                  <UserCheck size={24} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'warning.light', borderRadius: '12px', border: '1px solid rgba(255, 174, 31, 0.2)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                    Average Score
                  </Typography>
                  <Typography variant="h2" fontWeight={700} color="warning.main" mt={1}>
                    {averageScore.toFixed(1)}%
                  </Typography>
                </Box>
                <Box p={1.5} bgcolor="warning.main" borderRadius="8px" color="white" display="flex">
                  <Award size={24} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'error.light', borderRadius: '12px', border: '1px solid rgba(250, 137, 107, 0.2)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                    Proctoring Flags
                  </Typography>
                  <Typography variant="h2" fontWeight={700} color="error.main" mt={1}>
                    {totalFlags}
                  </Typography>
                </Box>
                <Box p={1.5} bgcolor="error.main" borderRadius="8px" color="white" display="flex">
                  <ShieldAlert size={24} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: 'success.light', borderRadius: '12px', border: '1px solid rgba(19, 222, 185, 0.2)' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                    Cheating Screenshots
                  </Typography>
                  <Typography variant="h2" fontWeight={700} color="success.main" mt={1}>
                    {activeLogs.reduce((acc, curr) => acc + (curr.screenshots?.length || 0), 0)}
                  </Typography>
                </Box>
                <Box p={1.5} bgcolor="success.main" borderRadius="8px" color="white" display="flex">
                  <AlertTriangle size={24} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts Row */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: '12px', height: '100%' }}>
            <CardContent>
              <Chart options={chart1Options} series={chart1Series} type={chart1Type} height={320} />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: '12px', height: '100%' }}>
            <CardContent>
              {totalFlags > 0 ? (
                <Chart options={donutOptions} series={donutSeries} type="donut" height={320} />
              ) : (
                <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="320px">
                  <UserCheck size={64} color="#13DEB9" style={{ marginBottom: '16px' }} />
                  <Typography variant="h5" fontWeight={600} color="text.secondary">
                    No Proctoring Flags
                  </Typography>
                  <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ maxWidth: '250px', mt: 1 }}>
                    All students are taking exams without any detected violations.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Student Score Details Table */}
        <Grid item xs={12}>
          <DashboardCard title="Student Score Details & Proctoring Reports">
            {filteredResults.length === 0 ? (
              <Box py={5} textAlign="center">
                <Typography variant="body1" color="text.secondary">
                  No exam submissions found.
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: '12px' }}>
                <Table>
                  <TableHead sx={{ backgroundColor: 'action.hover' }}>
                    <TableRow>
                      <TableCell><strong>Student</strong></TableCell>
                      <TableCell><strong>Email</strong></TableCell>
                      {selectedExamId === 'all' && <TableCell><strong>Exam</strong></TableCell>}
                      <TableCell align="center"><strong>MCQ Score</strong></TableCell>
                      <TableCell align="center"><strong>Coding Score</strong></TableCell>
                      <TableCell align="center"><strong>Coding Status</strong></TableCell>
                      <TableCell align="center"><strong>Aggregated Score</strong></TableCell>
                      <TableCell align="center"><strong>Proctoring Flags</strong></TableCell>
                      <TableCell align="center"><strong>Report</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredResults.map((res) => {
                      const examName = exams.find(e => e.examId === res.examId)?.examName || 'N/A';
                      const studentLog = findStudentLog(activeLogs, res);
                      const flagsCount = studentLog
                        ? (studentLog.tabSwitchCount + studentLog.noFaceCount + studentLog.multipleFaceCount + studentLog.cellPhoneCount + studentLog.prohibitedObjectCount)
                        : 0;

                      return (
                        <TableRow key={res._id} hover>
                          <TableCell>{res.userId?.name || 'N/A'}</TableCell>
                          <TableCell>{res.userId?.email || 'N/A'}</TableCell>
                          {selectedExamId === 'all' && <TableCell>{examName}</TableCell>}
                          <TableCell align="center">
                            {res.totalMarks} ({res.percentage?.toFixed(1) || 0}%)
                          </TableCell>
                          <TableCell align="center">{res.codingMarks || 0}</TableCell>
                          <TableCell align="center">
                            <span style={{
                              padding: '4px 8px',
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              backgroundColor: res.codingSubmissions?.[0]?.status === 'passed' ? '#E6FFFA' : '#FDEDE8',
                              color: res.codingSubmissions?.[0]?.status === 'passed' ? '#13DEB9' : '#FA896B'
                            }}>
                              {res.codingSubmissions?.[0]?.status?.toUpperCase() || 'NO SUBMISSION'}
                            </span>
                          </TableCell>
                          <TableCell align="center">
                            <strong>{res.totalScore || (res.totalMarks + (res.codingMarks || 0))}</strong>
                          </TableCell>
                          <TableCell align="center">
                            {flagsCount > 0 ? (
                              <Tooltip title="View proctoring details">
                                <span style={{
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: 600,
                                  backgroundColor: '#FDEDE8',
                                  color: '#FA896B',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}>
                                  <AlertTriangle size={12} /> {flagsCount} flags
                                </span>
                              </Tooltip>
                            ) : (
                              <span style={{ fontSize: '0.75rem', color: '#13DEB9', fontWeight: 600 }}>
                                Clean
                              </span>
                            )}
                          </TableCell>
                          <TableCell align="center">
                            <Button
                              variant="outlined"
                              size="small"
                              color="primary"
                              startIcon={pdfLoadingStudentId === res._id ? <CircularProgress size={14} /> : <Download size={14} />}
                              onClick={() => downloadReport(res)}
                              disabled={pdfLoadingStudentId === res._id}
                            >
                              Report
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </DashboardCard>
        </Grid>
      </Grid>
    </PageContainer>
  );
};

export default TeacherDashboard;
