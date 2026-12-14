import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import FilterPanel, { AutocompleteFilter, StringFilter } from './FilterPanel';
import { TRANSPORTS, parameterAutocompleteProps } from './ParameterRegisters';

const TITLE = 'Basic query syntax does not support multiple values';

const panel = (usingRql, child) =>
    render(
        <FilterPanel
            filter={{ label: 'cam,mic' }}
            setFilter={() => {}}
            usingRql={usingRql}
        >
            {child}
        </FilterPanel>
    );

const titled = container => container.querySelector(`[title="${TITLE}"]`);
const input = container => container.querySelector('input');

describe('comma in a text filter', () => {
    it('flags the input when basic query is in use', () => {
        const { container } = panel(false, <StringFilter source="label" />);
        expect(titled(container)).not.toBeNull();
        expect(input(container)).toHaveAttribute('aria-invalid', 'true');
    });

    it('leaves the input alone when RQL is in use', () => {
        const { container } = panel(true, <StringFilter source="label" />);
        expect(titled(container)).toBeNull();
        expect(input(container)).toHaveAttribute('aria-invalid', 'false');
    });

    it('leaves the input alone when the panel is not a query', () => {
        const { container } = panel(undefined, <StringFilter source="label" />);
        expect(titled(container)).toBeNull();
    });

    it('flags an autocomplete the same way', () => {
        const { container } = panel(
            false,
            <AutocompleteFilter source="label" freeSolo options={[]} />
        );
        expect(titled(container)).not.toBeNull();
    });

    it('flags a chip already on screen when RQL is turned off', () => {
        const props = usingRql => (
            <FilterPanel
                filter={{ label: 'cam,mic' }}
                setFilter={() => {}}
                usingRql={usingRql}
            >
                <StringFilter source="label" />
            </FilterPanel>
        );
        const { container, rerender } = render(props(true));
        expect(titled(container)).toBeNull();
        rerender(props(false));
        expect(titled(container)).not.toBeNull();
        expect(input(container)).toHaveAttribute('aria-invalid', 'true');
    });
});

describe('parameter autocomplete', () => {
    it('lists the register labels and picks the URN', () => {
        render(
            <FilterPanel
                filter={{ transport: null }}
                setFilter={() => {}}
                usingRql={true}
            >
                <AutocompleteFilter
                    source="transport"
                    {...parameterAutocompleteProps(TRANSPORTS)}
                />
            </FilterPanel>
        );
        const combobox = screen.getByRole('combobox');
        fireEvent.mouseDown(combobox);
        fireEvent.click(screen.getByRole('option', { name: 'RTP' }));
        expect(combobox).toHaveValue('urn:x-nmos:transport:rtp');
    });
});

describe('filter button', () => {
    // Material-UI v4 buttons took the text colour by default, MUI v5 buttons
    // take the primary colour
    it('takes the text colour rather than the primary colour', () => {
        panel(true, <StringFilter source="label" />);
        expect(
            screen.getByRole('button', { name: 'Filters' }).className
        ).not.toMatch(/Primary/);
    });
});
