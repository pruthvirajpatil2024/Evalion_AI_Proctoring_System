import React from 'react';
import { Box, Card, CardContent, Typography, Stack } from '@mui/material';
import PropTypes from 'prop-types';

const PageHeader = ({ icon: Icon, title, subtitle, action }) => {
  return (
    <Card elevation={2} sx={{ borderRadius: '12px', mb: 3 }}>
      <CardContent
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          {Icon && (
            <Box
              sx={{
                p: 1.5,
                borderRadius: '10px',
                bgcolor: 'primary.light',
                color: 'primary.main',
                display: 'flex',
              }}
            >
              <Icon size={24} />
            </Box>
          )}
          <Box>
            <Typography variant="h3" fontWeight={700} color="text.primary">
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Stack>
        {action}
      </CardContent>
    </Card>
  );
};

PageHeader.propTypes = {
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  action: PropTypes.node,
};

export default PageHeader;
