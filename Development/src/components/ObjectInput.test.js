import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { renderInForm } from '../testUtils';
import ObjectInput from './ObjectInput';

const renderParams = params =>
    renderInForm(<ObjectInput source="params" />, {
        initialValues: { params },
    });

const rowInputs = () =>
    Array.from(document.querySelectorAll('tbody tr'), row =>
        Array.from(row.querySelectorAll('input'))
    );

describe('ObjectInput', () => {
    it('shows a row for each property', () => {
        renderParams({ label: 'Sender A', format: 'video' });

        expect(
            rowInputs().map(inputs => inputs.map(input => input.value))
        ).toEqual([
            ['label', 'Sender A'],
            ['format', 'video'],
        ]);
    });

    it('adds a property', () => {
        const { getValues } = renderParams({});

        fireEvent.click(screen.getByRole('button', { name: 'Add param' }));
        const [nameInput, valueInput] = rowInputs()[0];
        fireEvent.change(nameInput, { target: { value: 'label' } });
        fireEvent.change(valueInput, { target: { value: 'Sender A' } });

        expect(getValues().params).toEqual({ label: 'Sender A' });
    });

    it('removes a property', () => {
        const { getValues } = renderParams({
            label: 'Sender A',
            format: 'video',
        });

        fireEvent.click(
            screen.getAllByRole('button', { name: 'Remove param' })[0]
        );

        expect(getValues().params).toEqual({ format: 'video' });
    });

    it('marks a repeated name as invalid', () => {
        renderParams({ label: 'Sender A' });

        fireEvent.click(screen.getByRole('button', { name: 'Add param' }));
        fireEvent.change(rowInputs()[1][0], { target: { value: 'label' } });

        expect(rowInputs()[0][0]).toHaveAttribute('aria-invalid', 'true');
        expect(rowInputs()[1][0]).toHaveAttribute('aria-invalid', 'true');
    });
});
