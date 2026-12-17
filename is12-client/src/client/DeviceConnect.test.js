import {act, fireEvent, render, screen} from '@testing-library/react';
import {CookiesProvider} from 'react-cookie';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import DeviceConnect from './DeviceConnect';
import {DeviceContext} from '../index.js';
import {DEVICE_URL} from '../testUtils';

// index.js renders the app as soon as it is imported
jest.mock('../index.js', () => ({DeviceContext: jest.requireActual('react').createContext({})}));

const clearCookies = () => {
    document.cookie.split(';').filter(Boolean).forEach(cookie => {
        document.cookie = `${cookie.split('=')[0].trim()}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    });
};

beforeEach(() => {
    clearCookies();
    window.alert = jest.fn();
});

afterEach(() => {
    jest.useRealTimers();
});

const renderDeviceConnect = useApp => {
    const setDevices = jest.fn();
    render(
        <CookiesProvider>
            <DeviceContext.Provider value={{setDevices}}>
                <MemoryRouter>
                    <Routes>
                        <Route index element={<DeviceConnect useApp={useApp} />} />
                        <Route path="/main-app" element={<p>Device model browser</p>} />
                        <Route path="/dev-app" element={<p>Developer app</p>} />
                    </Routes>
                </MemoryRouter>
            </DeviceContext.Provider>
        </CookiesProvider>
    );
    return {setDevices};
};

// the address is read once typing has paused
const connectTo = url => {
    jest.useFakeTimers();
    fireEvent.change(screen.getByLabelText('Control Protocol Websocket URL'), {target: {value: url}});
    act(() => jest.advanceTimersByTime(300));
    fireEvent.click(screen.getByText('Connect'));
};

test('connects to the URL entered and opens the device model browser', async () => {
    const {setDevices} = renderDeviceConnect('mainApp');

    connectTo(DEVICE_URL);

    expect(await screen.findByText('Device model browser')).toBeTruthy();
    expect(setDevices).toHaveBeenCalledWith([DEVICE_URL]);
});

test('opens the developer app when it is configured to', async () => {
    renderDeviceConnect('devApp');

    connectTo(DEVICE_URL);

    expect(await screen.findByText('Developer app')).toBeTruthy();
});

test('asks whether to keep cookies until it is answered', () => {
    renderDeviceConnect('mainApp');

    fireEvent.click(screen.getByLabelText('Keep cookies?'));
    fireEvent.click(screen.getByText('Submit'));

    expect(screen.queryByLabelText('Keep cookies?')).toBeNull();
    expect(document.cookie).toContain('agreement=true');
});

test('remembers the last URL when cookies are kept', async () => {
    document.cookie = 'agreement=true; path=/';
    renderDeviceConnect('mainApp');

    connectTo(DEVICE_URL);
    await screen.findByText('Device model browser');

    expect(document.cookie).toContain(`ip=${encodeURIComponent(DEVICE_URL)}`);
});

test('fills in the remembered URL', () => {
    document.cookie = 'agreement=true; path=/';
    document.cookie = `ip=${encodeURIComponent(DEVICE_URL)}; path=/`;

    renderDeviceConnect('mainApp');

    expect(screen.getByLabelText('Control Protocol Websocket URL').value).toBe(DEVICE_URL);
});

test('forgets remembered URLs when cookies are not kept', () => {
    document.cookie = 'agreement=false; path=/';
    document.cookie = `ip=${encodeURIComponent(DEVICE_URL)}; path=/`;

    renderDeviceConnect('mainApp');

    expect(document.cookie).not.toContain('ip=');
});
