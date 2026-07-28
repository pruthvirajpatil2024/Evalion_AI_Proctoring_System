import React, { useEffect, useState } from 'react';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import LinearProgress from '@mui/material/LinearProgress';
import { ChevronRight } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import axiosInstance from '../../../axios';
import { toast } from 'react-toastify';

export default function MultipleChoiceQuestion({ questions, saveUserTestScore, submitTest, answers, setAnswers }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [score, setScore] = useState(0);
  const navigate = useNavigate();
  const { examId } = useParams();

  const [isLastQuestion, setIsLastQuestion] = useState(false);
  const [isFinishTest, setisFinishTest] = useState(false);

  useEffect(() => {
    setIsLastQuestion(currentQuestion === questions.length - 1);
  }, [currentQuestion, questions.length]);

  const handleOptionChange = (event) => {
    setSelectedOption(event.target.value);
  };

  const handleNextQuestion = async () => {
    let isCorrect = false;
    const currentQuestionData = questions[currentQuestion];

    if (currentQuestionData && currentQuestionData.options) {
      const correctOption = currentQuestionData.options.find((option) => option.isCorrect);
      if (correctOption && selectedOption) {
        isCorrect = correctOption.id === selectedOption;
      }
    }

    // Add answer to answers Map
    setAnswers((prev) => {
      const newAnswers = new Map(prev);
      newAnswers.set(currentQuestionData._id, selectedOption);
      return newAnswers;
    });

    if (isCorrect) {
      setScore(score + 1);
      saveUserTestScore();
    }

    if (isLastQuestion) {
      try {
        // Convert Map to object for API
        const answersObject = Object.fromEntries(answers);

        // Add the current answer if it's the last question
        if (selectedOption) {
          answersObject[currentQuestionData._id] = selectedOption;
        }

        // Send results to the backend
        const { data } = await axiosInstance.post(
          '/api/users/results',
          {
            examId,
            answers: answersObject,
          },
          {
            withCredentials: true,
          },
        );

        // resultId ties coding-round submissions to this specific attempt, so
        // marks/percentage aggregate onto the correct Result document.
        navigate(`/exam/${examId}/codedetails`, { state: { resultId: data?.data?._id || null } });
      } catch (error) {
        console.error('Error saving results:', error);
        toast.error('Failed to save results');
      }
    }

    setSelectedOption(null);
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setisFinishTest(true);
    }
  };

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <Box width="100%">
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
          Question {currentQuestion + 1} of {questions.length}
        </Typography>
        <Typography variant="subtitle2" color="primary.main" fontWeight={700}>
          {Math.round(progress)}%
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={progress}
        sx={{ height: 6, borderRadius: 3, mb: 3 }}
      />

      <Typography variant="h5" fontWeight={700} mb={3}>
        {questions[currentQuestion].question}
      </Typography>

      <FormControl component="fieldset" fullWidth>
        <RadioGroup
          aria-label="quiz"
          name="quiz"
          value={selectedOption}
          onChange={handleOptionChange}
        >
          <Stack spacing={1.5}>
            {questions[currentQuestion].options.map((option) => (
              <Box
                key={option._id}
                onClick={() => setSelectedOption(option._id)}
                sx={{
                  border: '1px solid',
                  borderColor: selectedOption === option._id ? 'primary.main' : 'divider',
                  bgcolor: selectedOption === option._id ? 'primary.light' : 'transparent',
                  borderRadius: '10px',
                  px: 1,
                  transition: 'all 0.15s ease',
                  cursor: 'pointer',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                <FormControlLabel
                  value={option._id}
                  control={<Radio />}
                  label={option.optionText}
                  sx={{ width: '100%', py: 0.5, m: 0 }}
                />
              </Box>
            ))}
          </Stack>
        </RadioGroup>
      </FormControl>

      <Stack direction="row" justifyContent="flex-end" mt={4}>
        <Button
          variant="contained"
          color="primary"
          size="large"
          onClick={handleNextQuestion}
          disabled={selectedOption === null}
          endIcon={<ChevronRight size={18} />}
          sx={{ px: 4 }}
        >
          {isLastQuestion ? 'Proceed to Coding' : 'Next Question'}
        </Button>
      </Stack>
    </Box>
  );
}
