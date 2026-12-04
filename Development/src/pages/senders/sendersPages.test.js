import { TextEncoder } from 'util';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { recordsDataProvider, renderWithAdmin } from '../../testUtils';
import { SendersEdit, SendersShow } from '.';

// The jsdom test environment has no TextEncoder, which browsers have
global.TextEncoder = TextEncoder;

const connectionAPI =
    'http://node.local/x-nmos/connection/v1.1/single/senders/sender-a';

const activation = {
    mode: null,
    requested_time: null,
    activation_time: null,
};

const sender = {
    id: 'sender-a',
    version: '1700000000:0',
    label: 'Sender A',
    description: '',
    tags: {},
    transport: 'urn:x-nmos:transport:rtp.mcast',
    flow_id: 'flow-a',
    device_id: 'device-a',
    manifest_href: 'http://node.local/sdp/sender-a',
    interface_bindings: ['eth0'],
    subscription: { active: true, receiver_id: null },
    $connectionAPI: connectionAPI,
    $transporttype: 'urn:x-nmos:transport:rtp',
    $active: {
        master_enable: true,
        receiver_id: null,
        activation,
        transport_params: [{ destination_ip: '239.0.0.1' }],
    },
    $staged: {
        master_enable: true,
        receiver_id: null,
        activation,
        transport_params: [{ destination_ip: '239.0.0.2' }],
    },
    $transportfile: 'v=0\r\no=- 1 1 IN IP4 192.0.2.1\r\n',
    $transportfiletype: 'application/sdp',
};

const records = {
    senders: { [sender.id]: sender },
    flows: { 'flow-a': { id: 'flow-a', label: 'Flow A' } },
    devices: { 'device-a': { id: 'device-a', label: 'Device A' } },
};

const renderSenders = (initialPath, senderRecord = sender) => {
    const dataProvider = recordsDataProvider({
        ...records,
        senders: { [senderRecord.id]: senderRecord },
    });
    const rendered = renderWithAdmin(null, {
        dataProvider,
        initialPath,
        resources: [
            {
                name: 'senders',
                list: () => null,
                show: SendersShow,
                edit: SendersEdit,
            },
            { name: 'flows' },
            { name: 'devices' },
            { name: 'receivers' },
        ],
    });
    return { ...rendered, dataProvider };
};

const tab = name => screen.getByRole('tab', { name });

beforeEach(() => {
    window.localStorage.clear();
    global.fetch = jest.fn().mockRejectedValue(new TypeError('offline'));
});

afterEach(() => {
    delete global.fetch;
});

describe('SendersShow', () => {
    it('shows the summary at the show path', async () => {
        renderSenders('/senders/sender-a/show');

        expect(await screen.findByText('Sender A')).toBeInTheDocument();
        expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByText('Flow A')).toBeInTheDocument();
        expect(screen.getByText('Device A')).toBeInTheDocument();
        expect(
            screen.getByTitle(
                'View raw http://localhost/x-nmos/query/v1.3/senders/sender-a'
            )
        ).toBeInTheDocument();
    });

    it.each([
        ['Active', 'active', '239.0.0.1'],
        ['Staged', 'staged', '239.0.0.2'],
    ])('opens the %s tab', async (label, key, destination) => {
        const { getLocation } = renderSenders('/senders/sender-a/show');
        await screen.findByText('Sender A');

        fireEvent.click(tab(label));

        expect(getLocation().pathname).toBe(`/senders/sender-a/show/${key}`);
        expect(tab(label)).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByText(destination)).toBeInTheDocument();
        expect(
            screen.getByTitle(`View raw ${connectionAPI}/${key}`)
        ).toBeInTheDocument();
    });

    it('shows the transport file and offers to validate it', async () => {
        renderSenders('/senders/sender-a/show/transportfile');

        expect(
            await screen.findByText(/o=- 1 1 IN IP4 192\.0\.2\.1/)
        ).toBeInTheDocument();
        expect(tab('Transportfile')).toHaveAttribute('aria-selected', 'true');
        expect(
            screen
                .getByTitle(new RegExp('^Validate with SDPoker'))
                .getAttribute('href')
        ).toMatch(/^https:\/\/amwa-tv\.github\.io\/sdpoker\/#sdp=/);
    });

    it('disables the Connection API tabs when there is no Connection API', async () => {
        const { $active, $staged, $transportfile, ...isOnly } = sender;
        renderSenders('/senders/sender-a/show', {
            ...isOnly,
            $connectionAPI: null,
        });
        await screen.findByText('Sender A');

        for (const label of ['Active', 'Staged', 'Transportfile']) {
            expect(tab(label)).toHaveAttribute('aria-disabled', 'true');
        }
        expect(
            screen.queryByRole('link', { name: 'Edit' })
        ).not.toBeInTheDocument();
    });

    it.each([
        ['Edit', '/senders/sender-a'],
        ['List', '/senders'],
    ])('links to the %s page', async (label, path) => {
        const { getLocation } = renderSenders('/senders/sender-a/show');
        await screen.findByText('Sender A');

        fireEvent.click(screen.getByRole('link', { name: label }));
        expect(getLocation().pathname).toBe(path);
    });
});

describe('SendersEdit', () => {
    it('edits the staged parameters', async () => {
        renderSenders('/senders/sender-a');

        expect(
            await screen.findByDisplayValue('239.0.0.2')
        ).toBeInTheDocument();
        expect(tab('Staged')).toHaveAttribute('aria-selected', 'true');
    });

    it('links back to the show tabs', async () => {
        const { getLocation } = renderSenders('/senders/sender-a');
        await screen.findByDisplayValue('239.0.0.2');

        fireEvent.click(screen.getByRole('link', { name: 'Show' }));
        expect(getLocation().pathname).toBe('/senders/sender-a/show/staged');
    });

    it.each([
        ['Summary', '/senders/sender-a/show/'],
        ['Active', '/senders/sender-a/show/active'],
        ['Transportfile', '/senders/sender-a/show/transportfile'],
    ])('links the %s tab to the show page', async (label, path) => {
        const { getLocation } = renderSenders('/senders/sender-a');
        await screen.findByDisplayValue('239.0.0.2');

        fireEvent.click(tab(label));
        expect(getLocation().pathname).toBe(path);
    });

    it('stages a change and returns to the staged tab', async () => {
        const { dataProvider, getLocation } =
            renderSenders('/senders/sender-a');
        const masterEnable = await screen.findByRole('checkbox', {
            name: 'Master Enable',
        });

        fireEvent.click(masterEnable);
        const toolbar = screen.getByRole('toolbar');
        fireEvent.click(within(toolbar).getByRole('button', { name: 'Stage' }));

        await waitFor(() => expect(dataProvider.update).toHaveBeenCalled());
        const [resource, params] = dataProvider.update.mock.calls[0];
        expect(resource).toBe('senders');
        expect(params.id).toBe('sender-a');
        expect(params.data.$staged.master_enable).toBe(false);
        expect(params.previousData.$staged.master_enable).toBe(true);
        await waitFor(() =>
            expect(getLocation().pathname).toBe('/senders/sender-a/show/staged')
        );
    });

    it('stages a change to one leg of a redundant sender', async () => {
        const redundantSender = {
            ...sender,
            $staged: {
                ...sender.$staged,
                transport_params: [
                    { destination_ip: '239.0.0.2' },
                    { destination_ip: '239.0.1.2' },
                ],
            },
        };
        const { dataProvider } = renderSenders(
            '/senders/sender-a',
            redundantSender
        );
        const secondLeg = await screen.findByDisplayValue('239.0.1.2');
        expect(screen.getByDisplayValue('239.0.0.2')).toBeInTheDocument();

        fireEvent.focus(secondLeg);
        fireEvent.change(secondLeg, { target: { value: '239.0.1.3' } });
        fireEvent.blur(secondLeg);
        const toolbar = screen.getByRole('toolbar');
        fireEvent.click(within(toolbar).getByRole('button', { name: 'Stage' }));

        await waitFor(() => expect(dataProvider.update).toHaveBeenCalled());
        const [, params] = dataProvider.update.mock.calls[0];
        expect(
            params.data.$staged.transport_params.map(leg => leg.destination_ip)
        ).toEqual(['239.0.0.2', '239.0.1.3']);
    });
});
