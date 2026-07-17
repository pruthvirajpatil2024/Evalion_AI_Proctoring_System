import React, { Suspense } from "react";
import { Box, CircularProgress } from "@mui/material";

const RouteLoadingFallback = () => (
  <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
    <CircularProgress />
  </Box>
);

const Loadable = (Component) => (props) =>
(
  <Suspense fallback={<RouteLoadingFallback />}>
    <Component {...props} />
  </Suspense>
);

export default Loadable;
