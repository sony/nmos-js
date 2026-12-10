import React from 'react';
import { RecordContextProvider, ResourceContextProvider } from 'react-admin';
import { screen } from '@testing-library/react';
import { renderWithAdmin } from '../testUtils';
import ConnectionShowActions from './ConnectionShowActions';

const connectionAPI =
    'http://node.local/x-nmos/connection/v1.1/single/senders/sender-a';

const renderOnTab = (tab, record) =>
    renderWithAdmin(
        <ResourceContextProvider value="senders">
            <RecordContextProvider value={record}>
                <ConnectionShowActions />
            </RecordContextProvider>
        </ResourceContextProvider>,
        { initialPath: `/senders/sender-a/show/${tab}` }
    );

describe('ConnectionShowActions', () => {
    it.each(['active', 'staged', 'transportfile'])(
        'links the %s tab to the Connection API',
        tab => {
            renderOnTab(tab, {
                id: 'sender-a',
                $connectionAPI: connectionAPI,
            });
            expect(
                screen.getByTitle(`View raw ${connectionAPI}/${tab}`)
            ).toBeInTheDocument();
        }
    );

    it.each(['active', 'staged', 'transportfile'])(
        'offers no raw link on the %s tab without a Connection API',
        tab => {
            renderOnTab(tab, {
                id: 'sender-a',
                $connectionAPI: null,
            });
            expect(screen.queryByTitle(/^View raw/)).not.toBeInTheDocument();
            expect(screen.queryByText('Edit')).not.toBeInTheDocument();
        }
    );
});
