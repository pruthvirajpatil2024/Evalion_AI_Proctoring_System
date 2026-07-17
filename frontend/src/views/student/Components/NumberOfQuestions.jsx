import React, { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Avatar from '@mui/material/Avatar';
import { Box, Button, Stack, Typography, Chip } from '@mui/material';
import { Timer, Flag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const NumberOfQuestions = ({ questionLength, submitTest, examDurationInSeconds }) => {
  const totalQuestions = questionLength;
  const questionNumbers = Array.from({ length: totalQuestions }, (_, index) => index + 1);

  const [timeLeft, setTimeLeft] = useState(examDurationInSeconds * 60); // Convert minutes to seconds
  const navigate = useNavigate();

  // Create an array of rows, each containing up to 4 question numbers
  const rows = [];
  for (let i = 0; i < questionNumbers.length; i += 5) {
    rows.push(questionNumbers.slice(i, i + 5));
  }

  const handleQuestionButtonClick = (questionNumber) => {
    // Set the current question to the selected question number
    // setCurrentQuestion(questionNumber);
  };

  useEffect(() => {
    // Reset timer when exam duration changes
    setTimeLeft(examDurationInSeconds * 60);
  }, [examDurationInSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prevTime) => {
        if (prevTime <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleTimeUp = () => {
    toast.warning('Time is up! Submitting your test...');
    submitTest();
  };

  // Format time for display (MM:SS)
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const isTimeLow = timeLeft <= 60;

  return (
    <Box width="100%">
      <Box
        position="sticky"
        top="0"
        zIndex={1}
        bgcolor="background.paper"
        paddingY="14px"
        width="100%"
        px={2}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Typography variant="subtitle2" fontWeight={600} color="text.secondary">
            {totalQuestions} Questions
          </Typography>
          <Chip
            icon={<Timer size={16} />}
            label={formatTime(timeLeft)}
            color={isTimeLow ? 'error' : 'primary'}
            sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
          />
          <Button variant="contained" size="small" onClick={submitTest} color="error" startIcon={<Flag size={14} />}>
            Finish
          </Button>
        </Stack>
      </Box>

      <Box p={2} maxHeight="270px" sx={{ overflowY: 'auto' }}>
        <Grid container spacing={1}>
          {rows.map((row, rowIndex) => (
            <Grid key={rowIndex} item xs={12}>
              <Stack direction="row" alignItems="center" justifyContent="start" flexWrap="wrap">
                {row.map((questionNumber) => (
                  <Avatar
                    key={questionNumber}
                    variant="rounded"
                    sx={{
                      width: 40,
                      height: 40,
                      fontSize: '1rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      margin: '3px',
                      bgcolor: 'action.hover',
                      color: 'text.secondary',
                    }}
                    onClick={() => handleQuestionButtonClick(questionNumber)}
                  >
                    {questionNumber}
                  </Avatar>
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default NumberOfQuestions;
