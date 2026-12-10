import React from 'react';
import { useDelete, useRefresh } from 'react-admin';
import { act, screen, waitFor } from '@testing-library/react';
import { renderWithAdmin } from '../testUtils';
import useGetList from './useGetList';

const response = {
    data: [
        { id: 'node-b', label: 'Node B' },
        { id: 'node-a', label: 'Node A' },
    ],
    total: 2,
    url: 'http://registry.local/x-nmos/query/v1.3/nodes?paging.limit=10',
    pagination: { next: 'http://registry.local/next', prev: null },
};

const renderList = ({ getList, filter = {}, paginationURL = null }) => {
    const latest = {};
    const ListConsumer = props => {
        latest.list = useGetList(props);
        return null;
    };
    let listProps = {
        resource: 'nodes',
        filter,
        paginationURL,
    };
    const { rerender } = renderWithAdmin(<ListConsumer {...listProps} />, {
        dataProvider: { getList },
        resources: [{ name: 'nodes' }],
    });
    const setProps = props => {
        listProps = { ...listProps, ...props };
        rerender(<ListConsumer {...listProps} />);
    };
    return { latest, setProps };
};

const requestedPaginationURLs = getList =>
    getList.mock.calls.map(([, params]) => params.paginationURL);

describe('useGetList', () => {
    it('returns the records in response order with the request details', async () => {
        const getList = jest.fn().mockResolvedValue(response);
        const { latest } = renderList({ getList });

        await waitFor(() => expect(latest.list.loaded).toBe(true));
        await waitFor(() => expect(latest.list.loading).toBe(false));
        expect(latest.list.data.map(record => record.id)).toEqual([
            'node-b',
            'node-a',
        ]);
        expect(latest.list.ids).toEqual(['node-b', 'node-a']);
        expect(latest.list.total).toBe(2);
        expect(latest.list.url).toBe(response.url);
        expect(latest.list.pagination).toEqual(response.pagination);
        expect(latest.list.error).toBeNull();
    });

    it('requests the resource with the filter', async () => {
        const getList = jest.fn().mockResolvedValue(response);
        renderList({ getList, filter: { label: 'cam' } });

        await waitFor(() => expect(getList).toHaveBeenCalled());
        expect(getList.mock.calls[0][0]).toBe('nodes');
        expect(getList.mock.calls[0][1].filter).toEqual({ label: 'cam' });
    });

    it('follows a pagination URL until the filter changes', async () => {
        const getList = jest.fn().mockResolvedValue(response);
        const { setProps } = renderList({
            getList,
            filter: { label: 'cam' },
            paginationURL: 'http://registry.local/stale',
        });
        // a new filter, including the first one, starts from the first page
        await waitFor(() =>
            expect(requestedPaginationURLs(getList)).toEqual([null])
        );

        setProps({ paginationURL: 'http://registry.local/next' });
        await waitFor(() =>
            expect(requestedPaginationURLs(getList)).toEqual([
                null,
                'http://registry.local/next',
            ])
        );

        setProps({ filter: { label: 'mic' } });
        await waitFor(() => expect(getList).toHaveBeenCalledTimes(3));
        expect(getList.mock.calls[2][1]).toEqual({
            filter: { label: 'mic' },
            paginationURL: null,
        });
    });

    it('delays requesting a changed filter', async () => {
        const getList = jest.fn().mockResolvedValue(response);
        const { setProps } = renderList({ getList, filter: { label: 'c' } });
        await waitFor(() => expect(getList).toHaveBeenCalledTimes(1));

        setProps({ filter: { label: 'cam' } });
        expect(getList).toHaveBeenCalledTimes(1);

        await waitFor(() => expect(getList).toHaveBeenCalledTimes(2));
        expect(getList.mock.calls[1][1].filter).toEqual({ label: 'cam' });
    });

    it('keeps the request details when a record is deleted', async () => {
        // the first request answers, and any refetch stays in flight, so that
        // the list shows what the cache holds
        const getList = jest
            .fn()
            .mockResolvedValueOnce(response)
            .mockReturnValue(new Promise(() => {}));
        const latest = {};
        const ListWithDelete = () => {
            latest.list = useGetList({ resource: 'nodes', filter: {} });
            [latest.deleteOne] = useDelete();
            return null;
        };
        renderWithAdmin(<ListWithDelete />, {
            dataProvider: {
                getList,
                delete: jest.fn((resource, { id }) =>
                    Promise.resolve({ data: { id } })
                ),
            },
            resources: [{ name: 'nodes' }],
        });
        await waitFor(() => expect(latest.list.url).toBe(response.url));

        const onSuccess = jest.fn();
        act(() => {
            latest.deleteOne(
                'nodes',
                { id: 'node-a', previousData: response.data[1] },
                { onSuccess }
            );
        });
        await waitFor(() => expect(onSuccess).toHaveBeenCalled());

        expect(latest.list.url).toBe(response.url);
        expect(latest.list.pagination).toEqual(response.pagination);
    });

    it('keeps the last records when a refresh fails', async () => {
        const getList = jest
            .fn()
            .mockResolvedValueOnce(response)
            .mockRejectedValue(new Error('No registry'));
        const latest = {};
        const ListWithRefresh = () => {
            latest.list = useGetList({ resource: 'nodes', filter: {} });
            latest.refresh = useRefresh();
            return null;
        };
        renderWithAdmin(<ListWithRefresh />, {
            dataProvider: { getList },
            resources: [{ name: 'nodes' }],
        });
        await waitFor(() => expect(latest.list.url).toBe(response.url));

        act(() => latest.refresh());

        expect(await screen.findByText('No registry')).toBeInTheDocument();
        expect(latest.list.error).toEqual(new Error('No registry'));
        expect(latest.list.ids).toEqual(['node-b', 'node-a']);
        expect(latest.list.total).toBe(2);
        expect(latest.list.url).toBe(response.url);
        expect(latest.list.pagination).toEqual(response.pagination);
    });

    it('reports a failed request and settles on an empty list', async () => {
        const getList = jest.fn().mockRejectedValue(new Error('No registry'));
        const { latest } = renderList({ getList });

        expect(await screen.findByText('No registry')).toBeInTheDocument();
        expect(latest.list.error).toEqual(new Error('No registry'));
        expect(latest.list.loading).toBe(false);
        // list pages show their empty table rather than loading forever
        expect(latest.list.loaded).toBe(true);
        expect(latest.list.data).toEqual([]);
    });
});
