import React from 'react';
import { Form } from 'react-final-form';
import { render } from '@testing-library/react';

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
