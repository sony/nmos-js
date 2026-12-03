import React from 'react';
import { Form } from 'react-final-form';
import { TestContext } from 'react-admin';
import { cleanup, fireEvent, render } from '@testing-library/react';
import ConnectionEditToolbar from './ConnectionEditToolbar';
import { CONNECTION_API_NOT_AVAILABLE } from './controlApiMessages';

afterEach(cleanup);

const renderToolbar = record =>
    render(
        <TestContext>
            <Form
                onSubmit={() => {}}
                initialValues={record}
                render={() => (
                    <ConnectionEditToolbar
                        record={record}
                        handleSubmitWithRedirect={() => {}}
                    />
                )}
            />
        </TestContext>
    );

describe('ConnectionEditToolbar', () => {
    it('offers Stage with a Connection API', () => {
        const { getByRole } = renderToolbar({
            $connectionAPI: 'http://example.com/x-nmos/connection/v1.2/',
        });
        expect(getByRole('button', { name: /stage/i }).disabled).toBe(false);
    });

    it('disables Stage without a Connection API', () => {
        const { getByRole } = renderToolbar({ $connectionAPI: null });
        expect(getByRole('button', { name: /stage/i }).disabled).toBe(true);
    });

    it('explains why Stage is disabled', async () => {
        const { getByRole, findByText } = renderToolbar({
            $connectionAPI: null,
        });
        fireEvent.mouseOver(getByRole('button', { name: /stage/i }));
        expect(await findByText(CONNECTION_API_NOT_AVAILABLE)).not.toBeNull();
    });
});
