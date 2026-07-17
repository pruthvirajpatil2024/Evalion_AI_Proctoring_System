import React, { useMemo, useState } from 'react';
import {
  Grid,
  Card,
  Box,
  Typography,
  Stack,
  Button,
  Alert,
  CircularProgress,
  Divider,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { UserCog, MapPin, GraduationCap, Save, KeyRound, ShieldQuestion } from 'lucide-react';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import PageContainer from 'src/components/container/PageContainer';
import PageHeader from 'src/components/shared/PageHeader';
import CustomTextField from 'src/components/forms/theme-elements/CustomTextField';
import {
  useGetUserProfileQuery,
  useUpdateUserMutation,
  useVerifySecurityAnswerMutation,
} from 'src/slices/usersApiSlice';
import { setCredentials } from 'src/slices/authSlice';
import { SECURITY_QUESTIONS } from 'src/constants/securityQuestions';

const baseProfileSchema = {
  name: yup.string().min(2, 'Name is too short').max(50).required('Name is required'),
  email: yup.string().email('Enter a valid email').required('Email is required'),
  phone: yup
    .string()
    .matches(/^[0-9]{10}$/, 'Enter a valid 10-digit phone number')
    .required('Phone number is required'),
};

const studentProfileSchema = {
  college: yup.string().required('College name is required'),
  city: yup.string().required('City is required'),
  state: yup.string().required('State is required'),
  pincode: yup
    .string()
    .matches(/^[0-9]{6}$/, 'Enter a valid 6-digit pincode')
    .required('Pincode is required'),
  university: yup.string().required('University is required'),
  cgpa: yup.string().required('CGPA is required'),
  twelfthPercentage: yup.string().required('12th / Diploma percentage is required'),
  tenthPercentage: yup.string().required('10th percentage is required'),
};

const buildPasswordSchema = (currentSecurityQuestion) => ({
  oldPassword: yup.string().when(['newPassword', 'verifiedSecurityAnswer'], {
    is: (newPassword, verifiedSecurityAnswer) => Boolean(newPassword) && !verifiedSecurityAnswer,
    then: (schema) =>
      schema.required('Enter your old password, or use "Don\'t know your old password?" below'),
  }),
  newPassword: yup.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: yup.string().when('newPassword', {
    is: (value) => Boolean(value),
    then: (schema) =>
      schema
        .required('Please confirm your new password')
        .oneOf([yup.ref('newPassword')], 'Passwords must match'),
  }),
  newSecurityAnswer: yup.string().when('securityQuestion', {
    is: (question) => Boolean(question) && question !== (currentSecurityQuestion || ''),
    then: (schema) => schema.required('Set an answer for your security question'),
  }),
});

const SectionTitle = ({ icon: Icon, children }) => (
  <Stack direction="row" spacing={1} alignItems="center" mb={2} color="primary.main">
    <Icon size={18} />
    <Typography variant="h6" fontWeight={700} color="text.primary">
      {children}
    </Typography>
  </Stack>
);

const UserProfile = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const { data: profileData, isLoading: isProfileLoading } = useGetUserProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateUserMutation();

  const source = profileData || userInfo;
  const isStudent = userInfo?.role === 'student';
  const isComplete = !isStudent || Boolean(source?.profileCompleted);

  const [verifySecurityAnswer, { isLoading: isVerifying }] = useVerifySecurityAnswerMutation();
  const [bypassDialogOpen, setBypassDialogOpen] = useState(false);
  const [bypassAnswer, setBypassAnswer] = useState('');

  const profileValidationSchema = useMemo(
    () =>
      yup.object({
        ...baseProfileSchema,
        ...(isStudent ? studentProfileSchema : {}),
        ...buildPasswordSchema(source?.securityQuestion),
      }),
    [isStudent, source?.securityQuestion],
  );

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: source?.name || '',
      email: source?.email || '',
      phone: source?.phone || '',
      college: source?.college || '',
      city: source?.city || '',
      state: source?.state || '',
      pincode: source?.pincode || '',
      university: source?.university || '',
      cgpa: source?.cgpa || '',
      twelfthPercentage: source?.twelfthPercentage || '',
      tenthPercentage: source?.tenthPercentage || '',
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
      verifiedSecurityAnswer: '',
      securityQuestion: source?.securityQuestion || '',
      newSecurityAnswer: '',
    },
    validationSchema: profileValidationSchema,
    onSubmit: async (values, { setFieldValue }) => {
      const {
        oldPassword,
        newPassword,
        confirmPassword,
        verifiedSecurityAnswer,
        newSecurityAnswer,
        ...profileValues
      } = values;
      try {
        const res = await updateProfile({
          _id: userInfo._id,
          ...profileValues,
          ...(newPassword
            ? {
                password: newPassword,
                ...(verifiedSecurityAnswer ? { securityAnswer: verifiedSecurityAnswer } : { oldPassword }),
              }
            : {}),
          ...(newSecurityAnswer ? { newSecurityAnswer } : {}),
        }).unwrap();
        dispatch(setCredentials(res));
        setFieldValue('oldPassword', '');
        setFieldValue('newPassword', '');
        setFieldValue('confirmPassword', '');
        setFieldValue('verifiedSecurityAnswer', '');
        setFieldValue('newSecurityAnswer', '');
        toast.success('Profile updated successfully');
      } catch (err) {
        toast.error(err?.data?.message || err.error || 'Failed to update profile');
      }
    },
  });

  const { values, errors, touched, handleChange, handleSubmit, setFieldValue } = formik;

  const fieldProps = (name, label, extra = {}) => ({
    id: name,
    name,
    label,
    fullWidth: true,
    variant: 'outlined',
    value: values[name],
    onChange: handleChange,
    error: touched[name] && Boolean(errors[name]),
    helperText: touched[name] && errors[name],
    ...extra,
  });

  const handleVerifyBypass = async () => {
    try {
      await verifySecurityAnswer({ securityAnswer: bypassAnswer }).unwrap();
      setFieldValue('verifiedSecurityAnswer', bypassAnswer);
      setFieldValue('oldPassword', '');
      toast.success("Verified! You can now set a new password without your old one.");
      setBypassDialogOpen(false);
      setBypassAnswer('');
    } catch (err) {
      toast.error(err?.data?.message || 'Incorrect answer');
    }
  };

  return (
    <PageContainer title="My Profile" description="Complete your student profile">
      <PageHeader
        icon={UserCog}
        title="My Profile"
        subtitle={
          isStudent
            ? 'Complete every field below to unlock exam access.'
            : 'Manage your personal details.'
        }
      />

      {isStudent && !isComplete && (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: '10px' }}>
          Your profile is incomplete. You will not be able to take exams until all fields are
          filled in and saved.
        </Alert>
      )}

      <Card elevation={2} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: '8px' }}>
        {isProfileLoading ? (
              <Box display="flex" justifyContent="center" py={6}>
                <CircularProgress />
              </Box>
            ) : (
              <Box component="form" onSubmit={handleSubmit}>
                <SectionTitle icon={UserCog}>Personal Details</SectionTitle>
                <Grid container spacing={2} mb={4}>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField {...fieldProps('name', 'Full Name')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField {...fieldProps('email', 'Email')} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField {...fieldProps('phone', 'Phone Number')} />
                  </Grid>
                </Grid>

                {isStudent && (
                  <>
                    <SectionTitle icon={MapPin}>Address</SectionTitle>
                    <Grid container spacing={2} mb={4}>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('city', 'City')} />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('state', 'State')} />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('pincode', 'Pincode')} />
                      </Grid>
                    </Grid>

                    <SectionTitle icon={GraduationCap}>Academic Details</SectionTitle>
                    <Grid container spacing={2} mb={4}>
                      <Grid item xs={12} sm={6}>
                        <CustomTextField {...fieldProps('college', 'College')} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <CustomTextField {...fieldProps('university', 'University')} />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('tenthPercentage', '10th Percentage')} />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('twelfthPercentage', '12th / Diploma Percentage')} />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <CustomTextField {...fieldProps('cgpa', 'CGPA')} />
                      </Grid>
                    </Grid>
                  </>
                )}

                <Divider sx={{ mb: 4 }} />

                <SectionTitle icon={KeyRound}>Change Password</SectionTitle>
                <Typography variant="body2" color="text.secondary" mb={2}>
                  Leave these blank if you don't want to change your password.
                </Typography>
                <Grid container spacing={2} mb={1}>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField
                      {...fieldProps('oldPassword', 'Old Password', {
                        type: 'password',
                        autoComplete: 'new-password',
                        disabled: Boolean(values.verifiedSecurityAnswer),
                      })}
                    />
                  </Grid>
                </Grid>
                <Box mb={3}>
                  {values.verifiedSecurityAnswer ? (
                    <Typography variant="caption" color="success.main">
                      Identity verified via security question - old password not required.
                    </Typography>
                  ) : (
                    <Button size="small" variant="text" onClick={() => setBypassDialogOpen(true)}>
                      Don't know your old password?
                    </Button>
                  )}
                </Box>
                <Grid container spacing={2} mb={4}>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField
                      {...fieldProps('newPassword', 'New Password', {
                        type: 'password',
                        autoComplete: 'new-password',
                      })}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <CustomTextField
                      {...fieldProps('confirmPassword', 'Confirm New Password', {
                        type: 'password',
                        autoComplete: 'new-password',
                      })}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ mb: 4 }} />

                <SectionTitle icon={ShieldQuestion}>Security Question</SectionTitle>
                <Typography variant="body2" color="text.secondary" mb={2}>
                  Used to reset your password if you ever forget it and don't know your old
                  password.
                </Typography>
                <Grid container spacing={2} mb={4}>
                  <Grid item xs={12} sm={8}>
                    <CustomTextField
                      select
                      {...fieldProps('securityQuestion', 'Security Question')}
                    >
                      <MenuItem value="">
                        <em>Select a question</em>
                      </MenuItem>
                      {SECURITY_QUESTIONS.map((question) => (
                        <MenuItem key={question} value={question}>
                          {question}
                        </MenuItem>
                      ))}
                    </CustomTextField>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <CustomTextField
                      {...fieldProps('newSecurityAnswer', 'Answer', {
                        autoComplete: 'off',
                        helperText:
                          (touched.newSecurityAnswer && errors.newSecurityAnswer) ||
                          (source?.securityQuestion
                            ? 'Leave blank to keep your current answer'
                            : ''),
                      })}
                    />
                  </Grid>
                </Grid>

                <Box display="flex" justifyContent="flex-end">
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={isSaving}
                    startIcon={isSaving ? <CircularProgress size={16} color="inherit" /> : <Save size={16} />}
                  >
                    {isSaving ? 'Saving...' : 'Save Profile'}
                  </Button>
                </Box>
              </Box>
            )}
      </Card>

      <Dialog open={bypassDialogOpen} onClose={() => setBypassDialogOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '10px' } }}>
        <DialogTitle>Verify Your Identity</DialogTitle>
        <DialogContent>
          {source?.securityQuestion ? (
            <>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Answer your security question to set a new password without your old one.
              </Typography>
              <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
                {source.securityQuestion}
              </Typography>
              <CustomTextField
                fullWidth
                label="Your Answer"
                autoComplete="off"
                value={bypassAnswer}
                onChange={(e) => setBypassAnswer(e.target.value)}
              />
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              You haven't set a security question yet. Set one in the "Security Question" section
              below and save your profile - then you'll be able to use this option in the future.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBypassDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          {source?.securityQuestion && (
            <Button
              variant="contained"
              onClick={handleVerifyBypass}
              disabled={isVerifying || !bypassAnswer}
            >
              {isVerifying ? 'Verifying...' : 'Verify'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default UserProfile;
