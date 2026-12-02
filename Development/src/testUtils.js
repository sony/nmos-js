import React from 'react';
import { Form } from 'react-final-form';
import { Route, Switch } from 'react-router-dom';
import { createHashHistory } from 'history';
import { AdminContext, Notification, Resource } from 'react-admin';
import { render } from '@testing-library/react';
import get from 'lodash/get';
import { AppThemeProvider } from './theme/ThemeContext';

// tests reach form state only through here, so that the form library can be
// replaced without rewriting them
export const renderInForm = (ui, { initialValues } = {}) => {
    let currentValues;
    const result = render(
        <Form
            onSubmit={() => {}}
            initialValues={initialValues}
            render={({ values }) => {
                currentValues = values;
                return ui;
            }}
        />
    );
    return { ...result, getValues: () => currentValues };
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
    const AdminWrapper = ({ children }) => (
        <AppThemeProvider>
            <AdminContext dataProvider={dataProvider} history={history}>
                {resources.map(resource => (
                    <Resource
                        key={resource.name}
                        intent="registration"
                        {...resource}
                    />
                ))}
                <Switch>
                    {resources.map(resource => (
                        <Route
                            key={resource.name}
                            path={`/${resource.name}`}
                            render={({ match }) => (
                                <Resource match={match} {...resource} />
                            )}
                        />
                    ))}
                </Switch>
                {children}
                <Notification />
            </AdminContext>
        </AppThemeProvider>
    );
    const result = render(ui, { wrapper: AdminWrapper });
    return { ...result, getLocation: () => history.location };
};
