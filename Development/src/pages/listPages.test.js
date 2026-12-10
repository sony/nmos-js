import { RefreshButton } from 'react-admin';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithAdmin } from '../testUtils';
import { DevicesList } from './devices';
import { FlowsList } from './flows';
import { LogsList } from './logs';
import { NodesList } from './nodes';
import { QueryAPIsList } from './queryapis';
import { ReceiversList } from './receivers';
import { SendersList } from './senders';
import { SourcesList } from './sources';
import { SubscriptionsList } from './subscriptions';

const listPages = [
    {
        name: 'nodes',
        list: NodesList,
        record: {
            id: 'node-a',
            label: 'Node A',
            hostname: 'node-a.local',
            api: { versions: ['v1.3'] },
        },
        linkText: 'Node A',
    },
    {
        name: 'devices',
        list: DevicesList,
        record: {
            id: 'device-a',
            label: 'Device A',
            type: 'urn:x-nmos:device:generic',
            controls: [],
        },
        linkText: 'Device A',
    },
    {
        name: 'sources',
        list: SourcesList,
        record: {
            id: 'source-a',
            label: 'Source A',
            format: 'urn:x-nmos:format:video',
        },
        linkText: 'Source A',
    },
    {
        name: 'flows',
        list: FlowsList,
        record: {
            id: 'flow-a',
            label: 'Flow A',
            format: 'urn:x-nmos:format:video',
            media_type: 'video/raw',
        },
        linkText: 'Flow A',
    },
    {
        name: 'senders',
        list: SendersList,
        record: {
            id: 'sender-a',
            label: 'Sender A',
            transport: 'urn:x-nmos:transport:rtp.mcast',
            subscription: { active: false, receiver_id: null },
        },
        linkText: 'Sender A',
    },
    {
        name: 'receivers',
        list: ReceiversList,
        record: {
            id: 'receiver-a',
            label: 'Receiver A',
            format: 'urn:x-nmos:format:video',
            transport: 'urn:x-nmos:transport:rtp',
            subscription: { active: false, sender_id: null },
        },
        linkText: 'Receiver A',
    },
    {
        name: 'subscriptions',
        list: SubscriptionsList,
        record: {
            id: 'subscription-a',
            resource_path: '/senders',
            persist: false,
            max_update_rate_ms: 100,
        },
        linkText: '/senders',
    },
    {
        name: 'logs',
        list: LogsList,
        record: {
            id: 'log-a',
            timestamp: '2026-12-02T11:00:00Z',
            level: 0,
            message: 'Registered',
        },
        linkText: '2026-12-02T11:00:00Z',
    },
    {
        name: 'queryapis',
        list: QueryAPIsList,
        record: {
            id: 'registry-a',
            name: 'Registry A',
            txt: { api_ver: 'v1.2,v1.3', api_proto: 'http', pri: '100' },
            host_target: 'registry-a.example.',
            addresses: ['192.0.2.1'],
            port: 80,
        },
        linkText: 'Registry A',
        // DNS-SD browsing has no paging
        unpaged: true,
    },
];

const pageURL = name => `http://registry.local/${name}?paging.limit=10`;
const nextPageURL = name => `http://registry.local/${name}?paging.since=1`;

const renderListPage = ({ name, list, record }, ui = null) => {
    const getList = jest.fn().mockResolvedValue({
        data: [record],
        total: 1,
        url: pageURL(name),
        pagination: { next: nextPageURL(name) },
    });
    const rendered = renderWithAdmin(ui, {
        dataProvider: { getList },
        initialPath: `/${name}`,
        resources: [{ name, list, show: () => null }],
    });
    return { ...rendered, getList };
};

beforeEach(() => {
    window.localStorage.clear();
});

describe.each(listPages)('$name list', page => {
    it('links each record to its show page', async () => {
        const { getLocation } = renderListPage(page);

        fireEvent.click(await screen.findByText(page.linkText));
        expect(getLocation().pathname).toBe(
            `/${page.name}/${page.record.id}/show`
        );
    });

    it('keeps showing its records when a refresh fails', async () => {
        const { getList } = renderListPage(page, <RefreshButton />);
        await screen.findByText(page.linkText);
        getList.mockRejectedValue(new Error('No registry'));

        fireEvent.click(screen.getByRole('button', { name: /refresh/i }));

        expect(await screen.findByText('No registry')).toBeInTheDocument();
        expect(screen.getByText(page.linkText)).toBeInTheDocument();
    });

    it('offers the raw response of the current page', async () => {
        renderListPage(page);

        expect(
            await screen.findByTitle(`View raw ${pageURL(page.name)}`)
        ).toBeInTheDocument();
    });
});

describe.each(listPages.filter(page => !page.unpaged))('$name list', page => {
    it('requests the next page from its pagination URL', async () => {
        const { getList } = renderListPage(page);
        const nextButton = await screen.findByRole('button', {
            name: /next/,
        });
        expect(screen.getByRole('button', { name: /prev/ })).toBeDisabled();

        fireEvent.click(nextButton);
        await waitFor(() =>
            expect(getList).toHaveBeenLastCalledWith(
                page.name,
                expect.objectContaining({
                    paginationURL: nextPageURL(page.name),
                })
            )
        );
    });
});

it('links the subscriptions list to the create page', async () => {
    const subscriptions = listPages.find(page => page.name === 'subscriptions');
    const { getLocation } = renderWithAdmin(null, {
        dataProvider: {
            getList: jest.fn().mockResolvedValue({
                data: [subscriptions.record],
                total: 1,
            }),
        },
        initialPath: '/subscriptions',
        resources: [{ ...subscriptions, create: () => null, show: () => null }],
    });

    fireEvent.click(await screen.findByRole('link', { name: /create/i }));
    expect(getLocation().pathname).toBe('/subscriptions/create');
});
