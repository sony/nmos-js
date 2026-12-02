import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { recordsDataProvider, renderWithAdmin } from '../../testUtils';
import { SubscriptionsCreate, SubscriptionsShow } from '.';

const renderCreate = () => {
    const records = { subscriptions: {} };
    const dataProvider = {
        ...recordsDataProvider(records),
        create: jest.fn((resource, { data }) => {
            const created = { ...data, id: 'subscription-a' };
            records[resource][created.id] = created;
            return Promise.resolve({ data: created });
        }),
    };
    const rendered = renderWithAdmin(null, {
        dataProvider,
        initialPath: '/subscriptions/create',
        resources: [
            {
                name: 'subscriptions',
                list: () => null,
                show: SubscriptionsShow,
                create: SubscriptionsCreate,
            },
        ],
    });
    return { ...rendered, dataProvider };
};

const save = () =>
    fireEvent.click(
        within(screen.getByRole('toolbar')).getByRole('button', {
            name: 'Save',
        })
    );

describe('SubscriptionsCreate', () => {
    it('creates a subscription with the defaults and shows it', async () => {
        const { dataProvider, getLocation } = renderCreate();
        expect(
            await screen.findByLabelText('Max Update Rate (ms)')
        ).toHaveValue(100);
        expect(screen.getByLabelText('Persist')).toBeChecked();

        save();

        await waitFor(() => expect(dataProvider.create).toHaveBeenCalled());
        expect(dataProvider.create.mock.calls[0][1].data).toEqual({
            resource_path: '',
            max_update_rate_ms: 100,
            params: {},
            persist: true,
        });
        await waitFor(() =>
            expect(getLocation().pathname).toBe(
                '/subscriptions/subscription-a/show'
            )
        );
    });

    it('creates a subscription with the chosen values', async () => {
        const { dataProvider } = renderCreate();
        await screen.findByLabelText('Max Update Rate (ms)');

        fireEvent.mouseDown(
            screen.getByRole('combobox', { name: /Resource Path/ })
        );
        fireEvent.click(screen.getByRole('option', { name: '/senders' }));
        fireEvent.change(screen.getByLabelText('Max Update Rate (ms)'), {
            target: { value: '500' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Add param' }));
        const [nameInput, valueInput] =
            document.querySelectorAll('tbody tr input');
        fireEvent.change(nameInput, { target: { value: 'label' } });
        fireEvent.change(valueInput, { target: { value: 'Sender A' } });
        fireEvent.click(screen.getByLabelText('Persist'));
        save();

        await waitFor(() => expect(dataProvider.create).toHaveBeenCalled());
        expect(dataProvider.create.mock.calls[0][1].data).toEqual({
            resource_path: '/senders',
            max_update_rate_ms: 500,
            params: { label: 'Sender A' },
            persist: false,
        });
    });

    it('links to the list', async () => {
        const { getLocation } = renderCreate();
        await screen.findByLabelText('Max Update Rate (ms)');

        fireEvent.click(screen.getByRole('link', { name: 'List' }));

        expect(getLocation().pathname).toBe('/subscriptions');
    });
});
