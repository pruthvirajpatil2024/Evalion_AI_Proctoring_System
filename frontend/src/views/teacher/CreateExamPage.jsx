import React, { useState, useEffect } from 'react';
import { Card } from '@mui/material';
import { FilePlus2 } from 'lucide-react';
import PageContainer from 'src/components/container/PageContainer';
import PageHeader from 'src/components/shared/PageHeader';
import ExamForm from './components/ExamForm';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { useCreateExamMutation, useCreateQuestionMutation } from '../../slices/examApiSlice.js';
import axiosInstance from '../../axios';

const examValidationSchema = yup.object({
  examName: yup.string().required('Exam Name is required'),
  mcqQuestions: yup
    .array()
    .min(1, 'Add at least one MCQ question')
    .required('Add at least one MCQ question'),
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
  codingQuestions: yup
    .array()
    .min(1, 'Add at least one coding question')
    .required('Add at least one coding question'),
});

const CreateExamPage = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [createExam, { isLoading }] = useCreateExamMutation();
  const [createQuestion] = useCreateQuestionMutation();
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

  const initialExamValues = {
    examName: '',
    duration: '',
    codingDuration: '',
    liveDate: '',
    deadDate: '',
    mcqQuestions: [],
    codingQuestions: [],
    assignedStudents: [],
  };

  const handleSubmit = async (values) => {
    try {
      // First create the exam - totalQuestions is derived from the MCQ questions added, not entered manually
      const examResponse = await createExam({
        ...values,
        totalQuestions: values.mcqQuestions.length,
      }).unwrap();
      console.log('Exam Response:', examResponse);

      if (examResponse) {
        // Get exam ID from response (handle different possible formats)
        const examId = examResponse.examId || examResponse._id || examResponse.id;

        if (!examId) {
          console.error('No exam ID found in response:', examResponse);
          toast.error('Failed to get exam ID');
          return;
        }

        // Then create each MCQ question for this exam
        try {
          for (const mcqQuestion of values.mcqQuestions) {
            await createQuestion({ ...mcqQuestion, examId }).unwrap();
          }
        } catch (mcqError) {
          console.error('MCQ Question Error:', mcqError);
          toast.error(mcqError?.data?.message || 'Failed to add one or more MCQ questions');
        }

        // Then create each coding question for this exam
        try {
          for (const codingQuestion of values.codingQuestions) {
            await axiosInstance.post(
              '/api/coding/question',
              {
                question: codingQuestion.question,
                description: codingQuestion.description,
                examples: codingQuestion.examples || [],
                constraints: codingQuestion.constraints || [],
                testCases: codingQuestion.testCases || [],
                marks: codingQuestion.marks || 10,
                examId,
              },
              { withCredentials: true },
            );
          }
          toast.success('Exam, MCQ questions, and coding questions created successfully');
          formik.resetForm();
        } catch (codingError) {
          console.error('Coding Question Error:', codingError.response?.data || codingError);
          toast.error(codingError.response?.data?.message || 'Failed to add one or more coding questions');
        }
      }
    } catch (err) {
      console.error('Exam Creation Error:', err);
      toast.error(err?.data?.message || err.error || 'Failed to create exam');
    }
  };

  const formik = useFormik({
    initialValues: initialExamValues,
    validationSchema: examValidationSchema,
    onSubmit: handleSubmit,
  });

  return (
    <PageContainer title="Create Exam" description="Create a new exam">
      <PageHeader
        icon={FilePlus2}
        title="Create Exam"
        subtitle="Set up exam details, assign students, and add the MCQ and coding questions."
      />
      <Card elevation={2} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: '8px' }}>
        <ExamForm formik={formik} students={students} />
      </Card>
    </PageContainer>
  );
};

export default CreateExamPage;