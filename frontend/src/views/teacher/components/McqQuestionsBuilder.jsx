import React, { useState } from 'react';
import {
  Box,
  Button,
  FormControlLabel,
  Checkbox,
  Stack,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { CheckCircle2, CircleDashed, PlusCircle, Trash, ListChecks } from 'lucide-react';
import { toast } from 'react-toastify';
import CustomTextField from '../../../components/forms/theme-elements/CustomTextField';
import EmptyState from 'src/components/shared/EmptyState';

const McqQuestionsBuilder = ({ formik }) => {
  const { values, setFieldValue } = formik;
  const mcqQuestions = values.mcqQuestions || [];

  const [draftQuestion, setDraftQuestion] = useState('');
  const [draftOptions, setDraftOptions] = useState(['', '', '', '']);
  const [draftCorrect, setDraftCorrect] = useState([false, false, false, false]);
  const [draftMarks, setDraftMarks] = useState(1);

  const handleOptionToggle = (index) => {
    const updated = [...draftCorrect];
    updated[index] = !updated[index];
    setDraftCorrect(updated);
  };

  const resetDraft = () => {
    setDraftQuestion('');
    setDraftOptions(['', '', '', '']);
    setDraftCorrect([false, false, false, false]);
    setDraftMarks(1);
  };

  const handleAddQuestion = () => {
    if (draftQuestion.trim() === '' || draftOptions.some((option) => option.trim() === '')) {
      toast.error('Please fill out the question and all options.');
      return;
    }
    if (!draftCorrect.some(Boolean)) {
      toast.error('Mark at least one option as correct.');
      return;
    }

    const newQuestion = {
      question: draftQuestion,
      options: draftOptions.map((optionText, index) => ({
        optionText,
        isCorrect: draftCorrect[index],
      })),
      ansmarks: draftMarks,
    };

    setFieldValue('mcqQuestions', [...mcqQuestions, newQuestion]);
    resetDraft();
  };

  const handleRemoveQuestion = (index) => {
    setFieldValue(
      'mcqQuestions',
      mcqQuestions.filter((_, i) => i !== index),
    );
  };

  return (
    <Box>
      {mcqQuestions.length > 0 && (
        <Box mb={3}>
          <Typography variant="subtitle1" fontWeight={600} mb={1.5}>
            Questions Added ({mcqQuestions.length})
          </Typography>
          <Stack spacing={2}>
            {mcqQuestions.map((questionObj, questionIndex) => (
              <Card key={questionIndex} variant="outlined" sx={{ borderRadius: '6px' }}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Chip label={questionIndex + 1} size="small" color="primary" sx={{ fontWeight: 700, mt: 0.3 }} />
                    <Box flex={1}>
                      <Stack direction="row" spacing={1} alignItems="center" mb={1}>
                        <Typography fontWeight={600}>{questionObj.question}</Typography>
                        <Chip
                          label={`${questionObj.ansmarks || 1} mark${(questionObj.ansmarks || 1) > 1 ? 's' : ''}`}
                          size="small"
                          variant="outlined"
                        />
                      </Stack>
                      <Stack spacing={0.5}>
                        {questionObj.options.map((option, optionIndex) => (
                          <Stack direction="row" spacing={1} alignItems="center" key={optionIndex}>
                            {option.isCorrect ? (
                              <CheckCircle2 size={16} color="#13DEB9" />
                            ) : (
                              <CircleDashed size={16} color="#7C8FAC" />
                            )}
                            <Typography
                              variant="body2"
                              color={option.isCorrect ? 'success.main' : 'text.secondary'}
                              fontWeight={option.isCorrect ? 600 : 400}
                            >
                              {option.optionText}
                            </Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </Box>
                    <IconButton size="small" color="error" onClick={() => handleRemoveQuestion(questionIndex)}>
                      <Trash size={16} />
                    </IconButton>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>
      )}

      <Typography variant="subtitle1" fontWeight={600} mb={2}>
        New Question
      </Typography>

      <CustomTextField
        label="Question"
        value={draftQuestion}
        onChange={(e) => setDraftQuestion(e.target.value)}
        fullWidth
        multiline
        rows={2}
        sx={{ mb: 2 }}
      />

      <FormControl sx={{ minWidth: 160, mb: 2 }} size="small">
        <InputLabel id="mcq-marks-label">Marks</InputLabel>
        <Select
          labelId="mcq-marks-label"
          label="Marks"
          value={draftMarks}
          onChange={(e) => setDraftMarks(Number(e.target.value))}
        >
          <MenuItem value={1}>1 mark</MenuItem>
          <MenuItem value={2}>2 marks</MenuItem>
          <MenuItem value={3}>3 marks</MenuItem>
        </Select>
      </FormControl>

      <Stack spacing={1.5} mb={1}>
        {draftOptions.map((option, index) => (
          <Stack
            key={index}
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{
              p: 1,
              pl: 2,
              borderRadius: '6px',
              border: '1px solid',
              borderColor: draftCorrect[index] ? 'success.main' : 'divider',
              bgcolor: draftCorrect[index] ? 'success.light' : 'transparent',
              transition: 'all 0.2s ease',
            }}
          >
            <CustomTextField
              label={`Option ${index + 1}`}
              value={draftOptions[index]}
              onChange={(e) => {
                const updated = [...draftOptions];
                updated[index] = e.target.value;
                setDraftOptions(updated);
              }}
              fullWidth
              size="small"
              variant="standard"
              InputProps={{ disableUnderline: true }}
            />
            <FormControlLabel
              sx={{ whiteSpace: 'nowrap', mr: 0 }}
              control={<Checkbox checked={draftCorrect[index]} onChange={() => handleOptionToggle(index)} color="success" />}
              label="Correct"
            />
          </Stack>
        ))}
      </Stack>

      <Button
        variant="outlined"
        startIcon={<PlusCircle size={18} />}
        onClick={handleAddQuestion}
        sx={{ mt: 2 }}
      >
        Add Question
      </Button>

      {mcqQuestions.length === 0 && (
        <Box mt={2}>
          <EmptyState
            icon={ListChecks}
            title="No MCQ questions added yet"
            subtitle="Fill in the question and its options above, mark the correct answer(s), then click Add Question. At least one question is required."
          />
        </Box>
      )}
    </Box>
  );
};

export default McqQuestionsBuilder;
