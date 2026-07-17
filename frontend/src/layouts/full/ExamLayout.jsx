import React from 'react';
import { styled, Box } from '@mui/material';
import { Outlet } from 'react-router-dom';

import Header from './header/Header';

const PageWrapper = styled('div')(() => ({}));

const ExamLayout = () => {
  return (
    <Box>
      {/* ------------------------------------------- */}
      {/* Main Wrapper */}
      {/* ------------------------------------------- */}
      <PageWrapper>
        {/* ------------------------------------------- */}
        {/* Header */}
        {/* ------------------------------------------- */}
        <Header />
        {/* ------------------------------------------- */}
        {/* PageContent */}
        {/* ------------------------------------------- */}
        <Outlet />
      </PageWrapper>
    </Box>
  );
};

export default ExamLayout;
