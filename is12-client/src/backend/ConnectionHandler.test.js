import {waitFor} from '@testing-library/react';
import {NCAConnection} from './ConnectionHandler';
import {getPropertyValue, invokeMethod, MSGTYPES, PROPERTY_IDS} from '../global/IS12CommandTemplates';
import {NcMethodStatus} from '../global/Types';
import {DEVICE_URL, GAIN_OID, installFakeDevice} from '../testUtils';

let device;

beforeEach(() => {
    device = installFakeDevice();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

const connect = async (options = {}) => {
    const connection = new NCAConnection(DEVICE_URL, false, options.onNotification, options.onClose);
    await connection.startWS();
    return connection;
};

test('rejects a URL that is not a websocket URL with a port and path', () => {
    expect(() => new NCAConnection('http://127.0.0.1:7002/x-nmos/ncp/v1.0')).toThrow('Websocket URL is invalid');
    expect(() => new NCAConnection('ws://127.0.0.1/x-nmos/ncp/v1.0')).toThrow('Websocket URL is invalid');
});

test('reports that it is not ready before the websocket opens', async () => {
    const connection = new NCAConnection(DEVICE_URL);

    const result = await connection.sendMessage(getPropertyValue(4, PROPERTY_IDS.OBJECT.USER_LABEL));

    expect(result.status).toBe(NcMethodStatus.NotReady);
    expect(device.commands).toHaveLength(0);
});

test('rejects starting when the websocket fails to connect', async () => {
    device = installFakeDevice({connects: false});
    const connection = new NCAConnection(DEVICE_URL);

    await expect(connection.startWS()).rejects.toBe(`WebSocket connection to ${DEVICE_URL} failed`);
});

test('resolves each command with the result the device returns for its handle', async () => {
    const connection = await connect();

    const [userLabel, serialNumber] = await Promise.all([
        connection.sendMessage(getPropertyValue(4, PROPERTY_IDS.OBJECT.USER_LABEL)),
        connection.sendMessage(getPropertyValue(4, {level: 3, index: 4})),
    ]);

    expect(userLabel).toEqual({status: NcMethodStatus.OK, value: 'Test device'});
    expect(serialNumber).toEqual({status: NcMethodStatus.OK, value: 'SN-0001'});
    expect(device.commands.map(command => command.handle)).toEqual([9000, 9001]);
});

test('returns the error result of a failed command', async () => {
    const connection = await connect();

    const result = await connection.sendMessage(getPropertyValue(99, PROPERTY_IDS.OBJECT.USER_LABEL));

    expect(result).toEqual({status: NcMethodStatus.BadOid, errorMessage: 'No object 99'});
});

test('alerts the message of a parameter error', async () => {
    window.alert = jest.fn();
    device.methodResults[`${GAIN_OID}.3.2`] = {status: NcMethodStatus.ParameterError, errorMessage: 'Gain is out of range'};
    const connection = await connect();

    await connection.sendMessage(invokeMethod(GAIN_OID, {level: 3, index: 2}, {gain: 99}));

    expect(window.alert).toHaveBeenCalledWith('Gain is out of range');
});

test('passes notifications from the device to the notification callback', async () => {
    const onNotification = jest.fn();
    await connect({onNotification});

    device.notify(GAIN_OID, {level: 3, index: 1}, 9);

    await waitFor(() => expect(onNotification).toHaveBeenCalledWith([
        expect.objectContaining({oid: GAIN_OID, eventData: expect.objectContaining({propertyId: {level: 3, index: 1}, value: 9})}),
    ]));
});

test('resolves a subscription with the oids the device subscribed to', async () => {
    const connection = await connect();

    const result = await connection.sendMessage({messageType: MSGTYPES.Subscription, subscriptions: [4, 20], commands: [{handle: 3}]});

    expect(result).toEqual([4, 20]);
});

test('calls the close callback when the device closes the websocket', async () => {
    const onClose = jest.fn();
    await connect({onClose});

    device.closeConnections();

    await waitFor(() => expect(onClose).toHaveBeenCalled());
});

test('gives up on a command after a second without a response', async () => {
    const connection = await connect();
    device.sockets[0].reply = () => {};
    jest.useFakeTimers();

    const result = connection.sendMessage(getPropertyValue(4, PROPERTY_IDS.OBJECT.USER_LABEL));
    jest.advanceTimersByTime(1000);

    expect(await result).toBe('Command took too long...');
});
