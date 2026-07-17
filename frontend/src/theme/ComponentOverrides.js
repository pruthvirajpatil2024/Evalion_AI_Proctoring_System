// Shared component-level style overrides for both light and dark themes -
// pill-shaped buttons, smooth hover lift, rounder cards/inputs. Kept mode-agnostic
// (colors come from the palette already in scope) so both themes stay visually
// consistent and this only needs to be written once.
const componentOverrides = {
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: '50px',
        padding: '10px 22px',
        fontWeight: 600,
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
        },
      },
      contained: {
        boxShadow: 'none',
        '&:hover': {
          boxShadow: '0 10px 24px -8px rgba(93, 135, 255, 0.5)',
        },
      },
      outlined: {
        borderWidth: '1.5px',
        '&:hover': {
          borderWidth: '1.5px',
        },
      },
      sizeLarge: {
        padding: '12px 28px',
        fontSize: '1rem',
      },
    },
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        transition: 'transform 0.2s ease, background-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-1px)',
        },
      },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: {
        borderRadius: '10px',
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      rounded: {
        borderRadius: '10px',
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        fontWeight: 600,
      },
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: '12px',
      },
    },
  },
};

export default componentOverrides;
