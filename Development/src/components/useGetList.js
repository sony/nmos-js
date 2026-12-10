import { useEffect, useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDataProvider, useNotify, useResourceContext } from 'react-admin';
import isEqual from 'lodash/isEqual';
import useDebounce from './useDebounce';

// We need a custom hook as the request URL and pagination links
// need to be returned, not only the records.
const useGetList = props => {
    const resource = useResourceContext(props);
    const { paginationURL, filter } = props;
    const debouncedFilter = useDebounce(filter, 250);
    const dataProvider = useDataProvider();
    const notify = useNotify();

    // a pagination URL is only followed for the filter it was made for, so
    // a new filter, including the first one, starts from the first page
    const requested = useRef({ filter: undefined, paginationURL: null });
    const lastPaginationURL = useRef(paginationURL);
    if (!isEqual(requested.current.filter, debouncedFilter)) {
        requested.current = { filter: debouncedFilter, paginationURL: null };
        lastPaginationURL.current = paginationURL;
    } else if (lastPaginationURL.current !== paginationURL) {
        lastPaginationURL.current = paginationURL;
        requested.current = { filter: debouncedFilter, paginationURL };
    }
    const payload = requested.current;

    const {
        data: response,
        error,
        isFetching,
        isPending,
    } = useQuery({
        // not react-admin's 'getList' key, since its mutations rewrite those
        // entries without the url and pagination this hook returns
        queryKey: [resource, 'nmosGetList', payload],
        queryFn: () => dataProvider.getList(resource, payload),
        placeholderData: keepPreviousData,
        refetchOnWindowFocus: false,
        retry: false,
    });

    useEffect(() => {
        if (error) {
            notify(
                typeof error === 'string'
                    ? error
                    : error.message || 'ra.notification.http_error',
                { type: 'warning' }
            );
        }
    }, [error, notify]);

    // a failed refresh keeps the last response, as react-query does
    const data = (response && response.data) || [];
    return {
        data,
        error: error || null,
        ids: data.map(record => record.id),
        loading: isFetching,
        loaded: !isPending,
        pagination: response ? response.pagination : undefined,
        resource,
        total: response ? response.total : undefined,
        url: response ? response.url : undefined,
    };
};

export default useGetList;
