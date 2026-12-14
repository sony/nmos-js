import { fetchUtils } from 'react-admin';
import dataProvider, {
    channelMappingAction,
    findApiAddress,
    getConnectionResource,
    transportFileMediaType,
} from './dataProvider';

describe('Device control addresses', () => {
    const controls = (type, path) => [
        { type, href: `http://unresolvable.local${path}` },
        { type, href: `http://192.0.2.1${path}` },
    ];
    const fetchFromAddress = responses => url =>
        url.startsWith('http://unresolvable.local')
            ? Promise.reject(new TypeError('Failed to fetch'))
            : Promise.resolve({
                  ok: true,
                  url,
                  headers: new Headers(),
                  json: async () => responses[url],
                  text: async () => JSON.stringify(responses[url]),
              });

    beforeEach(() => {
        window.localStorage.clear();
    });

    afterEach(() => {
        delete global.fetch;
        vi.restoreAllMocks();
    });

    it('uses whichever Connection API address answers', async () => {
        const api = 'http://192.0.2.1/x-nmos/connection/v1.1';
        const single = `${api}/single/senders/sender0`;
        global.fetch = vi.fn(
            fetchFromAddress({
                [single]: ['active/'],
                [`${single}/active/`]: { master_enable: true },
            })
        );

        const data = await getConnectionResource(
            { id: 'sender0' },
            'senders',
            {
                id: 'device-connection',
                controls: controls(
                    'urn:x-nmos:control:sr-ctrl/v1.1',
                    '/x-nmos/connection/v1.1'
                ),
            },
            ['active/']
        );

        expect(data.$connectionAPI).toBe(single);
        expect(data.$active).toEqual({ master_enable: true });
    });

    it('uses whichever Channel Mapping API address answers', async () => {
        const api = 'http://192.0.2.1/x-nmos/channelmapping/v1.0';
        vi.spyOn(fetchUtils, 'fetchJson').mockResolvedValue({
            headers: new Headers(),
            json: {
                id: 'device-channelmapping',
                controls: controls(
                    'urn:x-nmos:control:cm-ctrl/v1.0',
                    '/x-nmos/channelmapping/v1.0'
                ),
            },
        });
        global.fetch = vi.fn(
            fetchFromAddress({
                [`${api}/io`]: { inputs: {}, outputs: {} },
            })
        );

        const { data } = await dataProvider('GET_ONE', 'devices', {
            id: 'device-channelmapping',
        });

        expect(data.$channelmappingAPI).toBe(api);
        expect(data.$io).toEqual({ inputs: {}, outputs: {} });
    });
});

describe('findApiAddress', () => {
    const typePrefix = 'urn:x-nmos:control:sr-ctrl/';
    const find = (key, endpoints) =>
        findApiAddress({
            endpoints,
            typePrefix,
            bridgeUrl: version => `http://bridge/${version}`,
            path: '/single/senders/',
            key,
        });
    const fetchedUrls = () => global.fetch.mock.calls.map(([url]) => url);
    // answers OK for the listed addresses only
    const answering =
        (...addresses) =>
        url =>
            addresses.some(address => url.startsWith(address))
                ? Promise.resolve({ ok: true })
                : Promise.resolve({ ok: false, status: 404 });

    beforeEach(() => {
        window.localStorage.clear();
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
    });

    it('falls back to an older version when no newer address answers', async () => {
        global.fetch.mockImplementation(answering('http://b'));

        const found = await find('older', [
            { type: `${typePrefix}v1.1`, href: 'http://a' },
            { type: `${typePrefix}v1.0`, href: 'http://b' },
        ]);

        expect(found.address).toBe('http://b');
        expect(fetchedUrls()).toEqual([
            'http://a/single/senders/',
            'http://b/single/senders/',
        ]);
    });

    it('ignores a different major version', async () => {
        global.fetch.mockImplementation(answering('http://a', 'http://b'));

        const found = await find('major', [
            { type: `${typePrefix}v2.0`, href: 'http://a' },
            { type: `${typePrefix}v1.0`, href: 'http://b' },
        ]);

        expect(found.address).toBe('http://b');
        expect(fetchedUrls()).toEqual(['http://b/single/senders/']);
    });

    it('orders minor versions numerically', async () => {
        global.fetch.mockImplementation(answering('http://a', 'http://b'));

        const found = await find('numeric', [
            { type: `${typePrefix}v1.9`, href: 'http://a' },
            { type: `${typePrefix}v1.10`, href: 'http://b' },
        ]);

        expect(found.address).toBe('http://b');
        expect(fetchedUrls()).toEqual(['http://b/single/senders/']);
    });

    it('waits for an address that answers successfully', async () => {
        global.fetch.mockImplementation(answering('http://b'));

        const found = await find('success', [
            { type: `${typePrefix}v1.1`, href: 'http://a' },
            { type: `${typePrefix}v1.1`, href: 'http://b' },
        ]);

        expect(found.address).toBe('http://b');
    });

    it('resolves to undefined when no address answers', async () => {
        global.fetch.mockImplementation(answering());

        await expect(
            find('none', [{ type: `${typePrefix}v1.1`, href: 'http://a' }])
        ).resolves.toBeUndefined();
    });

    it('tries the address that answered last time on its own first', async () => {
        const endpoints = [
            { type: `${typePrefix}v1.1`, href: 'http://a' },
            { type: `${typePrefix}v1.1`, href: 'http://b' },
        ];
        global.fetch.mockImplementation(answering('http://b'));
        await find('remembered', endpoints);
        global.fetch.mockClear();

        const found = await find('remembered', endpoints);

        expect(found.address).toBe('http://b');
        expect(fetchedUrls()).toEqual(['http://b/single/senders/']);
    });
});

describe('channelMappingAction', () => {
    const activeMap = {
        output0: {
            0: { input: null, channel_index: null },
            1: { input: 'input0', channel_index: 1 },
        },
    };

    it('omits unchanged output channels', () => {
        expect(channelMappingAction(activeMap, activeMap)).toEqual({});
    });

    it('includes all changed output channels', () => {
        const requestedMap = {
            output0: {
                0: { input: 'input0', channel_index: 0 },
                1: { input: null, channel_index: null },
            },
            outputB: {
                0: { input: 'inputX', channel_index: 0 },
            },
        };

        expect(channelMappingAction(activeMap, requestedMap)).toEqual({
            output0: {
                0: { input: 'input0', channel_index: 0 },
                1: { input: null, channel_index: null },
            },
            outputB: {
                0: { input: 'inputX', channel_index: 0 },
            },
        });
    });

    it('uses null fields for an unrouted channel', () => {
        const requestedMap = {
            output0: {
                0: { input: null, channel_index: null },
                1: { input: null, channel_index: null },
            },
        };

        expect(channelMappingAction(activeMap, requestedMap)).toEqual({
            output0: {
                1: { input: null, channel_index: null },
            },
        });
    });

    it('compares with the map from the most recent activation', () => {
        const activatedMap = {
            output0: {
                0: { input: 'input0', channel_index: 0 },
                1: { input: 'input0', channel_index: 1 },
            },
        };
        const requestedMap = {
            output0: {
                0: { input: 'input0', channel_index: 0 },
                1: { input: null, channel_index: null },
            },
        };

        expect(channelMappingAction(activatedMap, requestedMap)).toEqual({
            output0: {
                1: { input: null, channel_index: null },
            },
        });
    });

    it('does not create an array for numeric channel indices', () => {
        const action = channelMappingAction(
            {},
            { outputX: { 0: { input: 'inputA', channel_index: 0 } } }
        );

        expect(Array.isArray(action.outputX)).toBe(false);
    });
});

describe('UPDATE devices', () => {
    const record = {
        id: '11111111-1111-4111-8111-111111111111',
        $channelmappingAPI: 'http://node/x-nmos/channelmapping/v1.0',
        $active: {
            map: {
                output0: {
                    0: { input: null, channel_index: null },
                },
            },
        },
    };

    it('posts an immediate activation of the changed channels', async () => {
        const fetchJson = vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json: { activation0: {} } });

        const requestedMap = {
            output0: {
                0: { input: 'input0', channel_index: 0 },
            },
        };

        await dataProvider('UPDATE', 'devices', {
            id: record.id,
            data: { ...record, $active: { map: requestedMap } },
            previousData: record,
        });

        expect(fetchJson).toHaveBeenCalledWith(
            'http://node/x-nmos/channelmapping/v1.0/map/activations/',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    activation: { mode: 'activate_immediate' },
                    action: requestedMap,
                }),
            })
        );
    });

    it('posts a scheduled activation with requested_time', async () => {
        const fetchJson = vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json: { activation0: {} } });

        const requestedMap = {
            output0: {
                0: { input: 'input0', channel_index: 0 },
            },
        };

        await dataProvider('UPDATE', 'devices', {
            id: record.id,
            data: {
                ...record,
                $active: { map: requestedMap },
                $activation: {
                    mode: 'activate_scheduled_relative',
                    requested_time: '0:1000000000',
                },
            },
            previousData: record,
        });

        expect(fetchJson).toHaveBeenCalledWith(
            'http://node/x-nmos/channelmapping/v1.0/map/activations/',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    activation: {
                        mode: 'activate_scheduled_relative',
                        requested_time: '0:1000000000',
                    },
                    action: requestedMap,
                }),
            })
        );
    });
});

describe('DELETE devices', () => {
    const record = {
        id: '11111111-1111-4111-8111-111111111111',
        $channelmappingAPI: 'http://node/x-nmos/channelmapping/v1.0',
    };

    it('deletes the pending activation, not the Device', async () => {
        const fetchJson = vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json: {} });

        await dataProvider('DELETE', 'devices', {
            id: record.id,
            activationId: 'activation0',
            previousData: record,
        });

        expect(fetchJson).toHaveBeenCalledWith(
            'http://node/x-nmos/channelmapping/v1.0/map/activations/activation0',
            expect.objectContaining({
                method: 'DELETE',
            })
        );
    });
});

describe('UPDATE receivers', () => {
    const record = {
        id: '22222222-2222-4222-8222-222222222222',
        $connectionAPI:
            'http://node/x-nmos/connection/v1.2/single/receivers/22222222-2222-4222-8222-222222222222',
    };

    const patchBody = async (previous, next, params) => {
        const staged = value => ({
            master_enable: true,
            transport_params: [{ channel_name: value }],
        });
        const fetchJson = vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json: { id: record.id } });
        await dataProvider('UPDATE', 'receivers', {
            id: record.id,
            previousData: { ...record, $staged: staged(previous) },
            data: { ...record, $staged: staged(next) },
            ...params,
        });
        const [url, options] = fetchJson.mock.calls.pop();
        expect(url).toBe(`${record.$connectionAPI}/staged`);
        expect(options.method).toBe('PATCH');
        return JSON.parse(options.body);
    };

    const edited = value => ({
        transport_params: [{ channel_name: value }],
    });
    const omitted = { transport_params: [{}] };

    it.each([
        ['null to a digit string', null, '11', edited('11')],
        ['null to the word true', null, 'true', edited('true')],
        ['null to an empty string', null, '', edited('')],
        ['a string kept as a string', '11', '12', edited('12')],
        ['a string cleared', 'meow', '', edited('')],
        ['a number replaced by a string', 42, '57', edited('57')],
        ['an unchanged value', 42, 42, omitted],
    ])('%s', async (name, previous, next, expected) => {
        expect(await patchBody(previous, next)).toEqual(expected);
    });

    it('patches a boolean switch as a boolean', async () => {
        expect(await patchBody(false, true)).toEqual(edited(true));
    });

    const filePatch = async (previous, next) => {
        const fetchJson = vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json: { id: record.id } });
        const staged = transport_file => ({
            master_enable: true,
            transport_params: [{}],
            transport_file,
        });
        await dataProvider('UPDATE', 'receivers', {
            id: record.id,
            previousData: { ...record, $staged: staged(previous) },
            data: { ...record, $staged: staged(next) },
        });
        return JSON.parse(fetchJson.mock.calls.pop()[1].body);
    };

    it('clears the transport file type when the data is cleared', async () => {
        expect(
            await filePatch(
                { data: 'v=0', type: 'application/sdp' },
                { data: null, type: 'application/sdp' }
            )
        ).toEqual({
            transport_params: [{}],
            transport_file: { data: null, type: null },
        });
    });

    it('keeps a transport file type set with the data', async () => {
        expect(
            await filePatch(
                { data: null, type: null },
                { data: 'v=0', type: 'text/plain' }
            )
        ).toEqual({
            transport_params: [{}],
            transport_file: { data: 'v=0', type: 'text/plain' },
        });
    });

    it('sends the transport file type with changed data when the type is unchanged', async () => {
        expect(
            await filePatch(
                { data: 'v=0', type: 'application/sdp' },
                { data: 'v=1', type: 'application/sdp' }
            )
        ).toEqual({
            transport_params: [{}],
            transport_file: { data: 'v=1', type: 'application/sdp' },
        });
    });

    it('sends an empty transport file type when none is known', async () => {
        expect(
            await filePatch(
                { data: null, type: null },
                { data: 'v=0', type: null }
            )
        ).toEqual({
            transport_params: [{}],
            transport_file: { data: 'v=0', type: '' },
        });
    });

    it('clears a non-string transport file', async () => {
        expect(
            await filePatch(
                { data: 'v=0', type: 'application/sdp' },
                { data: 1, type: 'application/sdp' }
            )
        ).toEqual({
            transport_params: [{}],
            transport_file: { data: null, type: null },
        });
    });
});

describe('transportFileMediaType', () => {
    it('drops parameters and ignores a missing header', () => {
        expect(transportFileMediaType('application/sdp; charset=utf-8')).toBe(
            'application/sdp'
        );
        expect(transportFileMediaType(null)).toBeUndefined();
    });
});

describe('response shapes', () => {
    const queryApi = 'http://registry.local/x-nmos/query/v1.3';
    const nodes = [
        { id: 'node-a', label: 'Node A' },
        { id: 'node-b', label: 'Node B' },
    ];
    const respond = (json, headers = {}) =>
        vi
            .spyOn(fetchUtils, 'fetchJson')
            .mockResolvedValue({ json, headers: new Headers(headers) });

    beforeEach(() => {
        window.localStorage.clear();
        window.localStorage.setItem('Query API', queryApi);
    });

    it('returns a list page with its URL and pagination cursors', async () => {
        const fetchJson = respond(nodes, {
            Link:
                `<${queryApi}/nodes?paging.until=1>; rel="prev", ` +
                `<${queryApi}/nodes?paging.since=2>; rel="next"`,
        });

        const result = await dataProvider('GET_LIST', 'nodes', {
            filter: {},
        });

        const url = `${queryApi}/nodes?paging.order=update&paging.limit=10`;
        expect(fetchJson.mock.calls[0][0]).toBe(url);
        expect(result).toEqual({
            url,
            pagination: {
                prev: `${queryApi}/nodes?paging.until=1`,
                next: `${queryApi}/nodes?paging.since=2`,
            },
            data: nodes,
            total: 2,
        });
    });

    it('requests a list page from its pagination URL', async () => {
        const fetchJson = respond(nodes);
        const paginationURL = `${queryApi}/nodes?paging.since=2`;

        const result = await dataProvider('GET_LIST', 'nodes', {
            filter: {},
            paginationURL,
        });

        expect(fetchJson.mock.calls[0][0]).toBe(paginationURL);
        expect(result).toEqual({
            url: paginationURL,
            pagination: null,
            data: nodes,
            total: 2,
        });
    });

    it('identifies a Query API by name and domain', async () => {
        respond([{ name: 'registry', domain: 'example.' }]);

        const result = await dataProvider('GET_LIST', 'queryapis', {
            filter: {},
        });

        expect(result.data).toEqual([
            { id: 'registry@example.', name: 'registry', domain: 'example.' },
        ]);
        expect(result.total).toBe(1);
    });

    it('returns one record with its URL', async () => {
        const fetchJson = respond(nodes[0]);

        const result = await dataProvider('GET_ONE', 'nodes', {
            id: 'node-a',
        });

        expect(fetchJson.mock.calls[0][0]).toBe(`${queryApi}/nodes/node-a`);
        expect(result).toEqual({
            url: `${queryApi}/nodes/node-a`,
            data: nodes[0],
        });
    });

    it('returns many records from one query', async () => {
        const fetchJson = respond(nodes);

        const result = await dataProvider('GET_MANY', 'nodes', {
            ids: ['node-a', 'node-b'],
        });

        const url = `${queryApi}/nodes?query.rql=or(eq(id,node-a),eq(id,node-b))&paging.limit=1000`;
        expect(fetchJson.mock.calls[0][0]).toBe(url);
        expect(result).toEqual({ url, data: nodes });
    });

    it('returns the records that refer to another record', async () => {
        const fetchJson = respond(nodes);

        const result = await dataProvider('GET_MANY_REFERENCE', 'devices', {
            target: 'node_id',
            id: 'node-a',
        });

        const url = `${queryApi}/devices?query.rql=matches(node_id,string:node-a,i)&paging.limit=1000`;
        expect(fetchJson.mock.calls[0][0]).toBe(url);
        expect(result).toEqual({ url, data: nodes, total: null });
    });

    it('returns a created record with the id the API assigned', async () => {
        const fetchJson = respond({ id: 'subscription-a', persist: true });
        const data = { resource_path: '/nodes', persist: true };

        const result = await dataProvider('CREATE', 'subscriptions', { data });

        expect(fetchJson).toHaveBeenCalledWith(
            `${queryApi}/subscriptions`,
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify(data),
            })
        );
        expect(result).toEqual({ data: { ...data, id: 'subscription-a' } });
    });

    it('returns the id of a deleted record', async () => {
        const fetchJson = respond({});

        const result = await dataProvider('DELETE', 'subscriptions', {
            id: 'subscription-a',
        });

        expect(fetchJson).toHaveBeenCalledWith(
            `${queryApi}/subscriptions/subscription-a`,
            expect.objectContaining({ method: 'DELETE' })
        );
        expect(result).toEqual({ data: { id: 'subscription-a' } });
    });

    it('returns the staged parameters of an updated receiver', async () => {
        const id = '22222222-2222-4222-8222-222222222222';
        const record = {
            id,
            $connectionAPI: `http://node/x-nmos/connection/v1.1/single/receivers/${id}`,
            $staged: { master_enable: false, transport_params: [{}] },
        };
        respond({ master_enable: true, transport_params: [{}] });

        const result = await dataProvider('UPDATE', 'receivers', {
            id,
            previousData: record,
            data: {
                ...record,
                $staged: { ...record.$staged, master_enable: true },
            },
        });

        expect(result).toEqual({
            data: { master_enable: true, transport_params: [{}] },
        });
    });

    it('reports the error, code and debug text of a failed request', async () => {
        vi.spyOn(fetchUtils, 'fetchJson').mockRejectedValue({
            body: { code: 400, error: 'Bad Request', debug: 'bad query' },
        });

        await expect(
            dataProvider('GET_LIST', 'nodes', { filter: {} })
        ).rejects.toThrow('Bad Request - 400 - bad query');
    });
});

describe('GET_MANY basic query requests', () => {
    const queryApi = 'http://registry.local/x-nmos/query/v1.3';
    const nodes = [
        { id: 'node-a', label: 'Node A' },
        { id: 'node-b', label: 'Node B' },
    ];
    const reply = (json, status = 200) =>
        new Response(JSON.stringify(json), {
            status,
            headers: { 'Content-Type': 'application/json' },
        });

    beforeEach(() => {
        vi.restoreAllMocks();
        window.localStorage.clear();
        window.localStorage.setItem('Query API', queryApi);
        window.localStorage.setItem('RQL', 'false');
        global.fetch = vi.fn();
    });

    afterEach(() => {
        delete global.fetch;
        vi.restoreAllMocks();
    });

    it.each([404, 500])(
        'rejects a follow-up HTTP %s response',
        async status => {
            global.fetch.mockImplementation(async url =>
                new URL(url).searchParams.get('id') === 'node-b'
                    ? reply(
                          {
                              code: status,
                              error: 'Lookup failed',
                              debug: 'node-b',
                          },
                          status
                      )
                    : reply([nodes[0]])
            );

            await expect(
                dataProvider('GET_MANY', 'nodes', { ids: ['node-a', 'node-b'] })
            ).rejects.toThrow(`Lookup failed - ${status} - node-b`);
        }
    );

    it('retains requested order when follow-up responses finish out of order', async () => {
        global.fetch
            .mockResolvedValueOnce(reply([nodes[0]]))
            .mockImplementationOnce(
                () =>
                    new Promise(resolve => {
                        setTimeout(() => resolve(reply([nodes[0]])), 0);
                    })
            )
            .mockResolvedValueOnce(reply([nodes[1]]));

        const result = await dataProvider('GET_MANY', 'nodes', {
            ids: ['node-a', 'node-b'],
        });

        expect(result).toEqual({
            url: `${queryApi}/nodes?id=node-a`,
            data: nodes,
        });
        expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([
            `${queryApi}/nodes?id=node-a`,
            `${queryApi}/nodes?id=node-a`,
            `${queryApi}/nodes?id=node-b`,
        ]);
    });

    it('keeps rejecting an error from the initial request', async () => {
        global.fetch.mockResolvedValue(
            reply(
                { code: 403, error: 'Forbidden', debug: 'initial query' },
                403
            )
        );

        await expect(
            dataProvider('GET_MANY', 'nodes', { ids: ['node-a', 'node-b'] })
        ).rejects.toThrow('Forbidden - 403 - initial query');
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('keeps the RQL lookup as a single request', async () => {
        window.localStorage.setItem('RQL', 'true');
        global.fetch.mockResolvedValue(reply(nodes));

        const result = await dataProvider('GET_MANY', 'nodes', {
            ids: ['node-a', 'node-b'],
        });

        expect(result).toEqual({
            url: `${queryApi}/nodes?query.rql=or(eq(id,node-a),eq(id,node-b))&paging.limit=1000`,
            data: nodes,
        });
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});
