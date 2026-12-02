import React, { useContext } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { useTheme } from '@material-ui/styles';
import { AppThemeProvider, ThemeContext } from './ThemeContext';

const ThemeConsumer = () => {
    const { theme: themeType, toggleTheme } = useContext(ThemeContext);
    const theme = useTheme();
    return (
        <button onClick={toggleTheme}>
            {`${themeType} ${theme.palette.type} ${theme.sidebar.width}`}
        </button>
    );
};

const renderTheme = () =>
    render(
        <AppThemeProvider>
            <ThemeConsumer />
        </AppThemeProvider>
    );

beforeEach(() => {
    window.localStorage.clear();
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
