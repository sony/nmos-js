import { fireEvent, screen, waitFor } from '@testing-library/react';
import { recordsDataProvider, renderWithAdmin } from '../testUtils';
import { FlowsShow } from './flows';
import { LogsShow } from './logs';
import { NodesShow } from './nodes';
import { QueryAPIsShow } from './queryapis';
import { SourcesShow } from './sources';
import { SubscriptionsList, SubscriptionsShow } from './subscriptions';

const showPages = [
    {
        name: 'nodes',
        show: NodesShow,
        record: {
            id: 'node-a',
            version: '1700000000:0',
            label: 'Node A',
            description: '',
            tags: {},
            href: 'http://node.local/',
            hostname: 'node-a.local',
            api: { versions: ['v1.3'], endpoints: [] },
            services: [],
            clocks: [],
            interfaces: [],
        },
        text: 'node-a.local',
        rawURL: 'http://localhost/x-nmos/query/v1.3/nodes/node-a',
    },
    {
        name: 'sources',
        show: SourcesShow,
        record: {
            id: 'source-a',
            version: '1700000000:0',
            label: 'Source A',
            description: '',
            tags: {},
            format: 'urn:x-nmos:format:video',
            caps: {},
            device_id: 'device-a',
            parents: [],
            clock_name: null,
        },
        text: 'Source A',
        rawURL: 'http://localhost/x-nmos/query/v1.3/sources/source-a',
    },
    {
        name: 'flows',
        show: FlowsShow,
        record: {
            id: 'flow-a',
            version: '1700000000:0',
            label: 'Flow A',
            description: '',
            tags: {},
            format: 'urn:x-nmos:format:video',
            media_type: 'video/raw',
            frame_width: 1920,
            frame_height: 1080,
            components: [],
            source_id: 'source-a',
            device_id: 'device-a',
            parents: [],
        },
        text: '1920',
        rawURL: 'http://localhost/x-nmos/query/v1.3/flows/flow-a',
    },
    {
        name: 'subscriptions',
        show: SubscriptionsShow,
        record: {
            id: 'subscription-a',
            resource_path: '/senders',
            ws_href: 'ws://registry.local/x-nmos/query/v1.3/ws',
            max_update_rate_ms: 100,
            params: {},
            persist: true,
            secure: false,
        },
        text: '/senders',
        rawURL: 'http://localhost/x-nmos/query/v1.3/subscriptions/subscription-a',
    },
    {
        name: 'logs',
        show: LogsShow,
        record: {
            id: 'log-a',
            timestamp: '2026-12-02T11:00:00Z',
            level: 0,
            level_name: 'info',
            message: 'Registered',
            tags: {},
        },
        text: 'Registered',
        rawURL: 'http://localhost/log/v1.0/events/log-a',
    },
    {
        name: 'queryapis',
        show: QueryAPIsShow,
        record: {
            id: 'registry@example.',
            name: 'registry',
            host_target: 'registry.example.',
            addresses: ['192.0.2.1'],
            port: 80,
            txt: { api_proto: 'http', api_ver: 'v1.3', pri: '100' },
        },
        text: 'registry.example.',
        rawURL: 'http://localhost/x-dns-sd/v1.1/_nmos-query._tcp/registry?query.domain=example.',
    },
];

const renderShowPage = ({ name, show, record }, extraResources = []) => {
    const dataProvider = recordsDataProvider({
        [name]: { [record.id]: record },
    });
    const rendered = renderWithAdmin(null, {
        dataProvider,
        initialPath: `/${name}/${encodeURIComponent(record.id)}/show`,
        resources: [
            { name, list: () => null, show },
            ...['nodes', 'devices', 'sources', 'flows', 'senders', 'receivers']
                .filter(resource => resource !== name)
                .map(resource => ({ name: resource })),
            ...extraResources,
        ],
    });
    return { ...rendered, dataProvider };
};

beforeEach(() => {
    window.localStorage.clear();
    global.fetch = jest.fn().mockRejectedValue(new TypeError('offline'));
});

afterEach(() => {
    delete global.fetch;
});

describe.each(showPages)('$name show', page => {
    it('shows the record and offers its raw data', async () => {
        renderShowPage(page);

        expect(await screen.findByText(page.text)).toBeInTheDocument();
        expect(
            screen.getByTitle(`View raw ${page.rawURL}`)
        ).toBeInTheDocument();
    });

    it('links to the list', async () => {
        const { getLocation } = renderShowPage(page);
        await screen.findByText(page.text);

        fireEvent.click(screen.getByRole('button', { name: 'List' }));
        expect(getLocation().pathname).toBe(`/${page.name}`);
    });
});

describe('deleting a subscription', () => {
    const subscriptions = showPages.find(page => page.name === 'subscriptions');

    it('returns from the show page to the list', async () => {
        const { dataProvider, getLocation } = renderShowPage(subscriptions);
        await screen.findByText(subscriptions.text);

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

        await waitFor(() =>
            expect(dataProvider.delete).toHaveBeenCalledWith(
                'subscriptions',
                expect.objectContaining({ id: 'subscription-a' })
            )
        );
        expect(await screen.findByText('Element deleted')).toBeInTheDocument();
        expect(getLocation().pathname).toBe('/subscriptions');
    });

    it('stays on the list and refreshes it', async () => {
        const dataProvider = recordsDataProvider({
            subscriptions: { [subscriptions.record.id]: subscriptions.record },
        });
        const { getLocation } = renderWithAdmin(null, {
            dataProvider,
            initialPath: '/subscriptions',
            resources: [{ name: 'subscriptions', list: SubscriptionsList }],
        });
        await screen.findByText(subscriptions.text);
        const listRequests = dataProvider.getList.mock.calls.length;

        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

        expect(await screen.findByText('Element deleted')).toBeInTheDocument();
        expect(getLocation().pathname).toBe('/subscriptions');
        await waitFor(() =>
            expect(dataProvider.getList.mock.calls.length).toBeGreaterThan(
                listRequests
            )
        );
    });
});
