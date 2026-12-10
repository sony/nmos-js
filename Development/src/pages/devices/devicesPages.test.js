import { fireEvent, screen, waitFor } from '@testing-library/react';
import { recordsDataProvider, renderWithAdmin } from '../../testUtils';
import nmosDataProvider from '../../dataProvider';
import { DevicesEdit, DevicesShow } from '.';

jest.mock('../../dataProvider', () => ({
    __esModule: true,
    ...jest.requireActual('../../dataProvider'),
    default: jest.fn(),
}));

const channelMappingAPI = 'http://node.local/x-nmos/channelmapping/v1.0';

const channels = [{ label: 'L' }, { label: 'R' }];

const device = {
    id: 'device-a',
    version: '1700000000:0',
    label: 'Device A',
    description: '',
    tags: {},
    type: 'urn:x-nmos:device:generic',
    node_id: 'node-a',
    senders: [],
    receivers: [],
    controls: [
        { type: 'urn:x-nmos:control:cm-ctrl/v1.0', href: channelMappingAPI },
    ],
    $channelmappingAPI: channelMappingAPI,
    $io: {
        inputs: {
            input0: {
                properties: { name: 'Input 0', description: '' },
                parent: { id: null, type: null },
                channels,
                caps: { reordering: true, block_size: 1 },
            },
        },
        outputs: {
            output0: {
                properties: { name: 'Output 0', description: '' },
                source_id: null,
                channels,
                caps: { routable_inputs: null },
            },
        },
    },
    $active: {
        map: {
            output0: {
                0: { input: 'input0', channel_index: 0 },
                1: { input: 'input0', channel_index: 1 },
            },
        },
    },
    $activations: {
        activation0: {
            activation: {
                mode: 'activate_scheduled_absolute',
                requested_time: '1800000000:0',
                activation_time: '1800000000:0',
            },
            action: { output0: { 0: { input: 'input0', channel_index: 1 } } },
        },
    },
};

const renderDevices = (initialPath, deviceRecord = device) => {
    const dataProvider = recordsDataProvider({
        devices: { [deviceRecord.id]: deviceRecord },
        nodes: { 'node-a': { id: 'node-a', label: 'Node A' } },
        senders: {
            'sender-a': {
                id: 'sender-a',
                label: 'Sender A',
                device_id: 'device-a',
            },
        },
    });
    const rendered = renderWithAdmin(null, {
        dataProvider,
        initialPath,
        resources: [
            {
                name: 'devices',
                list: () => null,
                show: DevicesShow,
                edit: DevicesEdit,
            },
            { name: 'nodes' },
            { name: 'receivers' },
            { name: 'senders', show: () => null },
            { name: 'sources' },
            { name: 'flows' },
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

describe('DevicesShow', () => {
    it('shows the summary and related resources at the show path', async () => {
        const { getLocation } = renderDevices('/devices/device-a/show');

        expect(await screen.findByText('Device A')).toBeInTheDocument();
        expect(tab('Summary')).toHaveAttribute('aria-selected', 'true');
        expect(await screen.findByText('Node A')).toBeInTheDocument();
        expect(
            screen.getByTitle(
                'View raw http://localhost/x-nmos/query/v1.3/devices/device-a'
            )
        ).toBeInTheDocument();

        fireEvent.click(await screen.findByText('Sender A'));
        expect(getLocation().pathname).toBe('/senders/sender-a/show');
    });

    it('opens the Active Map tab and offers to edit the map', async () => {
        const { getLocation } = renderDevices('/devices/device-a/show');
        await screen.findByText('Device A');

        fireEvent.click(tab('Active Map'));

        expect(getLocation().pathname).toBe(
            '/devices/device-a/show/active_map'
        );
        expect(tab('Active Map')).toHaveAttribute('aria-selected', 'true');
        expect(
            await screen.findByTitle(`View raw ${channelMappingAPI}/map/active`)
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('link', { name: 'Edit' }));
        expect(getLocation().pathname).toBe('/devices/device-a');
    });

    it('opens the Activations tab and cancels a pending activation', async () => {
        nmosDataProvider.mockResolvedValue({ data: {} });
        const { getLocation } = renderDevices('/devices/device-a/show');
        await screen.findByText('Device A');

        fireEvent.click(tab('Activations'));

        expect(getLocation().pathname).toBe(
            '/devices/device-a/show/activations'
        );
        expect(await screen.findByText('activation0')).toBeInTheDocument();
        expect(screen.getByText('output0 (0)')).toBeInTheDocument();
        expect(
            screen.getByTitle(`View raw ${channelMappingAPI}/map/activations`)
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await waitFor(() =>
            expect(nmosDataProvider).toHaveBeenCalledWith(
                'DELETE',
                'devices',
                expect.objectContaining({
                    id: 'device-a',
                    activationId: 'activation0',
                })
            )
        );
        expect(
            await screen.findByText('Channel Mapping activation cancelled')
        ).toBeInTheDocument();
    });

    it('disables the Channel Mapping tabs when there is no Channel Mapping API', async () => {
        const { $io, $active, $activations, ...isOnly } = device;
        renderDevices('/devices/device-a/show', {
            ...isOnly,
            $channelmappingAPI: null,
        });
        await screen.findByText('Device A');

        for (const label of ['Active Map', 'Activations']) {
            expect(tab(label)).toHaveAttribute('aria-disabled', 'true');
        }
    });

    it('links to the list', async () => {
        const { getLocation } = renderDevices('/devices/device-a/show');
        await screen.findByText('Device A');

        fireEvent.click(screen.getByRole('link', { name: 'List' }));
        expect(getLocation().pathname).toBe('/devices');
    });
});

describe('DevicesEdit', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    const renderEdit = async () => {
        const rendered = renderDevices('/devices/device-a');
        await screen.findByRole('button', { name: 'Activate' });
        return rendered;
    };

    it('edits the active map', async () => {
        await renderEdit();

        expect(tab('Active Map')).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('button', { name: 'Activate' })).toBeDisabled();
    });

    it('links back to the show tabs', async () => {
        const { getLocation } = await renderEdit();

        fireEvent.click(screen.getByRole('link', { name: 'Show' }));
        expect(getLocation().pathname).toBe(
            '/devices/device-a/show/active_map'
        );
    });

    it.each([
        ['Summary', '/devices/device-a/show/'],
        ['Activations', '/devices/device-a/show/activations'],
    ])('links the %s tab to the show page', async (label, path) => {
        const { getLocation } = await renderEdit();

        fireEvent.click(tab(label));
        expect(getLocation().pathname).toBe(path);
    });

    it('activates a changed map and returns to the active map', async () => {
        // the matrix only renders the cells inside its measured viewport
        jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
            1000
        );
        jest.spyOn(
            HTMLElement.prototype,
            'clientHeight',
            'get'
        ).mockReturnValue(700);
        nmosDataProvider.mockResolvedValue({ data: device });
        const { getLocation } = await renderEdit();
        for (const expand of screen.getAllByRole('button', {
            name: 'View channels',
        })) {
            fireEvent.click(expand);
        }
        const mappedCell = screen.getByRole('button', {
            name: 'Input 0 - R to Output 0 - R',
        });
        const unmappedCell = screen.getByRole('button', {
            name: 'Input 0 - L to Output 0 - R',
        });
        expect(mappedCell).toHaveAttribute('aria-pressed', 'true');
        expect(unmappedCell).toHaveAttribute('aria-pressed', 'false');

        fireEvent.click(unmappedCell);
        expect(unmappedCell).toHaveAttribute('aria-pressed', 'true');
        expect(mappedCell).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(screen.getByRole('button', { name: 'Activate' }));

        await waitFor(() =>
            expect(nmosDataProvider).toHaveBeenCalledWith(
                'UPDATE',
                'devices',
                expect.objectContaining({ id: 'device-a' })
            )
        );
        const [, , params] = nmosDataProvider.mock.calls.find(
            ([type]) => type === 'UPDATE'
        );
        expect(params.data.$active.map.output0).toEqual({
            0: { input: 'input0', channel_index: 0 },
            1: { input: 'input0', channel_index: 0 },
        });
        expect(params.data.$activation).toEqual({
            mode: 'activate_immediate',
            requested_time: null,
        });
        expect(
            await screen.findByText('Channel Mapping activated')
        ).toBeInTheDocument();
        expect(getLocation().pathname).toBe(
            '/devices/device-a/show/active_map'
        );
    }, 20000);
});
