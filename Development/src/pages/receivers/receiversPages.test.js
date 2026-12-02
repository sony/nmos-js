import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { recordsDataProvider, renderWithAdmin } from '../../testUtils';
import nmosDataProvider from '../../dataProvider';
import { ReceiversEdit, ReceiversShow } from '.';

jest.mock('../../dataProvider', () => ({
    __esModule: true,
    ...jest.requireActual('../../dataProvider'),
    default: jest.fn(),
}));

const connectionAPI =
    'http://node.local/x-nmos/connection/v1.1/single/receivers/receiver-a';

const activation = {
    mode: null,
    requested_time: null,
    activation_time: null,
};

const staged = {
    master_enable: true,
    sender_id: null,
    activation,
    transport_params: [{ interface_ip: '192.0.2.2', multicast_ip: null }],
    transport_file: { data: null, type: null },
};

const receiver = {
    id: 'receiver-a',
    version: '1700000000:0',
    label: 'Receiver A',
    description: '',
    tags: {},
    format: 'urn:x-nmos:format:video',
    transport: 'urn:x-nmos:transport:rtp.mcast',
    device_id: 'device-a',
    interface_bindings: ['eth0'],
    caps: { media_types: ['video/raw'] },
    subscription: { active: true, sender_id: 'sender-a' },
    $connectionAPI: connectionAPI,
    $transporttype: 'urn:x-nmos:transport:rtp',
    $active: {
        ...staged,
        sender_id: 'sender-a',
        transport_params: [
            { interface_ip: '192.0.2.1', multicast_ip: '239.0.0.1' },
        ],
    },
    $staged: staged,
};

const sender = {
    id: 'sender-a',
    label: 'Sender A',
    transport: 'urn:x-nmos:transport:rtp.mcast',
    flow_id: 'flow-a',
    device_id: 'device-b',
    subscription: { active: true, receiver_id: null },
    $connectionAPI:
        'http://node.local/x-nmos/connection/v1.1/single/senders/sender-a',
    $transporttype: 'urn:x-nmos:transport:rtp',
    $active: {
        master_enable: true,
        transport_params: [{ destination_ip: '239.0.0.3' }],
    },
    $staged: {
        master_enable: true,
        transport_params: [{ destination_ip: '239.0.0.3' }],
    },
};

const renderReceivers = (initialPath, receiverRecord = receiver) => {
    const dataProvider = recordsDataProvider({
        receivers: { [receiverRecord.id]: receiverRecord },
        senders: { [sender.id]: sender },
        flows: {
            'flow-a': {
                id: 'flow-a',
                label: 'Flow A',
                format: 'urn:x-nmos:format:video',
                media_type: 'video/raw',
            },
        },
        devices: { 'device-a': { id: 'device-a', label: 'Device A' } },
    });
    const rendered = renderWithAdmin(null, {
        dataProvider,
        initialPath,
        resources: [
            {
                name: 'receivers',
                list: () => null,
                show: ReceiversShow,
                edit: ReceiversEdit,
            },
            { name: 'senders', show: () => null },
            { name: 'flows' },
            { name: 'devices' },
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

describe('ReceiversShow', () => {
    it('shows the summary at the show path', async () => {
        renderReceivers('/receivers/receiver-a/show');

        expect(await screen.findByText('Receiver A')).toBeInTheDocument();
        expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByText('Sender A')).toBeInTheDocument();
        expect(screen.getByText('Device A')).toBeInTheDocument();
    });

    it.each([
        ['Active', 'active', '239.0.0.1'],
        ['Staged', 'staged', '192.0.2.2'],
    ])('opens the %s tab', async (label, key, parameter) => {
        const { getLocation } = renderReceivers('/receivers/receiver-a/show');
        await screen.findByText('Receiver A');

        fireEvent.click(tab(label));

        expect(getLocation().pathname).toBe(
            `/receivers/receiver-a/show/${key}`
        );
        expect(tab(label)).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByText(parameter)).toBeInTheDocument();
        expect(
            screen.getByTitle(`View raw ${connectionAPI}/${key}`)
        ).toBeInTheDocument();
    });

    it('disables the Connection API tabs when there is no Connection API', async () => {
        const { $active, $staged, ...isOnly } = receiver;
        renderReceivers('/receivers/receiver-a/show', {
            ...isOnly,
            $connectionAPI: null,
        });
        await screen.findByText('Receiver A');

        for (const label of ['Active', 'Staged', 'Connect']) {
            expect(tab(label)).toHaveAttribute('aria-disabled', 'true');
        }
        expect(
            screen.queryByRole('button', { name: 'Edit' })
        ).not.toBeInTheDocument();
    });

    it.each([
        ['Edit', '/receivers/receiver-a'],
        ['List', '/receivers'],
    ])('links to the %s page', async (label, path) => {
        const { getLocation } = renderReceivers('/receivers/receiver-a/show');
        await screen.findByText('Receiver A');

        fireEvent.click(screen.getByRole('button', { name: label }));
        expect(getLocation().pathname).toBe(path);
    });
});

describe('ReceiversShow Connect tab', () => {
    const renderConnectTab = async () => {
        const rendered = renderReceivers('/receivers/receiver-a/show/connect');
        await waitFor(() =>
            expect(rendered.dataProvider.getList).toHaveBeenCalled()
        );
        return rendered;
    };

    it('lists the senders that match the receiver', async () => {
        const { dataProvider } = await renderConnectTab();

        expect(tab('Connect')).toHaveAttribute('aria-selected', 'true');
        const [resource, params] = dataProvider.getList.mock.calls[0];
        expect(resource).toBe('senders');
        expect(params.filter).toEqual(
            expect.objectContaining({
                transport:
                    'urn:x-nmos:transport:rtp.mcast|urn:x-nmos:transport:rtp$',
                '$flow.format': 'urn:x-nmos:format:video',
                '$flow.media_type': ['video/raw'],
            })
        );
        expect(await screen.findByText('Sender A')).toBeInTheDocument();
    });

    it('links a listed sender to its show page', async () => {
        const { getLocation } = await renderConnectTab();

        fireEvent.click(await screen.findByText('Sender A'));
        expect(getLocation().pathname).toBe('/senders/sender-a/show');
    });

    it('activates a sender and shows the active tab', async () => {
        nmosDataProvider.mockImplementation((type, resource) =>
            Promise.resolve(
                type === 'GET_ONE' ? { data: sender } : { data: {} }
            )
        );
        const { getLocation } = await renderConnectTab();

        fireEvent.click(
            await screen.findByRole('button', { name: 'Activate' })
        );

        await waitFor(() =>
            expect(getLocation().pathname).toBe(
                '/receivers/receiver-a/show/active'
            )
        );
        const [type, resource, params] = nmosDataProvider.mock.calls.find(
            ([type]) => type === 'UPDATE'
        );
        expect(type).toBe('UPDATE');
        expect(resource).toBe('receivers');
        expect(params.data.$staged).toEqual(
            expect.objectContaining({
                sender_id: 'sender-a',
                master_enable: true,
                activation: expect.objectContaining({
                    mode: 'activate_immediate',
                }),
            })
        );
    });
});

describe('ReceiversEdit', () => {
    const renderEdit = async () => {
        const rendered = renderReceivers('/receivers/receiver-a');
        await screen.findByDisplayValue('192.0.2.2');
        return rendered;
    };

    it('edits the staged parameters', async () => {
        await renderEdit();

        expect(tab('Staged')).toHaveAttribute('aria-selected', 'true');
    });

    it('links back to the show tabs', async () => {
        const { getLocation } = await renderEdit();

        fireEvent.click(screen.getByRole('button', { name: 'Show' }));
        expect(getLocation().pathname).toBe(
            '/receivers/receiver-a/show/staged'
        );
    });

    it.each([
        ['Summary', '/receivers/receiver-a/show/'],
        ['Active', '/receivers/receiver-a/show/active'],
        ['Connect', '/receivers/receiver-a/show/connect'],
    ])('links the %s tab to the show page', async (label, path) => {
        const { getLocation } = await renderEdit();

        fireEvent.click(tab(label));
        expect(getLocation().pathname).toBe(path);
    });

    it('defaults the transport file type when transport file data is entered', async () => {
        await renderEdit();
        const fileData = screen.getByLabelText('Transport File Data');
        const fileType = screen.getByLabelText('Transport File Type');

        fireEvent.change(fileData, { target: { value: 'v=0' } });
        expect(fileType).toHaveValue('application/sdp');

        fireEvent.change(fileData, { target: { value: '' } });
        expect(fileType).toHaveValue('');
    });

    it('stages a change and returns to the staged tab', async () => {
        const { dataProvider, getLocation } = await renderEdit();

        fireEvent.click(
            screen.getByRole('checkbox', { name: 'Master Enable' })
        );
        const toolbar = screen.getByRole('toolbar');
        fireEvent.click(within(toolbar).getByRole('button', { name: 'Stage' }));

        await waitFor(() => expect(dataProvider.update).toHaveBeenCalled());
        const [resource, params] = dataProvider.update.mock.calls[0];
        expect(resource).toBe('receivers');
        expect(params.data.$staged.master_enable).toBe(false);
        await waitFor(() =>
            expect(getLocation().pathname).toBe(
                '/receivers/receiver-a/show/staged'
            )
        );
    });
});
