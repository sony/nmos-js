import React from 'react';
import { RecordContextProvider } from 'react-admin';
import { fireEvent, screen } from '@testing-library/react';
import { renderInForm } from '../testUtils';
import ConnectionEditToolbar from './ConnectionEditToolbar';
import { CONNECTION_API_NOT_AVAILABLE } from './controlApiMessages';

const connectionAPI = 'http://example.com/x-nmos/connection/v1.2/';

const renderToolbar = (
    activation,
    record = { $connectionAPI: connectionAPI }
) => {
    const handleSubmit = jest.fn(event => event.preventDefault());
    renderInForm(
        <RecordContextProvider value={record}>
            <form onSubmit={handleSubmit}>
                <ConnectionEditToolbar />
            </form>
        </RecordContextProvider>,
        { initialValues: { ...record, $staged: { activation } } }
    );
    return handleSubmit;
};

describe('ConnectionEditToolbar', () => {
    it.each([
        [null, 'Stage'],
        ['activate_immediate', 'Activate'],
        ['activate_scheduled_relative', 'Activate Scheduled'],
        ['activate_scheduled_absolute', 'Activate Scheduled'],
    ])('with mode %s submits with %s', (mode, label) => {
        const handleSubmit = renderToolbar({
            mode,
            requested_time: null,
            activation_time: null,
        });

        fireEvent.click(screen.getByRole('button', { name: label }));

        expect(handleSubmit).toHaveBeenCalled();
    });

    it('cancels a pending scheduled activation once the mode is cleared', () => {
        const handleSubmit = renderToolbar({
            mode: null,
            requested_time: '1700000000:0',
            activation_time: '1700000000:0',
        });

        fireEvent.click(
            screen.getByRole('button', { name: 'Cancel Scheduled Activation' })
        );

        expect(handleSubmit).toHaveBeenCalled();
    });

    it('disables the cancel while the scheduled mode is still set', () => {
        renderToolbar({
            mode: 'activate_scheduled_absolute',
            requested_time: '1700000000:0',
            activation_time: '1700000000:0',
        });

        expect(
            screen.getByRole('button', { name: 'Cancel Scheduled Activation' })
        ).toBeDisabled();
    });

    it('disables Stage without a Connection API', () => {
        renderToolbar(undefined, { $connectionAPI: null });

        expect(screen.getByRole('button', { name: 'Stage' })).toBeDisabled();
    });

    it('explains why Stage is disabled', async () => {
        renderToolbar(undefined, { $connectionAPI: null });

        fireEvent.mouseOver(screen.getByRole('button', { name: 'Stage' }));

        expect(
            await screen.findByText(CONNECTION_API_NOT_AVAILABLE)
        ).toBeInTheDocument();
    });
});
