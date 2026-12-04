import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { get } from 'lodash';
import CONFIG from './config.json';
import authProvider from './authProvider';
import { getJSONSetting } from './settings';
import { AppThemeProvider } from './theme/ThemeContext';
import App from './App';

const mockDataProvider = jest.fn();

// react-admin only adapts a legacy dataProvider that is an instanceof Function,
// which a jest.fn from outside the test environment is not
jest.mock('./dataProvider', () => ({
    __esModule: true,
    ...jest.requireActual('./dataProvider'),
    default: (...args) => mockDataProvider(...args),
}));

jest.mock('./authProvider', () => ({
    __esModule: true,
    ...jest.requireActual('./authProvider'),
    default: {
        login: jest.fn(),
        logout: jest.fn(),
        checkAuth: jest.fn(),
        checkError: jest.fn(),
        getIdentity: jest.fn(),
        getPermissions: jest.fn(),
    },
}));

const menuItems = [
    'Home',
    'Settings',
    'Nodes',
    'Devices',
    'Sources',
    'Flows',
    'Senders',
    'Receivers',
    'Connections',
    'Subscriptions',
    'Query APIs',
    'Logs',
];

const renderApp = (initialPath = '/') => {
    window.history.replaceState(null, '', `#${initialPath}`);
    return render(
        <AppThemeProvider>
            <App />
        </AppThemeProvider>
    );
};

const menuLink = name => screen.getByRole('menuitem', { name });

beforeEach(() => {
    window.localStorage.clear();
    mockDataProvider.mockResolvedValue({ data: [], total: 0 });
    authProvider.checkAuth.mockResolvedValue();
    authProvider.checkError.mockResolvedValue();
    authProvider.getPermissions.mockResolvedValue('guest');
    authProvider.getIdentity.mockResolvedValue(null);
    authProvider.logout.mockResolvedValue();
});

describe('App', () => {
    it('opens on the about page with every page in the menu', async () => {
        renderApp();

        expect(
            await screen.findByText(get(CONFIG, 'about', 'An NMOS Client'))
        ).toBeInTheDocument();
        for (const name of menuItems) {
            expect(menuLink(name)).toBeInTheDocument();
        }
        expect(menuLink('Home')).toHaveAttribute('aria-current', 'page');
    });

    it('opens a list from the menu', async () => {
        renderApp();

        fireEvent.click(await screen.findByRole('menuitem', { name: 'Nodes' }));

        expect(window.location.hash).toBe('#/nodes');
        await waitFor(() =>
            expect(menuLink('Nodes')).toHaveAttribute('aria-current', 'page')
        );
        await waitFor(() =>
            expect(mockDataProvider).toHaveBeenCalledWith(
                'GET_LIST',
                'nodes',
                expect.anything()
            )
        );
    });

    it('offers to log in when authorization is enabled', async () => {
        window.localStorage.setItem('Auth Enabled', 'true');
        renderApp();

        expect(
            await screen.findByRole('button', { name: 'Login' })
        ).toBeInTheDocument();
    });

    it('logs out and hides the login when authorization is disabled', async () => {
        window.localStorage.setItem('Auth Enabled', 'false');
        authProvider.getIdentity.mockResolvedValue({ id: 'user' });
        renderApp();

        await screen.findByText(get(CONFIG, 'about', 'An NMOS Client'));
        expect(
            screen.queryByRole('button', { name: 'Login' })
        ).not.toBeInTheDocument();
        await waitFor(() => expect(authProvider.logout).toHaveBeenCalled());
    });

    it('toggles the theme from the app bar', async () => {
        renderApp();

        fireEvent.click(
            await screen.findByRole('button', { name: 'Toggle theme' })
        );

        await waitFor(() =>
            expect(getJSONSetting('theme')).toEqual({ type: 'dark' })
        );
    });
});

describe('App bar refresh', () => {
    it('refreshes a list every minute by default and can be turned off', async () => {
        renderApp('/nodes');
        const intervalButton = await screen.findByRole('button', {
            name: '1m',
        });
        expect(intervalButton).toBeEnabled();

        fireEvent.click(intervalButton);
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Off' }));

        await waitFor(() =>
            expect(window.localStorage.getItem('refresh time')).toBe('0')
        );
        expect(
            screen.queryByRole('button', { name: '1m' })
        ).not.toBeInTheDocument();
    });

    it.each([
        ['a create page', '/subscriptions/create'],
        ['the settings page', '/settings'],
    ])('does not refresh %s', async (name, path) => {
        renderApp(path);

        expect(
            await screen.findByRole('button', { name: '1m' })
        ).toBeDisabled();
    });
});
