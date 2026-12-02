import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { HashRouter, Route, Routes } from 'react-router-dom';
import {
    AdminContext,
    Notification,
    Resource,
    ResourceDefinitionContextProvider,
    defaultI18nProvider,
    memoryStore,
} from 'react-admin';
import { render } from '@testing-library/react';
import get from 'lodash/get';
import { AppThemeProvider } from './theme/ThemeContext';

// the MUI styles need the app theme, which <Admin> would otherwise provide
export const renderWithTheme = ui => render(ui, { wrapper: AppThemeProvider });

// tests reach form state only through here, so that the form library can be
// replaced without rewriting them
export const renderInForm = (ui, { initialValues } = {}) => {
    let form;
    const FormWrapper = () => {
        form = useForm({ defaultValues: initialValues });
        return (
            <AppThemeProvider>
                <FormProvider {...form}>{ui}</FormProvider>
            </AppThemeProvider>
        );
    };
    const result = render(<FormWrapper />);
    return { ...result, getValues: () => form.getValues() };
};

// a data provider over records keyed by resource and id; an update returns
// the data it was given. The reads are not mocks, because react-admin batches
// getMany on a timer that can fire after the test, once jest has reset them.
export const recordsDataProvider = records => ({
    getOne: (resource, { id }) => {
        const record = get(records, [resource, id]);
        return record
            ? Promise.resolve({ data: record })
            : Promise.reject(new Error(`No ${resource} ${id}`));
    },
    getMany: (resource, { ids }) =>
        Promise.resolve({
            data: ids.map(id => get(records, [resource, id])).filter(Boolean),
        }),
    getManyReference: (resource, { target, id }) => {
        const data = Object.values(get(records, resource, {})).filter(
            record => get(record, target) === id
        );
        return Promise.resolve({ data, total: data.length });
    },
    getList: jest.fn(resource => {
        const data = Object.values(get(records, resource, {}));
        return Promise.resolve({ data, total: data.length });
    }),
    update: jest.fn((resource, { data }) => Promise.resolve({ data })),
    delete: jest.fn((resource, { id }) => Promise.resolve({ data: { id } })),
});

// tests reach react-admin and the router only through here, so that both can
// be upgraded without rewriting them; each resource is routed under
// /<name> to its list, show, edit and create pages, as <Admin> does
export const renderWithAdmin = (
    ui,
    { dataProvider = {}, initialPath = '/', resources = [] } = {}
) => {
    // some components read window.location rather than the router, so the
    // router keeps the path in its hash, as <Admin> does
    window.history.replaceState(null, '', `#${initialPath}`);
    const store = memoryStore();
    const definitions = Object.fromEntries(
        resources.map(resource => [
            resource.name,
            {
                name: resource.name,
                hasList: Boolean(resource.list),
                hasShow: Boolean(resource.show),
                hasEdit: Boolean(resource.edit),
                hasCreate: Boolean(resource.create),
            },
        ])
    );
    const AdminWrapper = ({ children }) => (
        <AppThemeProvider>
            <HashRouter>
                <AdminContext
                    dataProvider={dataProvider}
                    i18nProvider={defaultI18nProvider}
                    store={store}
                >
                    <ResourceDefinitionContextProvider
                        definitions={definitions}
                    >
                        <Routes>
                            {resources.map(resource => (
                                <Route
                                    key={resource.name}
                                    path={`/${resource.name}/*`}
                                    element={<Resource {...resource} />}
                                />
                            ))}
                            <Route path="*" element={null} />
                        </Routes>
                        {children}
                        <Notification />
                    </ResourceDefinitionContextProvider>
                </AdminContext>
            </HashRouter>
        </AppThemeProvider>
    );
    const result = render(ui, { wrapper: AdminWrapper });
    return {
        ...result,
        getLocation: () =>
            new URL(window.location.hash.slice(1), window.location.origin),
    };
};
