import React from 'react';
import { cleanup, render } from '@testing-library/react';
import {
    Parameter,
    TRANSPORTS,
    transportFileType,
    transportOmitsTransportFile,
    transportUsesTransportFile,
} from './ParameterRegisters';

afterEach(cleanup);

describe('Parameter', () => {
    it('shows nothing without a value', () => {
        const { container } = render(
            <Parameter register={TRANSPORTS} value={undefined} />
        );
        expect(container.firstChild).toBeNull();
    });

    it('shows a registered value', () => {
        const { container } = render(
            <Parameter register={TRANSPORTS} value="urn:x-nmos:transport:mxl" />
        );
        expect(container.textContent).toMatch(/mxl/i);
    });
});

describe('transport file register', () => {
    it('reads the URN base', () => {
        expect(
            transportUsesTransportFile('urn:x-nmos:transport:rtp.mcast')
        ).toBe(true);
        expect(transportFileType('urn:x-nmos:transport:rtp.ucast')).toBe(
            'application/sdp'
        );
        expect(transportOmitsTransportFile('urn:x-nmos:transport:mqtt')).toBe(
            true
        );
    });

    it('does not treat an unrecognised transport as omitting a file', () => {
        expect(
            transportOmitsTransportFile(
                'urn:x-example:transport:carrier-pigeon'
            )
        ).toBe(false);
        expect(
            transportUsesTransportFile('urn:x-example:transport:carrier-pigeon')
        ).toBe(false);
    });
});
