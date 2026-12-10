import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithAdmin } from '../testUtils';
import CustomMenu from './menu';

describe('CustomMenu', () => {
    it('adds no history entry for the current page', () => {
        const { getLocation } = renderWithAdmin(<CustomMenu />, {
            initialPath: '/senders',
        });
        const historyLength = window.history.length;

        fireEvent.click(screen.getByText('Senders'));

        expect(getLocation().pathname).toBe('/senders');
        expect(window.history.length).toBe(historyLength);
    });

    it('adds a history entry for another page', () => {
        const { getLocation } = renderWithAdmin(<CustomMenu />, {
            initialPath: '/senders',
        });
        const historyLength = window.history.length;

        fireEvent.click(screen.getByText('Receivers'));

        expect(getLocation().pathname).toBe('/receivers');
        expect(window.history.length).toBe(historyLength + 1);
    });
});
