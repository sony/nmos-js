import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { renderInForm } from '../testUtils';
import GenericTransportParamInput from './GenericTransportParamInput';

const renderParam = value =>
    renderInForm(<GenericTransportParamInput source="param" label="Custom" />, {
        initialValues: { param: value },
    });

// the select has no id, so its label does not name it
const typeSelect = () =>
    screen
        .getByText('Type', { selector: 'label' })
        .parentElement.querySelector('[role="button"]');

const chooseType = type => {
    fireEvent.mouseDown(typeSelect());
    fireEvent.click(document.querySelector(`li[data-value="${type}"]`));
};

describe('GenericTransportParamInput', () => {
    it.each([
        ['text', 'string'],
        [5, 'integer'],
        [0.5, 'number'],
        [true, 'boolean'],
    ])('starts %p as %s', (value, type) => {
        renderParam(value);

        expect(typeSelect()).toHaveTextContent(type);
    });

    it('converts the value when the type changes', () => {
        const { getValues } = renderParam('5');

        chooseType('integer');

        expect(getValues().param).toBe(5);
        expect(typeSelect()).toHaveTextContent('integer');
    });

    it('keeps auto when the type changes', () => {
        const { getValues } = renderParam('auto');

        chooseType('boolean');

        expect(getValues().param).toBe('auto');
    });
});
