// Theme Provider
import { CssBaseline, ThemeProvider } from '@mui/material';
import { baselightTheme } from './theme/DefaultColors';
import { baseDarkTheme } from './theme/DarkColors';
// Router Provider
import { RouterProvider } from 'react-router-dom';
import Router from './routes/Router';

// Redux Provider
import { Provider } from 'react-redux';
import store from './store';
// Tostify
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
// Cheating Log Provider
import { CheatingLogProvider } from './context/CheatingLogContext';
// Screen Share Provider - depends on CheatingLogProvider, must nest inside it
import { ScreenShareProvider } from './context/ScreenShareContext';
// Theme Mode (dark/light) Provider
import { ThemeModeProvider, useThemeMode } from './context/ThemeModeContext';

const ThemedApp = () => {
  const { mode } = useThemeMode();
  const theme = mode === 'dark' ? baseDarkTheme : baselightTheme;

  return (
    <ThemeProvider theme={theme}>
      <Provider store={store}>
        <CheatingLogProvider>
          <ScreenShareProvider>
            <ToastContainer theme={mode} />
            <CssBaseline />
            <RouterProvider router={Router} />
          </ScreenShareProvider>
        </CheatingLogProvider>
      </Provider>
    </ThemeProvider>
  );
};

function App() {
  return (
    <ThemeModeProvider>
      <ThemedApp />
    </ThemeModeProvider>
  );
}

export default App;
