import React from 'react';
import { Box, Typography } from '@mui/material';
import PropTypes from 'prop-types';

const EmptyState = ({ icon: Icon, title, subtitle }) => {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      textAlign="center"
      py={6}
      px={2}
    >
      {Icon && (
        <Box
          sx={{
            p: 2,
            mb: 2,
            borderRadius: '50%',
            bgcolor: 'action.hover',
            color: 'text.secondary',
            display: 'flex',
          }}
        >
          <Icon size={32} />
        </Box>
      )}
      <Typography variant="h6" fontWeight={600} color="text.primary">
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" mt={0.5} maxWidth={360}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
};

EmptyState.propTypes = {
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
};

export default EmptyState;
