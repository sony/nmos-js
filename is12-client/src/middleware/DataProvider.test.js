import DataProvider from './DataProvider';
import {METHOD_IDS, MSGTYPES} from '../global/IS12CommandTemplates';
import {NcMethodStatus} from '../global/Types';
import {DEVICE_URL, installFakeDevice} from '../testUtils';

const GAIN_OID = 20;
const GAIN = {level: 3, index: 1};
const RANGE = {level: 3, index: 3};
const PRESET_NAMES = {level: 3, index: 4};
const RESET = {level: 3, index: 1};
const SET_GAIN = {level: 3, index: 2};

let device;

beforeEach(() => {
    device = installFakeDevice();
    window.alert = jest.fn();
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
});

const loadDataProvider = () => new Promise(resolve => {
    const loadStates = [];
    const dataProvider = new DataProvider(DEVICE_URL, false, loadState => {
        loadStates.push(loadState);
        if (loadState === 'false') resolve({dataProvider, loadStates});
    }, () => {}, false);
});

const waitForDevice = () => new Promise(resolve => setTimeout(resolve));

test('fetches the value of every property and the parameters of every method', async () => {
    const {dataProvider} = await loadDataProvider();

    const propertyMap = dataProvider.getPropertyMap();
    expect(Object.keys(propertyMap)).toEqual(['4', '10', '11', '20', '30', '31']);
    expect(propertyMap[GAIN_OID].ValueHolderMap['3.1'].value).toBe(6);
    expect(propertyMap[GAIN_OID].ValueHolderMap['3.3'].valueMap.maximum.value).toBe(20);
    expect(propertyMap[GAIN_OID].ValueHolderMap['3.4'].values.map(item => item.value)).toEqual(['Speech', 'Music']);
    expect(propertyMap[GAIN_OID].Methods['3.2'].ValueHolderMap.gain.value).toBe(0);
});

test('sends a Set with the value cast to the type of the property', async () => {
    const {dataProvider} = await loadDataProvider();
    const valueHolderMap = dataProvider.getPropertyMap()[GAIN_OID].ValueHolderMap;

    dataProvider.changeValue(GAIN_OID, GAIN, '12', undefined, valueHolderMap['3.1']);
    dataProvider.changeValue(GAIN_OID, {level: 2, index: 1}, 'false', undefined, valueHolderMap['2.1']);

    expect(device.commandsTo(GAIN_OID, METHOD_IDS.OBJECT.SET).map(command => command.arguments)).toEqual([
        {id: GAIN, value: 12},
        {id: {level: 2, index: 1}, value: false},
    ]);
});

test('sends the whole struct when one of its fields changes', async () => {
    const {dataProvider} = await loadDataProvider();
    const range = dataProvider.getPropertyMap()[GAIN_OID].ValueHolderMap['3.3'];

    dataProvider.changeValue(GAIN_OID, RANGE, '5', range.valueMap, range.valueMap.minimum);

    expect(device.commandsTo(GAIN_OID, METHOD_IDS.OBJECT.SET)[0].arguments).toEqual({id: RANGE, value: {minimum: 5, maximum: 20}});
});

test('sends a SetSequenceItem for an item of a sequence', async () => {
    const {dataProvider} = await loadDataProvider();
    const presetNames = dataProvider.getPropertyMap()[GAIN_OID].ValueHolderMap['3.4'];

    dataProvider.changeSequencePropertyValue(GAIN_OID, PRESET_NAMES, 1, 'Film', undefined, presetNames.values[1]);

    expect(device.commandsTo(GAIN_OID, METHOD_IDS.OBJECT.SET_SEQUENCE_ITEM)[0].arguments).toEqual({id: PRESET_NAMES, index: 1, value: 'Film'});
});

test('subscribes to every object and updates a value when the device notifies a change', async () => {
    const {dataProvider} = await loadDataProvider();
    const setGain = jest.fn();
    const setActive = jest.fn();

    dataProvider.startProvider({[GAIN_OID]: {'3.1': setGain}}, setActive);
    device.notify(GAIN_OID, GAIN, 9);
    await waitForDevice();

    expect(setActive).toHaveBeenCalledWith(true);
    expect(device.receivedMessages.find(message => message.messageType === MSGTYPES.Subscription).subscriptions)
        .toEqual([4, 10, 11, 20, 30, 31]);
    expect(setGain).toHaveBeenCalledWith(9);
    expect(dataProvider.getPropertyMap()[GAIN_OID].ValueHolderMap['3.1'].value).toBe(9);
});

test('invokes a method with its parameters cast to their types', async () => {
    const {dataProvider} = await loadDataProvider();
    const setGainParameter = jest.fn();
    dataProvider.startProvider({[GAIN_OID]: {'m3.2.gain': setGainParameter}}, () => {});
    const gainParameter = dataProvider.getPropertyMap()[GAIN_OID].Methods['3.2'].ValueHolderMap.gain;

    dataProvider.changeParameter(GAIN_OID, SET_GAIN, 'gain', '7', undefined, gainParameter);
    const result = await dataProvider.invokeMethod(GAIN_OID, SET_GAIN, {displayAlert: false});

    expect(setGainParameter).toHaveBeenCalledWith('7');
    expect(device.commandsTo(GAIN_OID, SET_GAIN)[0].arguments).toEqual({gain: 7});
    expect(result).toEqual({success: true, status: NcMethodStatus.OK, value: 'Gain set'});
    expect(window.alert).not.toHaveBeenCalled();
});

test('alerts OK for a method that returns no value', async () => {
    const {dataProvider} = await loadDataProvider();

    await dataProvider.invokeMethod(GAIN_OID, RESET);

    expect(window.alert).toHaveBeenCalledWith('OK');
});

test('reports a method that fails on the device as a failure', async () => {
    device.methodResults['20.3.1'] = {status: NcMethodStatus.DeviceError, errorMessage: 'Reset failed'};
    const {dataProvider} = await loadDataProvider();

    const result = await dataProvider.invokeMethod(GAIN_OID, RESET);

    expect(result).toEqual({success: false, status: NcMethodStatus.DeviceError, errorMessage: 'Reset failed'});
    expect(window.alert).toHaveBeenCalledWith('DeviceError: Reset failed');
});

test('reports that the websocket closed when the device closes it', async () => {
    const {loadStates} = await loadDataProvider();

    device.closeConnections();
    await waitForDevice();

    expect(loadStates.at(-1)).toBe('Websocket has closed unexpectedly... Please refresh or select a different node');
});
