import { createTheme } from "@mui/material/styles";
import typography from "./Typography";
import { shadows } from "./Shadows";
import componentOverrides from "./ComponentOverrides";

const baseDarkTheme = createTheme({
  direction: 'ltr',
  palette: {
    mode: 'dark',
    primary: {
      main: '#5D87FF',
      light: 'rgba(93,135,255,0.15)',
      dark: '#4570EA',
    },
    secondary: {
      main: '#49BEFF',
      light: 'rgba(73,190,255,0.15)',
      dark: '#23afdb',
    },
    success: {
      main: '#13DEB9',
      light: 'rgba(19,222,185,0.15)',
      dark: '#02b3a9',
      contrastText: '#ffffff',
    },
    info: {
      main: '#539BFF',
      light: 'rgba(83,155,255,0.15)',
      dark: '#1682d4',
      contrastText: '#ffffff',
    },
    error: {
      main: '#FA896B',
      light: 'rgba(250,137,107,0.15)',
      dark: '#f3704d',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#FFAE1F',
      light: 'rgba(255,174,31,0.15)',
      dark: '#ae8e59',
      contrastText: '#ffffff',
    },
    purple: {
      A50: 'rgba(102,16,242,0.15)',
      A100: '#8b6cf6',
      A200: '#7c93c9',
    },
    grey: {
      100: '#1E2531',
      200: '#242C3B',
      300: '#2A3547',
      400: '#7C8FAC',
      500: '#94A3B8',
      600: '#CBD5E1',
    },
    text: {
      primary: '#EAEFF4',
      secondary: '#94A3B8',
    },
    background: {
      default: '#101722',
      paper: '#171F2C',
    },
    action: {
      disabledBackground: 'rgba(234,239,244,0.12)',
      hoverOpacity: 0.04,
      hover: '#1E2531',
    },
    divider: 'rgba(234,239,244,0.08)',
  },
  typography,
  shadows,
  components: componentOverrides,
},

);

export { baseDarkTheme };
