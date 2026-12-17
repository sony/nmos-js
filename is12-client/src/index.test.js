import {screen} from '@testing-library/react';
import {DEVICE_URL, installFakeDevice} from './testUtils';

// each launch loads the app afresh, and then the device model
jest.setTimeout(20000);

const LOAD_TIMEOUT = {timeout: 10000};

let unmountApp;

beforeEach(() => {
    installFakeDevice();
    document.body.innerHTML = '<div id="root"></div>';
});

afterEach(() => {
    unmountApp?.();
    unmountApp = undefined;
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
});

// importing index.js fetches the config and renders the app into #root, with
// its own copy of React, so the root it creates is kept for unmounting
const launch = (search, config) => {
    window.history.replaceState(null, '', `/${search}`);
    global.fetch = jest.fn(() => Promise.resolve({ok: true, json: () => Promise.resolve(config)}));
    jest.isolateModules(() => {
        const {act} = require('react');
        const ReactDOMClient = require('react-dom/client');
        const createRoot = ReactDOMClient.createRoot;
        jest.spyOn(ReactDOMClient, 'createRoot').mockImplementation(container => {
            const root = createRoot(container);
            unmountApp = () => act(() => root.unmount());
            return root;
        });
        require('./index');
    });
};

test('opens the device model browser at the uri in the query, named by its label', async () => {
    launch(`?uri=${encodeURIComponent(DEVICE_URL)}&label=${encodeURIComponent('Studio A')}`, {debug: false, useApp: 'mainApp'});

    expect(await screen.findByText('Gain', {selector: 'h3'}, LOAD_TIMEOUT)).toBeTruthy();
    expect(screen.getByText('Device Model Browser: Studio A')).toBeTruthy();
    expect(screen.getByText(DEVICE_URL)).toBeTruthy();
    expect(document.title).toBe('Studio A');
});

test('opens the device model browser at the address and port in the config', async () => {
    launch('', {address: 'ws://127.0.0.1', port: '7002/x-nmos/ncp/v1.0', debug: false, useApp: 'mainApp'});

    expect(await screen.findByText('Gain', {selector: 'h3'}, LOAD_TIMEOUT)).toBeTruthy();
    expect(screen.getByText(DEVICE_URL)).toBeTruthy();
});

test('asks for a device to connect to otherwise', async () => {
    launch('', {debug: false, useApp: 'mainApp'});

    expect(await screen.findByText('Connect to a device', {}, LOAD_TIMEOUT)).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledWith('./config.json');
});
