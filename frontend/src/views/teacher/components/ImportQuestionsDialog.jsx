import React, { useMemo, useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Tabs,
  Tab,
  Box,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  Chip,
  Typography,
  Stack,
  CircularProgress,
  IconButton,
} from '@mui/material';
import { ListChecks, Code2, X, Search, CheckSquare, Square } from 'lucide-react';
import CustomTextField from '../../../components/forms/theme-elements/CustomTextField';
import EmptyState from 'src/components/shared/EmptyState';
import { useGetQuestionBankQuery } from 'src/slices/examApiSlice';

// mode: 'mcq' | 'coding' - scopes the dialog to a single question bank and hides the tab switcher.
const ImportQuestionsDialog = ({ open, onClose, onImportMcq, onImportCoding, mode }) => {
  const { data, isLoading } = useGetQuestionBankQuery(undefined, { skip: !open });
  const [tab, setTab] = useState(mode === 'coding' ? 1 : 0);
  const [search, setSearch] = useState('');
  const [mcqTopic, setMcqTopic] = useState('all');
  const [codingTopic, setCodingTopic] = useState('all');
  const [selectedMcq, setSelectedMcq] = useState(new Set());
  const [selectedCoding, setSelectedCoding] = useState(new Set());

  useEffect(() => {
    if (open) setTab(mode === 'coding' ? 1 : 0);
  }, [open, mode]);

  const mcqBank = useMemo(
    () => (data?.mcq || []).map((q, bankIndex) => ({ ...q, bankIndex })),
    [data],
  );
  const codingBank = useMemo(
    () => (data?.coding || []).map((q, bankIndex) => ({ ...q, bankIndex })),
    [data],
  );

  const mcqTopics = useMemo(() => ['all', ...new Set(mcqBank.map((q) => q.topic))], [mcqBank]);
  const codingTopics = useMemo(() => ['all', ...new Set(codingBank.map((q) => q.topic))], [codingBank]);

  const filteredMcq = mcqBank.filter(
    (q) =>
      (mcqTopic === 'all' || q.topic === mcqTopic) &&
      q.question.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredCoding = codingBank.filter(
    (q) =>
      (codingTopic === 'all' || q.topic === codingTopic) &&
      q.title.toLowerCase().includes(search.toLowerCase()),
  );

  const activeFiltered = tab === 0 ? filteredMcq : filteredCoding;
  const activeSelected = tab === 0 ? selectedMcq : selectedCoding;
  const setActiveSelected = tab === 0 ? setSelectedMcq : setSelectedCoding;

  const allFilteredSelected =
    activeFiltered.length > 0 && activeFiltered.every((q) => activeSelected.has(q.bankIndex));

  const toggleItem = (bankIndex) => {
    setActiveSelected((prev) => {
      const next = new Set(prev);
      if (next.has(bankIndex)) next.delete(bankIndex);
      else next.add(bankIndex);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setActiveSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        activeFiltered.forEach((q) => next.delete(q.bankIndex));
      } else {
        activeFiltered.forEach((q) => next.add(q.bankIndex));
      }
      return next;
    });
  };

  const handleClose = () => {
    setSelectedMcq(new Set());
    setSelectedCoding(new Set());
    setSearch('');
    onClose();
  };

  const handleImport = () => {
    if (tab === 0) {
      const chosen = mcqBank.filter((q) => selectedMcq.has(q.bankIndex));
      onImportMcq(
        chosen.map((q) => ({
          question: q.question,
          options: q.options.map((optionText, idx) => ({
            optionText,
            isCorrect: idx === q.correctIndex,
          })),
          ansmarks: [1, 2, 3].includes(q.marks) ? q.marks : 1,
        })),
      );
    } else {
      const chosen = codingBank.filter((q) => selectedCoding.has(q.bankIndex));
      onImportCoding(
        chosen.map((q) => ({
          question: q.title,
          description: q.description,
          examples: q.examples || [],
          constraints: q.constraints || [],
          testCases: q.testCases || [],
          marks: q.marks > 0 && q.marks % 5 === 0 ? q.marks : 10,
        })),
      );
    }
    handleClose();
  };

  const canImport = activeSelected.size > 0;
  const selectedCount = activeSelected.size;

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '10px', height: '85vh' } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Typography variant="h5" fontWeight={700}>
            {mode === 'coding' ? 'Import Coding Questions' : mode === 'mcq' ? 'Import MCQ Questions' : 'Import from Question Bank'}
          </Typography>
          <Chip
            label={`${selectedCount} selected`}
            size="small"
            color={selectedCount > 0 ? 'primary' : 'default'}
            sx={{ borderRadius: '6px', fontWeight: 700 }}
          />
        </Stack>
        <IconButton onClick={handleClose} size="small">
          <X size={18} />
        </IconButton>
      </DialogTitle>

      {!mode && (
        <Box px={3}>
          <Tabs
            value={tab}
            onChange={(e, v) => {
              setTab(v);
              setSearch('');
            }}
          >
            <Tab icon={<ListChecks size={16} />} iconPosition="start" label={`MCQ Bank (${mcqBank.length})`} />
            <Tab icon={<Code2 size={16} />} iconPosition="start" label={`Coding Bank (${codingBank.length})`} />
          </Tabs>
        </Box>
      )}

      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {isLoading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Stack direction="row" spacing={2}>
              <CustomTextField
                placeholder="Search questions..."
                size="small"
                fullWidth
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <Search size={16} style={{ marginRight: 8, opacity: 0.6 }} /> }}
              />
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Topic</InputLabel>
                <Select
                  label="Topic"
                  value={tab === 0 ? mcqTopic : codingTopic}
                  onChange={(e) => (tab === 0 ? setMcqTopic(e.target.value) : setCodingTopic(e.target.value))}
                >
                  {(tab === 0 ? mcqTopics : codingTopics).map((t) => (
                    <MenuItem key={t} value={t}>
                      {t === 'all' ? 'All Topics' : t}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Button
                size="small"
                variant="text"
                startIcon={allFilteredSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                onClick={toggleSelectAllFiltered}
                disabled={activeFiltered.length === 0}
              >
                {allFilteredSelected ? 'Unselect All' : 'Select All'} ({activeFiltered.length} shown)
              </Button>
              <Typography variant="caption" color="text.secondary">
                {activeSelected.size} of {(tab === 0 ? mcqBank : codingBank).length} total selected
              </Typography>
            </Stack>

            <Box sx={{ flex: 1, overflowY: 'auto' }}>
              {tab === 0 ? (
                filteredMcq.length === 0 ? (
                  <EmptyState icon={ListChecks} title="No matching questions" subtitle="Try a different search or topic." />
                ) : (
                  <Stack spacing={1}>
                    {filteredMcq.map((q) => (
                      <Box
                        key={q.bankIndex}
                        onClick={() => toggleItem(q.bankIndex)}
                        sx={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 1,
                          p: 1.5,
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: selectedMcq.has(q.bankIndex) ? 'primary.main' : 'divider',
                          bgcolor: selectedMcq.has(q.bankIndex) ? 'primary.light' : 'transparent',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Checkbox checked={selectedMcq.has(q.bankIndex)} size="small" sx={{ p: 0, mt: 0.3 }} />
                        <Box flex={1}>
                          <Typography variant="body2" fontWeight={600}>
                            {q.question}
                          </Typography>
                          <Stack direction="row" spacing={0.5} mt={0.5}>
                            <Chip label={q.topic} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                            <Chip
                              label={q.difficulty}
                              size="small"
                              sx={{ borderRadius: '6px' }}
                              color={q.difficulty === 'hard' ? 'error' : q.difficulty === 'medium' ? 'warning' : 'success'}
                            />
                          </Stack>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                )
              ) : filteredCoding.length === 0 ? (
                <EmptyState icon={Code2} title="No matching problems" subtitle="Try a different search or topic." />
              ) : (
                <Stack spacing={1}>
                  {filteredCoding.map((q) => (
                    <Box
                      key={q.bankIndex}
                      onClick={() => toggleItem(q.bankIndex)}
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1,
                        p: 1.5,
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: selectedCoding.has(q.bankIndex) ? 'primary.main' : 'divider',
                        bgcolor: selectedCoding.has(q.bankIndex) ? 'primary.light' : 'transparent',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <Checkbox checked={selectedCoding.has(q.bankIndex)} size="small" sx={{ p: 0, mt: 0.3 }} />
                      <Box flex={1}>
                        <Typography variant="body2" fontWeight={700}>
                          {q.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block" mt={0.3}>
                          {q.description}
                        </Typography>
                        <Stack direction="row" spacing={0.5} mt={0.5}>
                          <Chip label={q.topic} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                          <Chip
                            label={q.difficulty}
                            size="small"
                            sx={{ borderRadius: '6px' }}
                            color={q.difficulty === 'hard' ? 'error' : q.difficulty === 'medium' ? 'warning' : 'success'}
                          />
                          {q.examples?.length > 0 && (
                            <Chip label={`${q.examples.length} example${q.examples.length > 1 ? 's' : ''}`} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                          )}
                          {q.testCases?.length > 0 && (
                            <Chip label={`${q.testCases.length} test case${q.testCases.length > 1 ? 's' : ''}`} size="small" variant="outlined" sx={{ borderRadius: '6px' }} />
                          )}
                        </Stack>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" onClick={handleImport} disabled={!canImport} sx={{ borderRadius: '8px' }}>
          Import Selected ({selectedCount})
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ImportQuestionsDialog;
