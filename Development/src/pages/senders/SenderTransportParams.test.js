import React from 'react';
import { RecordContextProvider } from 'react-admin';
import { screen } from '@testing-library/react';
import { renderInForm } from '../../testUtils';
import SenderTransportParamsCardsGrid from './SenderTransportParams';

const renderEdit = record =>
    renderInForm(
        <RecordContextProvider value={record}>
            <SenderTransportParamsCardsGrid />
        </RecordContextProvider>,
        { initialValues: record }
    );

describe('SenderTransportParamsCardsGrid Edit', () => {
    it.each([
        'urn:x-nmos:transport:mqtt',
        'urn:x-nmos:transport:rtp',
        'urn:x-nmos:transport:websocket',
        'urn:x-nmos:transport:mxl',
        undefined,
    ])('renders %s without staged parameters', transportType => {
        renderEdit({
            id: 'sender-a',
            $connectionAPI: null,
            $transporttype: transportType,
        });
        expect(screen.getByText('Transport Parameters')).toBeInTheDocument();
    });
});
