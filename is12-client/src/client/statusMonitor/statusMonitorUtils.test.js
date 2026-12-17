import {
    buildStatusMonitorViewModel,
    formatDomainLabel,
    getEnumLabel,
    getMonitorDisplayName,
    getNonStatusMonitorChildNodes,
    getOverallStatusPresentation,
    getStatusMonitorMethods,
    getStatusMonitorNodes,
    getTrafficLightColor,
    isStatusMonitor,
    parseCounterMethodResult,
    subtreeContainsStatusMonitor,
} from './statusMonitorUtils';
import {NcDatatypeType} from '../../global/Types';

const statusDatatype = {
    type: NcDatatypeType.NcEnum,
    typeName: 'NcOverallStatus',
    enum: [{name: 'Inactive', value: 0}, {name: 'Healthy', value: 1}, {name: 'PartiallyHealthy', value: 2}, {name: 'Unhealthy', value: 3}],
};

const status = (name, value) => ({name, value, datatype: statusDatatype, isReadOnly: true});
const text = (name, value, isReadOnly = true) => ({name, value, datatype: {type: NcDatatypeType.NcPrimitive, typeName: 'NcString'}, isReadOnly});
const counter = (name, value) => ({name, value, datatype: {type: NcDatatypeType.NcPrimitive, typeName: 'NcUint64'}, isReadOnly: true});

const node = (name, classId, {childNodes = [], valueHolderMap = {}, methods = {}, userLabel = 'none'} = {}) => ({
    name, classId, childNodes, valueHolderMap, methods, userLabel,
});

const receiverMonitor = node('ReceiverMonitor', [1, 2, 2, 1], {
    userLabel: 'Receiver 1',
    valueHolderMap: {
        '1.6': text('userLabel', 'Receiver 1', false),
        '3.1': status('overallStatus', 2),
        '3.2': text('overallStatusMessage', 'One link is down'),
        '3.3': counter('statusReportingDelay', 5),
        '4.11': status('streamStatus', 1),
        '4.1': status('linkStatus', 2),
        '4.2': text('linkStatusMessage', 'Link 2 has no carrier'),
        '4.3': counter('linkStatusTransitionCounter', 4),
        '4.4': status('connectionStatus', 1),
        '5.1': status('vendorStatus', 1),
    },
    methods: {
        '4.3': {Descriptor: {name: 'ResetCountersAndMessages', description: 'Resets'}},
        '4.1': {Descriptor: {name: 'GetLostPacketCounters', description: 'Lost'}},
        '5.1': {Descriptor: {name: 'VendorMethod', description: 'Vendor'}},
    },
});

test('recognises status monitors and their subclasses by class ID', () => {
    expect(isStatusMonitor([1, 2, 2])).toBe(true);
    expect(isStatusMonitor([1, 2, 2, 1, 5])).toBe(true);
    expect(isStatusMonitor([1, 2, 0, 1])).toBe(false);
    expect(isStatusMonitor([1, 2])).toBe(false);
    expect(isStatusMonitor(undefined)).toBe(false);
});

test('finds the status monitors in a subtree', () => {
    const otherWorker = node('Gain', [1, 2, 0, 1], {valueHolderMap: {'3.1': counter('gain', 6)}});
    const monitorsOnly = node('Receivers', [1, 1], {childNodes: [receiverMonitor]});
    const root = node('Outputs', [1, 1], {childNodes: [otherWorker, monitorsOnly]});

    expect(subtreeContainsStatusMonitor(root)).toBe(true);
    expect(subtreeContainsStatusMonitor(otherWorker)).toBe(false);
    expect(getStatusMonitorNodes(root)).toEqual([receiverMonitor]);
    expect(getNonStatusMonitorChildNodes(root)).toEqual([otherWorker]);
});

test('names a monitor by its user label, falling back to its role', () => {
    expect(getMonitorDisplayName(receiverMonitor)).toBe('Receiver 1');
    expect(getMonitorDisplayName(node('ReceiverMonitor', [1, 2, 2, 1]))).toBe('ReceiverMonitor');
});

test('shows each status as a traffic light colour', () => {
    expect(['Healthy', 'AllUp'].map(getTrafficLightColor)).toEqual(['green', 'green']);
    expect(['PartiallyHealthy', 'SomeDown'].map(getTrafficLightColor)).toEqual(['amber', 'amber']);
    expect(['Unhealthy', 'AllDown'].map(getTrafficLightColor)).toEqual(['red', 'red']);
    expect(['Inactive', 'NotUsed'].map(getTrafficLightColor)).toEqual(['neutral', 'neutral']);
    expect(getTrafficLightColor('Unknown')).toBe('unknown');
});

test('labels enum values by name', () => {
    expect(getEnumLabel(status('overallStatus', 3))).toBe('Unhealthy');
    expect(getEnumLabel(status('overallStatus', 7))).toBe('7');
    expect(getEnumLabel(counter('count', 4))).toBe('4');
    expect(getEnumLabel(status('overallStatus', null))).toBe('Unknown');
});

test('presents the overall status with its colour and message', () => {
    expect(getOverallStatusPresentation(buildStatusMonitorViewModel(receiverMonitor))).toEqual({
        label: 'PartiallyHealthy', color: 'amber', message: 'One link is down',
    });
    expect(getOverallStatusPresentation(buildStatusMonitorViewModel(node('Monitor', [1, 2, 2])))).toEqual({
        label: 'Unknown', color: 'unknown', message: null,
    });
});

test('orders the domains of a known monitor class, with unknown domains last in name order', () => {
    const viewModel = buildStatusMonitorViewModel(receiverMonitor);

    expect(viewModel.domains.map(domain => domain.label)).toEqual(['Link', 'Connection', 'Stream', 'Vendor']);
    expect(viewModel.domains[0].messageHolder.value).toBe('Link 2 has no carrier');
    expect(viewModel.domains[0].counterHolder.value).toBe(4);
});

test('lists the monitor settings in a fixed order', () => {
    const viewModel = buildStatusMonitorViewModel(receiverMonitor);

    expect(viewModel.settingsProperties.map(setting => [setting.propKey, setting.label])).toEqual([
        ['1.6', 'User label'],
        ['3.3', 'Status reporting delay (s)'],
    ]);
});

test('formats domain keys as words', () => {
    expect(formatDomainLabel('externalSynchronization')).toBe('External Synchronization');
});

test('lists only the status monitor methods, in a fixed order', () => {
    expect(getStatusMonitorMethods(receiverMonitor).map(({descriptor, methodId}) => [descriptor.name, methodId])).toEqual([
        ['GetLostPacketCounters', {level: 4, index: 1}],
        ['ResetCountersAndMessages', {level: 4, index: 3}],
    ]);
    expect(getStatusMonitorMethods({methods: null})).toEqual([]);
});

test('reads counters from a single counter or a list in either case', () => {
    expect(parseCounterMethodResult([{name: 'Lost', value: 3, description: 'Packets'}, {Name: 'Late', Value: 1}, {}])).toEqual([
        {name: 'Lost', value: 3, description: 'Packets'},
        {name: 'Late', value: 1, description: undefined},
        {name: 'Counter 3', value: 0, description: undefined},
    ]);
    expect(parseCounterMethodResult({name: 'Lost', value: 3})).toEqual([{name: 'Lost', value: 3, description: undefined}]);
    expect(parseCounterMethodResult(null)).toEqual([]);
});
