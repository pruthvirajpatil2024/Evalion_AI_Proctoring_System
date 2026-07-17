import React, { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Stack,
  Grid,
  Autocomplete,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Divider,
} from '@mui/material';
import { Trash, FileText, CalendarClock, Users, Rocket, ListChecks, FolderDown } from 'lucide-react';
import CustomTextField from '../../../components/forms/theme-elements/CustomTextField';
import CodingQuestionForm from './CodingQuestionForm';
import McqQuestionsBuilder from './McqQuestionsBuilder';
import ImportQuestionsDialog from './ImportQuestionsDialog';

const SectionTitle = ({ icon: Icon, children }) => (
  <Stack direction="row" spacing={1} alignItems="center" mb={2} color="primary.main">
    <Icon size={18} />
    <Typography variant="h6" fontWeight={700} color="text.primary">
      {children}
    </Typography>
  </Stack>
);

const CreateExam = ({
  formik,
  title,
  subtitle,
  subtext,
  students = [],
  showQuestionSections = true,
  submitLabel = 'Create Exam',
}) => {
  const { values, errors, touched, handleBlur, handleChange, handleSubmit, setFieldValue } = formik;
  const [mcqImportOpen, setMcqImportOpen] = useState(false);
  const [codingImportOpen, setCodingImportOpen] = useState(false);

  const updateAssignedStudent = (studentId, patch) => {
    const updated = values.assignedStudents.map((as) =>
      as.studentId === studentId ? { ...as, ...patch } : as,
    );
    setFieldValue('assignedStudents', updated);
  };

  const handleImportMcq = (newQuestions) => {
    setFieldValue('mcqQuestions', [...(values.mcqQuestions || []), ...newQuestions]);
  };

  const handleImportCoding = (newCodingQuestions) => {
    setFieldValue('codingQuestions', [...(values.codingQuestions || []), ...newCodingQuestions]);
  };

  return (
    <>
      {title ? (
        <Typography fontWeight="700" variant="h2" mb={1}>
          {title}
        </Typography>
      ) : null}

      {subtext}

      <Box
        component="form"
        sx={{
          '& .MuiOutlinedInput-root': { borderRadius: '6px' },
          '& .MuiButton-root': { borderRadius: '6px' },
          '& .MuiChip-root': { borderRadius: '6px' },
        }}
      >
        <SectionTitle icon={FileText}>Exam Details</SectionTitle>
        <Grid container spacing={2} mb={4}>
          <Grid item xs={12}>
            <CustomTextField
              id="examName"
              name="examName"
              label="Exam Name"
              variant="outlined"
              fullWidth
              value={values.examName}
              onChange={handleChange}
              error={touched.examName && Boolean(errors.examName)}
              helperText={touched.examName && errors.examName}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomTextField
              id="duration"
              name="duration"
              label="MCQ Duration (minutes)"
              variant="outlined"
              fullWidth
              inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
              value={values.duration}
              onChange={(e) => setFieldValue('duration', e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={handleBlur}
              error={touched.duration && Boolean(errors.duration)}
              helperText={touched.duration && errors.duration}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomTextField
              id="codingDuration"
              name="codingDuration"
              label="Coding Duration (minutes)"
              variant="outlined"
              fullWidth
              inputProps={{ inputMode: 'numeric', pattern: '[0-9]*' }}
              value={values.codingDuration}
              onChange={(e) => setFieldValue('codingDuration', e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={handleBlur}
              error={touched.codingDuration && Boolean(errors.codingDuration)}
              helperText={touched.codingDuration && errors.codingDuration}
            />
          </Grid>
        </Grid>

        <SectionTitle icon={CalendarClock}>Schedule</SectionTitle>
        <Grid container spacing={2} mb={4}>
          <Grid item xs={12} sm={6}>
            <CustomTextField
              id="liveDate"
              name="liveDate"
              label="Live Date and Time"
              type="datetime-local"
              variant="outlined"
              fullWidth
              value={values.liveDate}
              onChange={handleChange}
              error={touched.liveDate && Boolean(errors.liveDate)}
              helperText={touched.liveDate && errors.liveDate}
              InputLabelProps={{
                shrink: true,
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <CustomTextField
              id="deadDate"
              name="deadDate"
              label="Dead Date and Time"
              type="datetime-local"
              variant="outlined"
              fullWidth
              value={values.deadDate}
              onChange={handleChange}
              error={touched.deadDate && Boolean(errors.deadDate)}
              helperText={touched.deadDate && errors.deadDate}
              InputLabelProps={{
                shrink: true,
              }}
            />
          </Grid>
        </Grid>

        <SectionTitle icon={Users}>Assign Students & Attempt Limits</SectionTitle>
        <Box mb={values.assignedStudents?.length > 0 ? 2 : 4}>
          <Autocomplete
            multiple
            id="assign-students-autocomplete"
            options={students}
            getOptionLabel={(option) => `${option.name} (${option.email})`}
            value={students.filter(s => values.assignedStudents?.some(as => as.studentId === s._id)) || []}
            onChange={(event, newValue) => {
              const existingByStudentId = new Map(
                (values.assignedStudents || []).map((as) => [as.studentId, as]),
              );
              const updated = newValue.map((student) => {
                const existing = existingByStudentId.get(student._id);
                return {
                  studentId: student._id,
                  studentEmail: student.email,
                  studentName: student.name,
                  // Keep the existing attempt limit if this student was already assigned
                  attemptsAllowed: existing?.attemptsAllowed ?? 1,
                };
              });
              setFieldValue('assignedStudents', updated);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                variant="outlined"
                label="Search and Select Students"
                placeholder="Select Students"
              />
            )}
          />
        </Box>

        {values.assignedStudents && values.assignedStudents.length > 0 && (
          <TableContainer component={Paper} variant="outlined" sx={{ mb: 4, borderRadius: '6px', overflow: 'hidden' }}>
            <Table size="small">
              <TableHead sx={{ backgroundColor: 'action.hover' }}>
                <TableRow>
                  <TableCell><strong>Student Name</strong></TableCell>
                  <TableCell><strong>Email</strong></TableCell>
                  <TableCell align="center" style={{ width: '140px' }}><strong>Attempts Allowed</strong></TableCell>
                  <TableCell align="right" style={{ width: '80px' }}><strong>Action</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {values.assignedStudents.map((as) => (
                  <TableRow key={as.studentId} hover>
                    <TableCell>{as.studentName}</TableCell>
                    <TableCell>{as.studentEmail}</TableCell>
                    <TableCell align="center">
                      <TextField
                        type="number"
                        size="small"
                        value={as.attemptsAllowed ?? 1}
                        inputProps={{ min: 1, style: { textAlign: 'center' } }}
                        sx={{ width: '80px' }}
                        onChange={(e) => {
                          const value = parseInt(e.target.value, 10);
                          updateAssignedStudent(as.studentId, {
                            attemptsAllowed: Number.isNaN(value) || value < 1 ? 1 : value,
                          });
                        }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        color="error"
                        onClick={() => {
                          const updated = values.assignedStudents.filter(item => item.studentId !== as.studentId);
                          setFieldValue('assignedStudents', updated);
                        }}
                      >
                        <Trash size={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {showQuestionSections && (
          <>
            <Divider sx={{ mb: 4 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <SectionTitle icon={ListChecks}>MCQ Questions</SectionTitle>
              <Button
                variant="outlined"
                size="small"
                startIcon={<FolderDown size={16} />}
                onClick={() => setMcqImportOpen(true)}
              >
                Import MCQ
              </Button>
            </Stack>
            <Box mb={4}>
              <McqQuestionsBuilder formik={formik} />
              {touched.mcqQuestions && errors.mcqQuestions && (
                <Typography variant="caption" color="error.main" display="block" mt={1}>
                  {errors.mcqQuestions}
                </Typography>
              )}
            </Box>

            <Divider sx={{ mb: 4 }} />

            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <SectionTitle icon={FolderDown}>Coding Questions</SectionTitle>
              <Button
                variant="outlined"
                size="small"
                startIcon={<FolderDown size={16} />}
                onClick={() => setCodingImportOpen(true)}
              >
                Import Coding
              </Button>
            </Stack>
            <CodingQuestionForm formik={formik} />
            {touched.codingQuestions && errors.codingQuestions && (
              <Typography variant="caption" color="error.main" display="block" mt={1}>
                {errors.codingQuestions}
              </Typography>
            )}

            <ImportQuestionsDialog
              open={mcqImportOpen}
              onClose={() => setMcqImportOpen(false)}
              onImportMcq={handleImportMcq}
              mode="mcq"
            />
            <ImportQuestionsDialog
              open={codingImportOpen}
              onClose={() => setCodingImportOpen(false)}
              onImportCoding={handleImportCoding}
              mode="coding"
            />
          </>
        )}

        <Button
          color="primary"
          variant="contained"
          size="large"
          fullWidth
          type="submit"
          disabled={formik.isSubmitting}
          onClick={handleSubmit}
          startIcon={<Rocket size={18} />}
          sx={{ mt: 1, py: 1.4, fontWeight: 600 }}
        >
          {submitLabel}
        </Button>
      </Box>

      {subtitle}
    </>
  );
};

export default CreateExam;
