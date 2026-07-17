import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import CustomTextField from '../../../components/forms/theme-elements/CustomTextField';
import {
  useGetSecurityQuestionByEmailMutation,
  useResetPasswordMutation,
} from 'src/slices/usersApiSlice';

const emptyState = {
  step: 1,
  email: '',
  securityQuestion: '',
  answer: '',
  newPassword: '',
  confirmPassword: '',
};

const ForgotPasswordDialog = ({ open, onClose }) => {
  const [state, setState] = useState(emptyState);
  const [getSecurityQuestionByEmail, { isLoading: isLookingUp }] =
    useGetSecurityQuestionByEmailMutation();
  const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation();

  const handleClose = () => {
    setState(emptyState);
    onClose();
  };

  const handleFindQuestion = async () => {
    if (!state.email) {
      toast.error('Enter your email');
      return;
    }
    try {
      const res = await getSecurityQuestionByEmail(state.email).unwrap();
      setState((prev) => ({ ...prev, step: 2, securityQuestion: res.securityQuestion }));
    } catch (err) {
      toast.error(err?.data?.message || 'No security question found for that email');
    }
  };

  const handleResetPassword = async () => {
    if (!state.answer) {
      toast.error('Enter the answer to your security question');
      return;
    }
    if (!state.newPassword || state.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (state.newPassword !== state.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await resetPassword({
        email: state.email,
        securityAnswer: state.answer,
        newPassword: state.newPassword,
      }).unwrap();
      toast.success('Password reset successfully - you can now log in');
      handleClose();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to reset password');
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '10px' } }}>
      <DialogTitle>Forgot Password</DialogTitle>
      <DialogContent>
        {state.step === 1 ? (
          <>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Enter your account email to look up your security question.
            </Typography>
            <CustomTextField
              fullWidth
              label="Email"
              type="email"
              value={state.email}
              onChange={(e) => setState((prev) => ({ ...prev, email: e.target.value }))}
            />
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Answer your security question, then choose a new password.
            </Typography>
            <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
              {state.securityQuestion}
            </Typography>
            <CustomTextField
              fullWidth
              label="Your Answer"
              autoComplete="off"
              value={state.answer}
              onChange={(e) => setState((prev) => ({ ...prev, answer: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <CustomTextField
              fullWidth
              label="New Password"
              type="password"
              autoComplete="new-password"
              value={state.newPassword}
              onChange={(e) => setState((prev) => ({ ...prev, newPassword: e.target.value }))}
              sx={{ mb: 2 }}
            />
            <CustomTextField
              fullWidth
              label="Confirm New Password"
              type="password"
              autoComplete="new-password"
              value={state.confirmPassword}
              onChange={(e) => setState((prev) => ({ ...prev, confirmPassword: e.target.value }))}
            />
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        {state.step === 1 ? (
          <Button variant="contained" onClick={handleFindQuestion} disabled={isLookingUp}>
            {isLookingUp ? 'Looking up...' : 'Next'}
          </Button>
        ) : (
          <>
            <Button onClick={() => setState((prev) => ({ ...prev, step: 1 }))} color="inherit">
              Back
            </Button>
            <Button variant="contained" onClick={handleResetPassword} disabled={isResetting}>
              {isResetting ? 'Resetting...' : 'Reset Password'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ForgotPasswordDialog;
