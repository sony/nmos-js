import React from 'react';
import { fireEvent } from '@testing-library/react';
import { renderInForm } from '../testUtils';
import TransportParamInput from './TransportParamInput';

const renderEnum = (initial, choices, extra) =>
    renderInForm(
        <TransportParamInput
            source="mode"
            label="FEC Mode"
            kind="enum"
            choices={choices}
            {...extra}
        />,
        { initialValues: { mode: initial } }
    );

const openMenu = () => {
    fireEvent.mouseDown(document.querySelector('[role="combobox"]'));
    return Array.from(
        document.querySelector('[role="listbox"]').children,
        item =>
            item.tagName === 'HR'
                ? 'separator'
                : item.getAttribute('data-value')
    );
};

const clickChoice = dataValue => {
    fireEvent.click(document.querySelector(`li[data-value="${dataValue}"]`));
};

const choose = dataValue => {
    openMenu();
    clickChoice(dataValue);
};

describe('TransportParamInput enum', () => {
    it('stages a string choice', () => {
        const { getValues } = renderEnum('1D', ['1D', '2D']);
        choose('2D');
        expect(getValues().mode).toBe('2D');
    });

    it('moves an explicit auto after the separator', () => {
        const { getValues } = renderEnum('1D', ['1D', 'auto', '2D']);
        expect(openMenu()).toEqual(['1D', '2D', 'separator', 'auto']);
        clickChoice('auto');
        expect(getValues().mode).toBe('auto');
    });

    it('appends auto from the prop', () => {
        const { getValues } = renderEnum('1D', ['1D', '2D'], { auto: true });
        expect(openMenu()).toEqual(['1D', '2D', 'separator', 'auto']);
        clickChoice('auto');
        expect(getValues().mode).toBe('auto');
    });

    it('moves an explicit null after the separator', () => {
        const { getValues } = renderEnum('1D', ['1D', null, '2D']);
        expect(openMenu()).toEqual(['1D', '2D', 'separator', '']);
        expect(document.querySelector('li[data-value=""]').textContent).toBe(
            'null'
        );
        clickChoice('');
        expect(getValues().mode).toBe(null);
    });

    it('appends null from the nullable prop', () => {
        const { getValues } = renderEnum('1D', ['1D', '2D'], {
            nullable: true,
        });
        expect(openMenu()).toEqual(['1D', '2D', 'separator', '']);
        clickChoice('');
        expect(getValues().mode).toBe(null);
        expect(document.querySelector('[role="combobox"]').textContent).toBe(
            'null'
        );
    });

    it('groups auto and null after one separator', () => {
        const { getValues } = renderEnum('1D', ['auto', '1D', null, '2D']);
        expect(openMenu()).toEqual(['1D', '2D', 'separator', 'auto', '']);
        clickChoice('');
        expect(getValues().mode).toBe(null);
    });
});
