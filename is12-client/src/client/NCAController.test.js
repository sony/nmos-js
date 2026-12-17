import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import NCAController from './NCAController';
import {METHOD_IDS} from '../global/IS12CommandTemplates';
import {DEVICE_URL, installFakeDevice} from '../testUtils';

const GAIN_OID = 20;
const RECEIVER_MONITOR_OID = 11;

let device;

beforeEach(() => {
    device = installFakeDevice();
    window.alert = jest.fn();
});

// the cards and table rows have no accessible names to query them by, and
// queries by role are slow enough on the property tables to hold up the
// replies past the client's one second command timeout, so tests find them
// from their headings and cells instead
/* eslint-disable testing-library/no-node-access */
const heading = (container, title) => within(container).getByText(title, {selector: 'h3'});

// the client fetches the model one property at a time, which takes longer
// than the default wait
const renderDeviceModel = async (props = {}) => {
    render(<NCAController devices={[DEVICE_URL]} {...props} />);
    await screen.findByText('Gain', {selector: 'h3'}, {timeout: 5000});
};

const card = title => heading(document.body, title).closest('.MuiCard-root');

const expandSection = (container, title) => {
    const header = heading(container, title).closest('.MuiBox-root');
    fireEvent.click(within(header).getByLabelText('expand row'));
};

const expandCard = title => expandSection(document.body, title);

const expandRow = (container, title) => {
    const row = within(container).getByText(title).closest('tr');
    fireEvent.click(within(row).getByLabelText('expand row'));
    return row;
};

const propertyRow = (container, name) => within(container).getByText(name, {selector: 'td'}).closest('tr');

const editValue = (container, currentValue, newValue) => {
    fireEvent.click(within(container).getByLabelText('edit value'));
    const input = within(container).getByDisplayValue(currentValue);
    fireEvent.change(input, {target: {value: newValue}});
    fireEvent.keyDown(input, {key: 'Enter', code: 'Enter'});
};

const setArguments = oid => device.commandsTo(oid, METHOD_IDS.OBJECT.SET).map(command => command.arguments);

const openGainProperties = async () => {
    await renderDeviceModel();
    expandCard('Gain');
    expandSection(card('Gain'), 'Properties');
    return card('Gain');
};

const openReceiverMonitor = async () => {
    await renderDeviceModel();
    expandCard('Receivers');
    fireEvent.click(within(card('Receivers')).getByLabelText('expand monitor'));
    return card('Receivers');
};

test('renders the device model fetched from the device', async () => {
    await renderDeviceModel();

    expect(screen.getByText('Device Model Browser')).toBeTruthy();
    expect(screen.getByText(DEVICE_URL)).toBeTruthy();
    expect(['DeviceManager', 'Receivers', 'Gain', 'Outputs'].map(title => heading(document.body, title))).toHaveLength(4);
    expect(screen.queryByText('ClassManager', {selector: 'h3'})).toBeNull();
});

test('shows the class manager when asked to', async () => {
    await renderDeviceModel({showClassManager: true});

    expect(heading(document.body, 'ClassManager')).toBeTruthy();
});

test('names the device in the app bar and the page title', async () => {
    await renderDeviceModel({deviceLabel: 'Studio A'});

    expect(screen.getByText('Device Model Browser: Studio A')).toBeTruthy();
    expect(document.title).toBe('Studio A');
});

test('shows the description, user label and properties of a member', async () => {
    const gainCard = await openGainProperties();

    expect(within(propertyRow(gainCard, 'Input gain')).getByText('Main gain')).toBeTruthy();
    expect(within(propertyRow(gainCard, 'gain')).getByText('6')).toBeTruthy();
    expect(within(propertyRow(gainCard, 'gain')).getByText('Gain in dB')).toBeTruthy();
    expect(within(propertyRow(gainCard, 'linkStatus')).getByText('AllUp')).toBeTruthy();
    expect(within(propertyRow(gainCard, 'gainMode')).getByText('Manual')).toBeTruthy();
});

test('sends a Set and shows the new value when a property is edited', async () => {
    const gainCard = await openGainProperties();

    editValue(propertyRow(gainCard, 'gain'), '6', '12');

    expect(setArguments(GAIN_OID)).toEqual([{id: {level: 3, index: 1}, value: 12}]);
    expect(await within(propertyRow(gainCard, 'gain')).findByText('12')).toBeTruthy();
});

test('shows a value the device notifies has changed', async () => {
    const gainCard = await openGainProperties();

    device.notify(GAIN_OID, {level: 3, index: 1}, 9);

    expect(await within(propertyRow(gainCard, 'gain')).findByText('9')).toBeTruthy();
});

test('edits the user label, but does not offer to save an empty one', async () => {
    await renderDeviceModel();
    expandCard('Gain');
    const descriptionRow = propertyRow(card('Gain'), 'Input gain');

    editValue(descriptionRow, 'Main gain', '');
    fireEvent.click(within(descriptionRow).getByLabelText('save value'));
    editValue(descriptionRow, 'Main gain', 'Input 1');

    expect(setArguments(GAIN_OID)).toEqual([{id: {level: 1, index: 6}, value: 'Input 1'}]);
    expect(await within(descriptionRow).findByText('Input 1')).toBeTruthy();
});

test('toggles a boolean property', async () => {
    const gainCard = await openGainProperties();
    const enabled = within(gainCard).getByLabelText('enabled');

    fireEvent.click(enabled);

    expect(setArguments(GAIN_OID)).toEqual([{id: {level: 2, index: 1}, value: false}]);
    await waitFor(() => expect(enabled.checked).toBe(false));
});

test('sends the chosen value of an enum property', async () => {
    const gainCard = await openGainProperties();

    fireEvent.mouseDown(within(propertyRow(gainCard, 'gainMode')).getByRole('combobox'));
    fireEvent.click(screen.getByText('Automatic', {selector: 'li'}));

    expect(setArguments(GAIN_OID)).toEqual([{id: {level: 3, index: 2}, value: 1}]);
    expect(await within(propertyRow(gainCard, 'gainMode')).findByText('Automatic')).toBeTruthy();
});

test('sends the whole struct when a field of a struct property is edited', async () => {
    const gainCard = await openGainProperties();

    expandSection(gainCard, 'range');
    editValue(propertyRow(gainCard, 'minimum'), '-10', '5');

    expect(setArguments(GAIN_OID)).toEqual([{id: {level: 3, index: 3}, value: {minimum: 5, maximum: 20}}]);
    expect(await within(propertyRow(gainCard, 'minimum')).findByText('5')).toBeTruthy();
});

test('sends a SetSequenceItem when an item of a sequence property is edited', async () => {
    const gainCard = await openGainProperties();

    expandRow(gainCard, 'presetNames');
    editValue(within(gainCard).getByText('Music').closest('tr'), 'Music', 'Film');

    expect(device.commandsTo(GAIN_OID, METHOD_IDS.OBJECT.SET_SEQUENCE_ITEM).map(command => command.arguments)).toEqual([
        {id: {level: 3, index: 4}, index: 1, value: 'Film'},
    ]);
    expect(await within(gainCard).findByText('Film')).toBeTruthy();
});

test('invokes methods with the parameters entered and shows the result', async () => {
    await renderDeviceModel();
    expandCard('Gain');
    expandSection(card('Gain'), 'Methods');
    const gainCard = card('Gain');

    fireEvent.click(within(within(gainCard).getByText('Reset').closest('tr')).getByText('Invoke'));
    const setGainRow = expandRow(gainCard, 'SetGain');
    editValue(propertyRow(gainCard, 'gain'), '0', '7');
    fireEvent.click(within(setGainRow).getByText('Invoke'));

    expect(device.commandsTo(GAIN_OID, {level: 3, index: 1}).map(command => command.arguments)).toEqual([{}]);
    expect(device.commandsTo(GAIN_OID, {level: 3, index: 2}).map(command => command.arguments)).toEqual([{gain: 7}]);
    await waitFor(() => expect(window.alert.mock.calls).toEqual([['OK'], ['"Gain set"']]));
});

test('shows the members of a nested block', async () => {
    await renderDeviceModel();
    expandCard('Outputs');
    expandSection(card('Outputs'), 'Child Members');

    expect(within(card('Outputs')).getAllByText('Output gain')).toHaveLength(2);
    expect(within(card('Outputs')).getAllByText('Properties', {selector: 'h3'})).toHaveLength(2);
});

test('summarises a status monitor on its collapsed block', async () => {
    await renderDeviceModel();

    expect(within(card('Receivers')).getByLabelText('Receiver 1: PartiallyHealthy')).toBeTruthy();
});

test('shows the overall and domain statuses of a status monitor', async () => {
    const receiversCard = await openReceiverMonitor();

    expect(within(receiversCard).getByLabelText('Overall status: PartiallyHealthy')).toBeTruthy();
    expect(within(receiversCard).getByText('One link is down')).toBeTruthy();
    expect(within(receiversCard).getByLabelText('Link: SomeDown')).toBeTruthy();
    expect(within(receiversCard).getByText('Link 2 has no carrier')).toBeTruthy();
    expect(within(receiversCard).getByTitle('Link transition counter').textContent).toBe('4');
    expect(within(receiversCard).getByLabelText('Connection: Healthy')).toBeTruthy();
});

test('edits the settings of a status monitor', async () => {
    const receiversCard = await openReceiverMonitor();
    fireEvent.click(within(receiversCard).getByLabelText('expand settings'));

    expect(within(receiversCard).getByText('Status reporting delay (s)')).toBeTruthy();
    const autoReset = within(receiversCard).getByLabelText('autoResetCountersAndMessages');
    fireEvent.click(autoReset);

    expect(setArguments(RECEIVER_MONITOR_OID)).toEqual([{id: {level: 4, index: 13}, value: true}]);
    await waitFor(() => expect(autoReset.checked).toBe(true));
});

test('invokes the methods of a status monitor and shows their results', async () => {
    const receiversCard = await openReceiverMonitor();
    fireEvent.click(within(receiversCard).getByLabelText('expand methods'));

    fireEvent.click(within(receiversCard).getByText('Lost packet counters'));
    expect(await within(receiversCard).findByText('Lost packets')).toBeTruthy();
    expect(within(receiversCard).getByText('Since the last reset')).toBeTruthy();

    fireEvent.click(within(receiversCard).getByText('Reset counters & messages'));
    expect(await within(receiversCard).findByText('Counters and status messages reset')).toBeTruthy();
    expect(within(receiversCard).queryByText('Lost packets')).toBeNull();
    expect(window.alert).not.toHaveBeenCalled();
});

test('shows an error when the device closes the connection', async () => {
    await renderDeviceModel();

    device.closeConnections();

    expect(await screen.findByText('Error has occurred:')).toBeTruthy();
    expect(screen.getByText('Websocket has closed unexpectedly... Please refresh or select a different node')).toBeTruthy();
});

test('shows an error when it cannot connect to the device', async () => {
    installFakeDevice({connects: false});

    render(<NCAController devices={[DEVICE_URL]} />);

    expect(await screen.findByText('Error has occurred:')).toBeTruthy();
});
