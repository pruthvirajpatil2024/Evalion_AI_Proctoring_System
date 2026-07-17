import { Trash, AlertTriangle } from 'lucide-react';
import * as React from 'react';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Slide from '@mui/material/Slide';
import Stack from '@mui/material/Stack';
import { useDeleteExamMutation } from 'src/slices/examApiSlice';
import { toast } from 'react-toastify';

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const DeleteIcon = ({ examId }) => {
  const [open, setOpen] = React.useState(false);

  const [deleteExam] = useDeleteExamMutation();
  const handleClickOpen = (e) => {
    e.stopPropagation();
    setOpen(true);
  };

  const handleClose = (e) => {
    e.stopPropagation();
    setOpen(false);
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    await deleteExam(examId);
    toast.success('Exam deleted successfully');
    setOpen(false);
    window.location.reload();
  };

  return (
    <React.Fragment>
      <Tooltip title="Delete exam">
        <IconButton size="small" color="error" onClick={handleClickOpen}>
          <Trash size={18} />
        </IconButton>
      </Tooltip>
      <Dialog
        open={open}
        slots={{
          transition: Transition,
        }}
        keepMounted
        onClose={handleClose}
        aria-describedby="alert-dialog-slide-description"
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle>
          <Stack direction="row" spacing={1.5} alignItems="center" color="error.main">
            <AlertTriangle size={22} />
            <span>Delete this exam?</span>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="alert-dialog-slide-description">
            This action cannot be undone. All associated questions and results will remain, but
            students will no longer be able to access this exam.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleDelete} variant="contained" color="error">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </React.Fragment>
  );
};

export default DeleteIcon;
