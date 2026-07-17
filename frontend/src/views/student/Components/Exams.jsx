import React from 'react';
import { Grid, Box, CircularProgress } from '@mui/material';
import { BookX, AlertCircle } from 'lucide-react';
import { useSelector } from 'react-redux';
import BlankCard from '../../../components/shared/BlankCard';
import DashboardCard from '../../../components/shared/DashboardCard';
import EmptyState from 'src/components/shared/EmptyState';
import ExamCard from './ExamCard';
import { useGetExamsQuery } from 'src/slices/examApiSlice';

const ExamGrid = ({ exams }) => (
  <Grid container spacing={3}>
    {exams.map((exam) => (
      <Grid item sm={6} md={4} lg={3} key={exam._id}>
        <BlankCard>
          <ExamCard exam={exam} />
        </BlankCard>
      </Grid>
    ))}
  </Grid>
);

const Exams = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const { data: userExams, isLoading, isError } = useGetExamsQuery();

  if (isLoading) {
    return (
      <DashboardCard title="All Active Exams">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      </DashboardCard>
    );
  }

  if (isError) {
    return (
      <DashboardCard title="All Active Exams">
        <EmptyState
          icon={AlertCircle}
          title="Failed to load exams"
          subtitle="Something went wrong while fetching exams. Please try refreshing the page."
        />
      </DashboardCard>
    );
  }

  if (!userExams || userExams.length === 0) {
    return (
      <DashboardCard title="All Active Exams">
        <EmptyState
          icon={BookX}
          title="No exams found"
          subtitle="There are no exams available right now. Check back later."
        />
      </DashboardCard>
    );
  }

  const isStudent = userInfo?.role === 'student';
  const isExamExhausted = (exam) =>
    exam.attemptsAllowed !== undefined && exam.attemptsCount >= exam.attemptsAllowed;

  // An exam stays "active" as long as attempts remain, and independently shows under
  // "Previously Attempted" once at least one attempt has been used - so an exam with
  // attempts left can appear in both sections at once.
  const activeExams = isStudent ? userExams.filter((exam) => !isExamExhausted(exam)) : userExams;
  const attemptedExams = isStudent ? userExams.filter((exam) => exam.attemptsCount > 0) : [];

  return (
    <Box display="flex" flexDirection="column" gap={3}>
      <DashboardCard title="All Active Exams">
        {activeExams.length === 0 ? (
          <EmptyState
            icon={BookX}
            title="No exams left to attempt"
            subtitle="You've attempted every available exam. Check back later for new ones."
          />
        ) : (
          <ExamGrid exams={activeExams} />
        )}
      </DashboardCard>

      {attemptedExams.length > 0 && (
        <DashboardCard title="Previously Attempted Exams">
          <ExamGrid exams={attemptedExams} />
        </DashboardCard>
      )}
    </Box>
  );
};

export default Exams;
