import React from 'react';
import { Form } from 'react-final-form';
import arrayMutators from 'final-form-arrays';
import { cleanup, render } from '@testing-library/react';
import ReceiverTransportParamsCardsGrid from './ReceiverTransportParams';

afterEach(cleanup);

const renderEdit = record =>
    render(
        <Form
            onSubmit={() => {}}
            mutators={{ ...arrayMutators }}
            initialValues={record}
            render={() => <ReceiverTransportParamsCardsGrid record={record} />}
        />
    );

describe('ReceiverTransportParamsCardsGrid Edit', () => {
    it.each([
        'urn:x-nmos:transport:mqtt',
        'urn:x-nmos:transport:rtp',
        'urn:x-nmos:transport:websocket',
        'urn:x-nmos:transport:mxl',
        undefined,
    ])('renders %s without staged parameters', transportType => {
        const { queryByText } = renderEdit({
            id: 'receiver-a',
            $connectionAPI: null,
            $transporttype: transportType,
        });
        expect(queryByText('Transport Parameters')).not.toBeNull();
    });
});
