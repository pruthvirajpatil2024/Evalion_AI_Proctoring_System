import * as React from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { CardActionArea, Stack, Box, Chip } from '@mui/material';
import { BookOpen, Clock, HelpCircle, PencilLine } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DeleteIcon from '../../teacher/components/DeleteIcon';
import { useSelector } from 'react-redux';

const CHIP_RADIUS = '6px';

export default function ExamCard({ exam }) {
  const { examName, duration, totalQuestions, examId } = exam;
  const { userInfo } = useSelector((state) => state.auth);
  const isTeacher = userInfo?.role === 'teacher';

  const navigate = useNavigate();
  const isExamActive = true;
  const isAttemptsExceeded =
    userInfo?.role === 'student' &&
    exam.attemptsAllowed !== undefined &&
    exam.attemptsCount >= exam.attemptsAllowed;

  const handleCardClick = () => {
    if (isTeacher) {
      navigate(`/edit-exam/${examId}`);
      return;
    }
    if (isExamActive) {
      navigate(`/exam/${examId}`);
    }
  };

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: '10px',
        overflow: 'hidden',
        height: '100%',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: (t) => t.shadows[6],
          borderColor: 'primary.main',
        },
      }}
    >
      <CardActionArea onClick={handleCardClick} sx={{ height: '100%' }}>
        <Box
          sx={{
            height: 88,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            background: (t) => `linear-gradient(135deg, ${t.palette.primary.main}, ${t.palette.primary.dark})`,
          }}
        >
          <BookOpen size={30} color="#ffffff" strokeWidth={1.5} style={{ opacity: 0.95 }} />
          {isTeacher && (
            <Box
              sx={{
                position: 'absolute',
                top: 6,
                right: 6,
                bgcolor: 'background.paper',
                borderRadius: '6px',
              }}
            >
              <DeleteIcon examId={examId} />
            </Box>
          )}
        </Box>
        <CardContent sx={{ p: 2 }}>
          <Typography gutterBottom variant="subtitle1" fontWeight={700} noWrap mb={1}>
            {examName}
          </Typography>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={1.25}>
            <Chip
              size="small"
              variant="outlined"
              icon={<HelpCircle size={14} />}
              label={`${totalQuestions} ques`}
              sx={{ borderRadius: CHIP_RADIUS }}
            />
            <Chip
              size="small"
              variant="outlined"
              icon={<Clock size={14} />}
              label={`${duration} min`}
              sx={{ borderRadius: CHIP_RADIUS }}
            />
          </Stack>

          {userInfo?.role === 'student' && exam.attemptsAllowed !== undefined && (
            <Chip
              size="small"
              color={isAttemptsExceeded ? 'error' : 'primary'}
              label={`Attempts: ${exam.attemptsCount}/${exam.attemptsAllowed}`}
              sx={{ borderRadius: CHIP_RADIUS, fontWeight: 600 }}
            />
          )}

          {isTeacher && (
            <Chip
              size="small"
              variant="outlined"
              color="primary"
              icon={<PencilLine size={14} />}
              label={`${exam.assignedStudents?.length || 0} students · edit`}
              sx={{ borderRadius: CHIP_RADIUS }}
            />
          )}
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
