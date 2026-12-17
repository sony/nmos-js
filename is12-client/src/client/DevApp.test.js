import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import DevApp from './DevApp';
import {DeviceContext} from '../index.js';
import {DEVICE_URL, installFakeDevice} from '../testUtils';

// index.js renders the app as soon as it is imported
jest.mock('../index.js', () => ({DeviceContext: jest.requireActual('react').createContext({})}));

let device;

beforeEach(() => {
    device = installFakeDevice();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
});

test('shows the members of the device and their class descriptors as a tree', async () => {
    render(
        <DeviceContext.Provider value={{devices: [DEVICE_URL]}}>
            <DevApp />
        </DeviceContext.Provider>
    );

    expect(screen.getByText(DEVICE_URL)).toBeTruthy();
    fireEvent.click(screen.getByText('Connect'));
    await waitFor(() => expect(device.sockets[0].readyState).toBe(WebSocket.OPEN));
    fireEvent.click(screen.getByText('Get Data'));

    expect(await screen.findByText('DeviceManager', {}, {timeout: 3000})).toBeTruthy();
    expect(screen.getByText('ClassManager')).toBeTruthy();
    expect(screen.getByText('ReceiverMonitor')).toBeTruthy();
    expect(screen.getAllByText('param: gain')).toHaveLength(2);
    expect(screen.getAllByText('Default Properties').length).toBeGreaterThan(0);
});
