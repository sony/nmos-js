import React from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Route, Routes } from 'react-router-dom';
import { createHashHistory } from 'history';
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
// the data it was given
export const recordsDataProvider = records => ({
    getOne: jest.fn((resource, { id }) => {
        const record = get(records, [resource, id]);
        return record
            ? Promise.resolve({ data: record })
            : Promise.reject(new Error(`No ${resource} ${id}`));
    }),
    getMany: jest.fn((resource, { ids }) =>
        Promise.resolve({
            data: ids.map(id => get(records, [resource, id])).filter(Boolean),
        })
    ),
    getManyReference: jest.fn((resource, { target, id }) => {
        const data = Object.values(get(records, resource, {})).filter(
            record => get(record, target) === id
        );
        return Promise.resolve({ data, total: data.length });
    }),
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
    // some components read window.location rather than the router
    window.history.replaceState(null, '', `#${initialPath}`);
    const history = createHashHistory();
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
            <AdminContext
                dataProvider={dataProvider}
                history={history}
                i18nProvider={defaultI18nProvider}
                store={store}
            >
                <ResourceDefinitionContextProvider definitions={definitions}>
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
        </AppThemeProvider>
    );
    const result = render(ui, { wrapper: AdminWrapper });
    return { ...result, getLocation: () => history.location };
};
