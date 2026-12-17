import {render, screen} from '@testing-library/react';
import NCAController from './NCAController';
import {DEVICE_URL, installFakeDevice} from '../testUtils';

beforeEach(() => {
    installFakeDevice();
});

test('renders the device model fetched from the device', async () => {
    render(<NCAController devices={[DEVICE_URL]} />);
    await screen.findByText('DeviceManager');
});
