import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { RecordContextProvider } from 'react-admin';
import { ThemeProvider, createMuiTheme } from '@material-ui/core/styles';
import { cleanup, render } from '@testing-library/react';
import ConnectionShowActions from './ConnectionShowActions';

afterEach(cleanup);

const connectionAPI =
    'http://node.local/x-nmos/connection/v1.1/single/senders/sender-a';

// the tab is read from window.location rather than the router
const renderOnTab = (tab, record) => {
    window.history.pushState({}, '', `/#/senders/sender-a/show/${tab}`);
    return render(
        <ThemeProvider theme={createMuiTheme()}>
            <MemoryRouter>
                <RecordContextProvider value={{ record }}>
                    <ConnectionShowActions
                        basePath="/senders"
                        id="sender-a"
                        resource="senders"
                    />
                </RecordContextProvider>
            </MemoryRouter>
        </ThemeProvider>
    );
};

describe('ConnectionShowActions', () => {
    it.each(['active', 'staged', 'transportfile'])(
        'links the %s tab to the Connection API',
        tab => {
            const { queryByTitle } = renderOnTab(tab, {
                id: 'sender-a',
                $connectionAPI: connectionAPI,
            });
            expect(
                queryByTitle(`View raw ${connectionAPI}/${tab}`)
            ).not.toBeNull();
        }
    );

    it.each(['active', 'staged', 'transportfile'])(
        'offers no raw link on the %s tab without a Connection API',
        tab => {
            const { queryByTitle, queryByText } = renderOnTab(tab, {
                id: 'sender-a',
                $connectionAPI: null,
            });
            expect(queryByTitle(/^View raw/)).toBeNull();
            expect(queryByText('Edit')).toBeNull();
        }
    );
});
