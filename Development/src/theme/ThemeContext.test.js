import React, { useContext } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { AppBar, FilledInput, Paper } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CONFIG from '../config.json';
import { AppThemeProvider, ThemeContext } from './ThemeContext';

const ThemeConsumer = () => {
    const { theme: themeType, toggleTheme } = useContext(ThemeContext);
    const theme = useTheme();
    return (
        <button onClick={toggleTheme}>
            {`${themeType} ${theme.palette.mode} ${theme.sidebar.width}`}
        </button>
    );
};

const renderTheme = () =>
    render(
        <AppThemeProvider>
            <ThemeConsumer />
        </AppThemeProvider>
    );

// the palette that build-nmos-cpp patches into config.json
const buildNmosCppPalette = {
    primary: { main: '#76b900', contrastText: '#fff' },
    secondary: { main: '#76b900', contrastText: '#fff' },
};
const standardPalette = CONFIG.palette;

beforeEach(() => {
    window.localStorage.clear();
});

afterEach(() => {
    CONFIG.palette = standardPalette;
});

describe('AppThemeProvider', () => {
    it('starts with the light theme and the sidebar width', () => {
        renderTheme();

        expect(screen.getByRole('button')).toHaveTextContent('light light 240');
    });

    it('toggles between light and dark', () => {
        renderTheme();

        fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('button')).toHaveTextContent('dark dark');

        fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('button')).toHaveTextContent('light light');
    });

    it('remembers the dark theme', () => {
        const { unmount } = renderTheme();
        fireEvent.click(screen.getByRole('button'));
        unmount();

        renderTheme();

        expect(screen.getByRole('button')).toHaveTextContent('dark dark');
    });
});

describe.each([
    ['standard', standardPalette],
    ['build-nmos-cpp', buildNmosCppPalette],
])('AppThemeProvider with the %s palette', (name, palette) => {
    const renderInTheme = (mode, ui) => {
        CONFIG.palette = palette;
        window.localStorage.setItem('theme', JSON.stringify({ type: mode }));
        const Themed = () => ui;
        return render(
            <AppThemeProvider>
                <Themed />
            </AppThemeProvider>
        );
    };

    // react-admin's app bar is secondary unless told otherwise
    it.each(['light', 'dark'])(
        'paints the app bar in the secondary colour in the %s theme',
        mode => {
            renderInTheme(mode, <AppBar color="secondary">Title</AppBar>);

            const appBar = screen.getByText('Title');
            expect(appBar).toHaveStyle({
                '--AppBar-background': palette.secondary.main,
                '--AppBar-color': palette.secondary.contrastText,
            });
            // jsdom drops declarations that use var(), so the rule that
            // paints with these is read from Emotion's style text; the dark
            // theme paints the app bar as paper by leaving it out
            const appBarClass = [...appBar.classList].find(name =>
                name.startsWith('css-')
            );
            const styleText = [...document.querySelectorAll('style')]
                .map(style => style.textContent)
                .join('');
            expect(styleText).toMatch(
                new RegExp(
                    `\\.${appBarClass}\\{[^}]*background-color:var\\(--AppBar-background\\)`
                )
            );
        }
    );

    it.each([
        ['light', '#fafafa', '#fff'],
        ['dark', '#303030', '#424242'],
    ])(
        'keeps the Material-UI v4 backgrounds in the %s theme',
        (mode, pageBackground, paperBackground) => {
            const BackgroundConsumer = () => {
                const { background } = useTheme().palette;
                return `${background.default} ${background.paper}`;
            };
            renderInTheme(mode, <BackgroundConsumer />);

            expect(
                screen.getByText(`${pageBackground} ${paperBackground}`)
            ).toBeInTheDocument();
        }
    );

    it.each([
        ['light', 'rgba(0, 0, 0, 0.54)'],
        ['dark', 'rgba(255, 255, 255, 0.7)'],
    ])(
        'keeps the Material-UI v4 secondary text in the %s theme',
        (mode, secondaryText) => {
            const TextConsumer = () => useTheme().palette.text.secondary;
            renderInTheme(mode, <TextConsumer />);

            expect(screen.getByText(secondaryText)).toBeInTheDocument();
        }
    );

    it.each([
        ['light', 'rgba(0, 0, 0, 0.09)'],
        ['dark', 'rgba(255, 255, 255, 0.09)'],
    ])(
        'keeps the Material-UI v4 filled input background in the %s theme',
        (mode, inputBackground) => {
            renderInTheme(mode, <FilledInput defaultValue="Input" />);

            expect(
                screen
                    .getByDisplayValue('Input')
                    .closest('.MuiFilledInput-root')
            ).toHaveStyle({ backgroundColor: inputBackground });
        }
    );

    it('draws dark cards without the elevation overlay', () => {
        renderInTheme('dark', <Paper elevation={4}>Card</Paper>);

        expect(screen.getByText('Card')).toHaveStyle({
            backgroundColor: '#424242',
            backgroundImage: 'none',
        });
    });
});
