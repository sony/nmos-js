import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
    AuthContextProvider,
    BRIDGE_FORCED,
    QUERY_API,
    SettingsContextProvider,
    apiPagingLimit,
    apiUrl,
    apiUsingRql,
    authClientId,
    bridgeMode,
    usingAuth,
} from '../settings';
import { AppThemeProvider } from '../theme/ThemeContext';
import Settings from './settings';

const renderSettings = () =>
    render(
        <AppThemeProvider>
            <SettingsContextProvider>
                <AuthContextProvider>
                    <Settings />
                </AuthContextProvider>
            </SettingsContextProvider>
        </AppThemeProvider>
    );

// the text fields have no id, so their labels are not associated with the inputs
const textInput = label =>
    screen
        .getByText(label, { selector: 'label' })
        .parentElement.querySelector('input');

const openTab = name => fireEvent.click(screen.getByRole('tab', { name }));

const chooseOption = (selectLabel, optionName) => {
    fireEvent.mouseDown(screen.getByRole('button', { name: selectLabel }));
    fireEvent.click(
        within(screen.getByRole('listbox')).getByRole('option', {
            name: optionName,
        })
    );
};

beforeEach(() => {
    window.localStorage.clear();
});

describe('Settings', () => {
    it('stores the Query API', () => {
        renderSettings();
        openTab('Basic');

        fireEvent.change(textInput('Query API'), {
            target: { value: 'http://registry.local/x-nmos/query/v1.3' },
        });

        expect(apiUrl(QUERY_API)).toBe(
            'http://registry.local/x-nmos/query/v1.3'
        );
    });

    it('stores the RQL switch', () => {
        renderSettings();
        openTab('Basic');
        expect(apiUsingRql()).toBe(true);

        fireEvent.click(screen.getByLabelText('RQL'));

        expect(apiUsingRql()).toBe(false);
    });

    it('stores the paging limit', () => {
        renderSettings();
        openTab('Basic');

        chooseOption(/^10/, '20');

        expect(apiPagingLimit()).toBe(20);
    });

    it('enables the authorization settings with the Authorization switch', () => {
        renderSettings();
        openTab('Advanced');
        expect(textInput('Client ID')).toBeDisabled();

        fireEvent.click(screen.getByLabelText('Authorization'));
        fireEvent.change(textInput('Client ID'), {
            target: { value: 'nmos-js-client' },
        });

        expect(usingAuth()).toBe(true);
        expect(authClientId()).toBe('nmos-js-client');
        expect(textInput('Authorization API')).toBeEnabled();
    });

    it('stores the bridge mode', () => {
        renderSettings();
        openTab('Advanced');

        chooseOption(/^No Bridge/, 'Forced Bridge');

        expect(bridgeMode()).toBe(BRIDGE_FORCED);
    });

    it('keeps the selected tab when remounted', () => {
        const { unmount } = renderSettings();
        openTab('Advanced');
        unmount();

        renderSettings();

        expect(screen.getByRole('tab', { name: 'Advanced' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
    });
});
