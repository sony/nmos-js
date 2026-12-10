import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { FRIENDLY_PARAMETERS } from '../settings';
import { renderInForm, renderWithTheme } from '../testUtils';
import { ActivationModeField, ActivationModeInput } from './ActivationMode';

const renderModeInput = mode =>
    renderInForm(
        <ActivationModeInput source="activation.mode" label="Mode" />,
        { initialValues: { activation: { mode } } }
    );

const choose = dataValue => {
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Mode/ }));
    fireEvent.click(document.querySelector(`li[data-value="${dataValue}"]`));
};

beforeEach(() => {
    window.localStorage.clear();
});

describe('ActivationModeInput', () => {
    it('stages a mode', () => {
        const { getValues } = renderModeInput(null);

        choose('activate_scheduled_relative');

        expect(getValues().activation.mode).toBe('activate_scheduled_relative');
    });

    it('stages null for the empty choice', () => {
        const { getValues } = renderModeInput('activate_immediate');

        choose('');

        expect(getValues().activation.mode).toBeNull();
    });

    it.each([
        [false, 'activate_immediate'],
        [true, 'Immediate'],
    ])('with friendly names %s shows %s', (friendly, shown) => {
        window.localStorage.setItem(FRIENDLY_PARAMETERS, String(friendly));
        renderModeInput('activate_immediate');

        expect(
            screen.getByRole('combobox', { name: /^Mode/ })
        ).toHaveTextContent(shown);
    });
});

describe('ActivationModeField', () => {
    it.each([
        [false, 'activate_immediate', 'Immediate'],
        [true, 'Immediate', 'activate_immediate'],
    ])(
        'with friendly names %s shows %s with %s in the tooltip',
        async (friendly, shown, tooltip) => {
            window.localStorage.setItem(FRIENDLY_PARAMETERS, String(friendly));
            renderWithTheme(
                <ActivationModeField
                    record={{ mode: 'activate_immediate' }}
                    source="mode"
                />
            );

            fireEvent.mouseOver(screen.getByText(shown));

            expect(await screen.findByRole('tooltip')).toHaveTextContent(
                tooltip
            );
        }
    );

    it('shows an unknown mode as it is', () => {
        renderWithTheme(
            <ActivationModeField record={{ mode: 'other' }} source="mode" />
        );

        expect(screen.getByText('other')).toBeInTheDocument();
    });
});
