import React from 'react';
import {
    StyledEngineProvider,
    ThemeProvider,
    alpha,
    createTheme,
    decomposeColor,
    responsiveFontSizes,
} from '@mui/material/styles';
import { get } from 'lodash';
import CONFIG from '../config.json';
import { disabledSetting, useJSONSetting } from '../settings';

const alphaOf = color => {
    const { type, values } = decomposeColor(color);
    return type === 'rgba' || type === 'hsla' ? values[3] : 1;
};

export const ThemeContext = React.createContext({
    theme: 'light',
    toggleTheme: () => {},
});

export const AppThemeProvider = ({ children }) => {
    const themePalette = get(CONFIG, 'palette', {
        primary: {
            main: 'rgb(45,117,199)',
            contrastText: '#fff',
        },
        secondary: {
            main: 'rgb(0,47,103)',
            contrastText: '#fff',
        },
    });
    // the stored setting keeps the Material-UI v4 name for the palette mode
    const [themeState, setThemeState] = useJSONSetting('theme', {
        type: 'light',
    });

    const paletteInput = {
        info: { main: get(themePalette, 'primary.main') },
        // the Material-UI v4 greys, where MUI's differ
        ...(themeState.type === 'dark'
            ? { background: { default: '#303030', paper: '#424242' } }
            : {
                  background: { default: '#fafafa', paper: '#fff' },
                  text: { secondary: 'rgba(0, 0, 0, 0.54)' },
              }),
        ...themePalette,
        mode: themeState.type,
    };
    const { palette } = createTheme({ palette: paletteInput });
    const isDark = palette.mode === 'dark';
    const infoInk = isDark ? palette.info.light : palette.info.dark;
    const theme = responsiveFontSizes(
        createTheme({
            palette: paletteInput,
            sidebar: {
                width: 240,
                closedWidth: 72,
            },
            components: {
                // react-admin inputs take their variant and margin from here
                MuiTextField: {
                    defaultProps: {
                        variant: 'filled',
                        margin: 'dense',
                    },
                },
                // the Material-UI v4 light greys; MUI's are lighter
                MuiFilledInput: {
                    styleOverrides: {
                        root: isDark
                            ? {}
                            : {
                                  backgroundColor: 'rgba(0, 0, 0, 0.09)',
                                  '&:hover': {
                                      backgroundColor: 'rgba(0, 0, 0, 0.13)',
                                      '@media (hover: none)': {
                                          backgroundColor:
                                              'rgba(0, 0, 0, 0.09)',
                                      },
                                  },
                                  '&.Mui-focused': {
                                      backgroundColor: 'rgba(0, 0, 0, 0.09)',
                                  },
                                  '&.Mui-disabled': {
                                      backgroundColor: 'rgba(0, 0, 0, 0.12)',
                                  },
                              },
                    },
                },
                // otherwise the dark theme paints the app bar as paper
                MuiAppBar: {
                    defaultProps: {
                        enableColorOnDark: true,
                    },
                },
                // otherwise dark paper is lightened according to its elevation
                MuiPaper: {
                    styleOverrides: {
                        root: {
                            backgroundImage: 'none',
                        },
                    },
                },
                // react-admin only sets this in its own theme
                RaResettableTextField: {
                    defaultProps: {
                        size: 'small',
                    },
                },
                MuiTab: {
                    styleOverrides: {
                        root: ({ theme }) => ({
                            [theme.breakpoints.up('sm')]: {
                                minWidth: 160,
                            },
                        }),
                    },
                },
                MuiAlert: {
                    styleOverrides: {
                        // MUI's standardInfo uses darken(info, 0.9) fill in
                        // dark mode and darken(info, 0.6) text in light mode.
                        // Follow the palette instead: selected-action alpha
                        // for the wash, info.light / info.dark for the ink.
                        standardInfo: {
                            backgroundColor: alpha(
                                palette.info.main,
                                alphaOf(palette.action.selected)
                            ),
                            color: infoInk,
                            '& .MuiAlert-icon': {
                                color: isDark ? infoInk : palette.info.main,
                            },
                        },
                    },
                },
                // react-admin only sets this in its own theme
                RaToolbar: {
                    styleOverrides: {
                        root: {
                            backgroundColor: isDark
                                ? palette.grey[900]
                                : palette.grey[100],
                        },
                    },
                },
                RaReferenceField: {
                    styleOverrides: {
                        root: {
                            '& .RaReferenceField-link': {
                                color: 'inherit',
                                textDecoration: 'none',
                                '& > *': {
                                    color: 'inherit',
                                },
                            },
                        },
                    },
                },
            },
        })
    );

    const toggleTheme = () => {
        if (disabledSetting('theme')) return;
        const toggledType = themeState.type === 'light' ? 'dark' : 'light';
        setThemeState({ type: toggledType });
    };

    return (
        <ThemeContext.Provider value={{ theme: themeState.type, toggleTheme }}>
            <StyledEngineProvider injectFirst>
                <ThemeProvider theme={theme}>
                    {React.cloneElement(children, { theme })}
                </ThemeProvider>
            </StyledEngineProvider>
        </ThemeContext.Provider>
    );
};

export default ThemeContext;
