import React, { useEffect, useState } from 'react';
import { Card, Box, CircularProgress } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { PencilLine } from 'lucide-react';
import PageContainer from 'src/components/container/PageContainer';
import PageHeader from 'src/components/shared/PageHeader';
import EmptyState from 'src/components/shared/EmptyState';
import ExamForm from './components/ExamForm';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { toast } from 'react-toastify';
import { useGetExamsQuery, useUpdateExamMutation } from '../../slices/examApiSlice.js';
import axiosInstance from '../../axios';

const examValidationSchema = yup.object({
  examName: yup.string().required('Exam Name is required'),
  duration: yup
    .number()
    .typeError('MCQ Duration must be a number')
    .integer('MCQ Duration must be an integer')
    .min(1, 'MCQ Duration must be at least 1 minute')
    .required('MCQ Duration is required'),
  codingDuration: yup
    .number()
    .typeError('Coding Duration must be a number')
    .integer('Coding Duration must be an integer')
    .min(1, 'Coding Duration must be at least 1 minute')
    .required('Coding Duration is required'),
  liveDate: yup.date().required('Live Date and Time is required'),
  deadDate: yup.date().required('Dead Date and Time is required'),
});

// Convert a stored ISO date string into the "YYYY-MM-DDTHH:mm" format
// datetime-local inputs expect, preserving the original local wall-clock time.
const toDatetimeLocal = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
};

const EditExamPage = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [updateExam] = useUpdateExamMutation();
  const { data: exams, isLoading: isExamsLoading } = useGetExamsQuery();
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const { data } = await axiosInstance.get('/api/users/students');
        setStudents(data);
      } catch (error) {
        console.error('Error fetching students:', error);
        toast.error('Failed to load students list');
      }
    };
    fetchStudents();
  }, []);

  const exam = exams?.find((e) => e.examId === examId);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      examName: exam?.examName || '',
      duration: exam?.duration || '',
      codingDuration: exam?.codingDuration || '',
      liveDate: toDatetimeLocal(exam?.liveDate),
      deadDate: toDatetimeLocal(exam?.deadDate),
      assignedStudents: exam?.assignedStudents || [],
    },
    validationSchema: examValidationSchema,
    onSubmit: async (values) => {
      try {
        await updateExam({ examId, ...values }).unwrap();
        toast.success('Exam updated successfully');
        navigate('/exam');
      } catch (err) {
        toast.error(err?.data?.message || err.error || 'Failed to update exam');
      }
    },
  });

  return (
    <PageContainer title="Edit Exam" description="Edit exam details and assigned students">
      <PageHeader
        icon={PencilLine}
        title="Edit Exam"
        subtitle="Update schedule, and manage who can take this exam and how many attempts they get."
      />
      <Card elevation={2} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: '8px' }}>
        {isExamsLoading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : !exam ? (
          <EmptyState
            icon={PencilLine}
            title="Exam not found"
            subtitle="This exam may have been deleted. Go back and pick another one from the list."
          />
        ) : (
          <ExamForm
            formik={formik}
            students={students}
            showQuestionSections={false}
            submitLabel="Save Changes"
          />
        )}
      </Card>
    </PageContainer>
  );
};

export default EditExamPage;
