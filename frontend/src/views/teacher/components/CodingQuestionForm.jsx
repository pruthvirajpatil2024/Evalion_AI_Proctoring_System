import React, { useState } from 'react';
import {
  TextField,
  Box,
  Typography,
  Stack,
  Button,
  IconButton,
  Divider,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Code2, ListOrdered, ShieldCheck, FlaskConical, Plus, Trash2, PlusCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import EmptyState from 'src/components/shared/EmptyState';

const SubHeading = ({ icon: Icon, children }) => (
  <Stack direction="row" spacing={1} alignItems="center" mb={1.5} color="text.secondary">
    <Icon size={15} />
    <Typography variant="subtitle2" fontWeight={700} color="text.primary">
      {children}
    </Typography>
  </Stack>
);

const MARKS_OPTIONS = [5, 10, 15, 20, 25, 30, 40, 50];

const emptyDraft = {
  question: '',
  description: '',
  examples: [],
  constraints: [],
  testCases: [],
  marks: 10,
};

const CodingQuestionForm = ({ formik }) => {
  const { values, setFieldValue } = formik;
  const codingQuestions = values.codingQuestions || [];

  const [draft, setDraft] = useState(emptyDraft);

  const updateDraftList = (field, index, patch) => {
    const list = draft[field] || [];
    setDraft({ ...draft, [field]: list.map((item, i) => (i === index ? { ...item, ...patch } : item)) });
  };

  const addExample = () => {
    setDraft({ ...draft, examples: [...draft.examples, { input: '', output: '', explanation: '' }] });
  };
  const removeExample = (index) => {
    setDraft({ ...draft, examples: draft.examples.filter((_, i) => i !== index) });
  };

  const addConstraint = () => {
    setDraft({ ...draft, constraints: [...draft.constraints, ''] });
  };
  const updateConstraint = (index, value) => {
    setDraft({ ...draft, constraints: draft.constraints.map((c, i) => (i === index ? value : c)) });
  };
  const removeConstraint = (index) => {
    setDraft({ ...draft, constraints: draft.constraints.filter((_, i) => i !== index) });
  };

  const addTestCase = () => {
    setDraft({ ...draft, testCases: [...draft.testCases, { input: '', expectedOutput: '' }] });
  };
  const removeTestCase = (index) => {
    setDraft({ ...draft, testCases: draft.testCases.filter((_, i) => i !== index) });
  };

  const handleAddQuestion = () => {
    if (draft.question.trim() === '' || draft.description.trim() === '') {
      toast.error('Please fill out the question title and description.');
      return;
    }

    setFieldValue('codingQuestions', [...codingQuestions, draft]);
    setDraft(emptyDraft);
  };

  const handleRemoveQuestion = (index) => {
    setFieldValue(
      'codingQuestions',
      codingQuestions.filter((_, i) => i !== index),
    );
  };

  return (
    <Box>
      {codingQuestions.length > 0 && (
        <Box mb={3}>
          <Typography variant="subtitle1" fontWeight={600} mb={1.5}>
            Questions Added ({codingQuestions.length})
          </Typography>
          <Stack spacing={2}>
            {codingQuestions.map((q, index) => (
              <Card key={index} variant="outlined" sx={{ borderRadius: '6px' }}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Chip label={index + 1} size="small" color="primary" sx={{ fontWeight: 700, mt: 0.3, borderRadius: '6px' }} />
                    <Box flex={1}>
                      <Typography fontWeight={600} mb={0.5}>
                        {q.question}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {q.description}
                      </Typography>
                      <Stack direction="row" spacing={0.5} mt={1}>
                        <Chip label={`${q.marks || 10} marks`} size="small" color="primary" sx={{ borderRadius: '6px' }} />
                        {q.examples?.length > 0 && (
                          <Chip label={`${q.examples.length} example${q.examples.length > 1 ? 's' : ''}`} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                        )}
                        {q.constraints?.length > 0 && (
                          <Chip label={`${q.constraints.length} constraint${q.constraints.length > 1 ? 's' : ''}`} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                        )}
                        {q.testCases?.length > 0 && (
                          <Chip label={`${q.testCases.length} test case${q.testCases.length > 1 ? 's' : ''}`} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                        )}
                      </Stack>
                    </Box>
                    <IconButton size="small" color="error" onClick={() => handleRemoveQuestion(index)}>
                      <Trash2 size={16} />
                    </IconButton>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Box>
      )}

      <Typography variant="subtitle1" fontWeight={600} mb={2}>
        New Coding Question
      </Typography>

      <TextField
        fullWidth
        label="Question Title"
        value={draft.question}
        onChange={(e) => setDraft({ ...draft, question: e.target.value })}
        sx={{ mb: 2 }}
      />

      <TextField
        fullWidth
        label="Description/Instructions"
        multiline
        rows={4}
        value={draft.description}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        sx={{ mb: 2 }}
      />

      <FormControl sx={{ minWidth: 160, mb: 3 }} size="small">
        <InputLabel id="coding-marks-label">Marks</InputLabel>
        <Select
          labelId="coding-marks-label"
          label="Marks"
          value={draft.marks}
          onChange={(e) => setDraft({ ...draft, marks: Number(e.target.value) })}
        >
          {MARKS_OPTIONS.map((value) => (
            <MenuItem key={value} value={value}>
              {value} marks
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Divider sx={{ mb: 3 }} />

      {/* Examples */}
      <SubHeading icon={ListOrdered}>Examples</SubHeading>
      <Stack spacing={1.5} mb={2}>
        {draft.examples.map((example, index) => (
          <Box
            key={index}
            sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '6px' }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Example {index + 1}
              </Typography>
              <IconButton size="small" color="error" onClick={() => removeExample(index)}>
                <Trash2 size={15} />
              </IconButton>
            </Stack>
            <Stack spacing={1.5}>
              <TextField
                label="Input"
                size="small"
                fullWidth
                multiline
                value={example.input}
                onChange={(e) => updateDraftList('examples', index, { input: e.target.value })}
              />
              <TextField
                label="Output"
                size="small"
                fullWidth
                multiline
                value={example.output}
                onChange={(e) => updateDraftList('examples', index, { output: e.target.value })}
              />
              <TextField
                label="Explanation (optional)"
                size="small"
                fullWidth
                multiline
                value={example.explanation}
                onChange={(e) => updateDraftList('examples', index, { explanation: e.target.value })}
              />
            </Stack>
          </Box>
        ))}
      </Stack>
      <Button size="small" variant="outlined" startIcon={<Plus size={15} />} onClick={addExample} sx={{ mb: 3 }}>
        Add Example
      </Button>

      <Divider sx={{ mb: 3 }} />

      {/* Constraints */}
      <SubHeading icon={ShieldCheck}>Constraints</SubHeading>
      <Stack spacing={1} mb={2}>
        {draft.constraints.map((constraint, index) => (
          <Stack direction="row" spacing={1} alignItems="center" key={index}>
            <TextField
              size="small"
              fullWidth
              placeholder="e.g. 1 <= n <= 10^5"
              value={constraint}
              onChange={(e) => updateConstraint(index, e.target.value)}
            />
            <IconButton size="small" color="error" onClick={() => removeConstraint(index)}>
              <Trash2 size={15} />
            </IconButton>
          </Stack>
        ))}
      </Stack>
      <Button size="small" variant="outlined" startIcon={<Plus size={15} />} onClick={addConstraint} sx={{ mb: 3 }}>
        Add Constraint
      </Button>

      <Divider sx={{ mb: 3 }} />

      {/* Test Cases */}
      <SubHeading icon={FlaskConical}>Test Cases</SubHeading>
      <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
        Used to auto-grade submissions. Not shown to students the way examples are.
      </Typography>
      <Stack spacing={1.5} mb={2}>
        {draft.testCases.map((testCase, index) => (
          <Box
            key={index}
            sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '6px' }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                Test Case {index + 1}
              </Typography>
              <IconButton size="small" color="error" onClick={() => removeTestCase(index)}>
                <Trash2 size={15} />
              </IconButton>
            </Stack>
            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Input"
                size="small"
                fullWidth
                multiline
                value={testCase.input}
                onChange={(e) => updateDraftList('testCases', index, { input: e.target.value })}
              />
              <TextField
                label="Expected Output"
                size="small"
                fullWidth
                multiline
                value={testCase.expectedOutput}
                onChange={(e) => updateDraftList('testCases', index, { expectedOutput: e.target.value })}
              />
            </Stack>
          </Box>
        ))}
      </Stack>
      <Button size="small" variant="outlined" startIcon={<Plus size={15} />} onClick={addTestCase} sx={{ mb: 3 }}>
        Add Test Case
      </Button>

      <Divider sx={{ mb: 3 }} />

      <Button
        variant="outlined"
        startIcon={<PlusCircle size={18} />}
        onClick={handleAddQuestion}
      >
        Add Question
      </Button>

      {codingQuestions.length === 0 && (
        <Box mt={3}>
          <EmptyState
            icon={Code2}
            title="No coding questions added yet"
            subtitle="Fill in the question above, add examples/constraints/test cases as needed, then click Add Question. You can add as many coding questions as you like."
          />
        </Box>
      )}
    </Box>
  );
};

export default CodingQuestionForm;
