import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { QUERY_API, apiUrl } from '../../settings';
import { renderWithAdmin } from '../../testUtils';
import ConnectButton from './ConnectButton';

const queryAPI = {
    id: 'registry@local.',
    name: 'registry',
    port: 8010,
    txt: { api_proto: 'http', api_ver: 'v1.2,v1.3' },
};

beforeEach(() => {
    window.localStorage.clear();
});

describe('ConnectButton', () => {
    it.each([
        [
            'a unicast hostname',
            { host_target: 'registry.example.', addresses: ['192.0.2.1'] },
            'http://registry.example.:8010/x-nmos/query/v1.3',
        ],
        [
            'the single address of an mDNS hostname',
            { host_target: 'registry.local.', addresses: ['192.0.2.1'] },
            'http://192.0.2.1:8010/x-nmos/query/v1.3',
        ],
    ])('connects to %s in one click', async (name, host, url) => {
        renderWithAdmin(<ConnectButton record={{ ...queryAPI, ...host }} />);

        fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

        expect(apiUrl(QUERY_API)).toBe(url);
        expect(
            await screen.findByText(`Connected to: ${url}`)
        ).toBeInTheDocument();
    });

    it('offers the hostname and each address of a multi-homed mDNS hostname', async () => {
        renderWithAdmin(
            <ConnectButton
                record={{
                    ...queryAPI,
                    host_target: 'registry.local.',
                    addresses: ['192.0.2.1', '198.51.100.1'],
                }}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
        const choices = screen.getAllByRole('menuitem');
        expect(choices.map(choice => choice.textContent)).toEqual([
            'http://registry.local.:8010/x-nmos/query/v1.3',
            'http://192.0.2.1:8010/x-nmos/query/v1.3',
            'http://198.51.100.1:8010/x-nmos/query/v1.3',
        ]);

        fireEvent.click(choices[2]);

        expect(apiUrl(QUERY_API)).toBe(
            'http://198.51.100.1:8010/x-nmos/query/v1.3'
        );
        expect(
            await screen.findByText(
                'Connected to: http://198.51.100.1:8010/x-nmos/query/v1.3'
            )
        ).toBeInTheDocument();
    });
});
