import React, { useEffect } from 'react';
import { Box, Container, Typography, Button } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useScreenShare } from 'src/context/ScreenShareContext';

const Success = () => {
  const navigate = useNavigate();
  const { stopSharing } = useScreenShare();

  useEffect(() => {
    // The exam attempt is over - release the screen share so the browser's
    // sharing indicator clears instead of continuing to run in the background.
    stopSharing();

    // You can add any additional logic here
    // For example, if you want to automatically redirect after a certain time
    setTimeout(() => {
      navigate('/');
    }, 5000); // Redirect after 5 seconds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box
      display="flex"
      flexDirection="column"
      height="100vh"
      textAlign="center"
      justifyContent="center"
    >
      <Container maxWidth="md">
        <Typography align="center" variant="h1" mb={4}>
          Test is Submitted Successfully!!!
        </Typography>
        <Typography align="center" variant="h4" mb={4}>
          You can safely close the window now.
        </Typography>
        <Button color="primary" variant="contained" component={Link} to="/" disableElevation>
          Go Back to Home
        </Button>
      </Container>
    </Box>
  );
};

export default Success;
