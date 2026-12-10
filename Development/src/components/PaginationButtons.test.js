import React from 'react';
import { render, screen } from '@testing-library/react';
import PaginationButtons from './PaginationButtons';

describe('PaginationButtons', () => {
    // Material-UI v4 buttons took the text colour by default, MUI v5 buttons
    // take the primary colour
    it.each(['first', 'prev', 'next', 'last'])(
        'gives %s the text colour rather than the primary colour',
        rel => {
            render(
                <PaginationButtons
                    pagination={{ first: 'first', next: 'next' }}
                    nextPage={() => {}}
                />
            );
            expect(
                screen.getByRole('button', { name: rel }).className
            ).not.toMatch(/Primary/);
        }
    );
});
