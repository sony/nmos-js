import {METHOD_IDS, MSGTYPES} from './global/IS12CommandTemplates';
import {NcDatatypeType, NcMethodStatus} from './global/Types';

export const DEVICE_URL = 'ws://127.0.0.1:7002/x-nmos/ncp/v1.0';

export const GAIN_OID = 20;
export const RECEIVER_MONITOR_OID = 11;

const CLASS_MANAGER_OID = 3;

const primitive = name => ({name, type: NcDatatypeType.NcPrimitive, description: '', constraints: null});

const enumeration = (name, itemNames) => ({
    name,
    type: NcDatatypeType.NcEnum,
    description: '',
    constraints: null,
    items: Object.entries(itemNames).map(([value, itemName]) => ({name: itemName, value: Number(value), description: ''})),
});

const field = (name, typeName, description) => ({
    name, typeName, description, isNullable: false, isSequence: false, constraints: null,
});

const datatypeDescriptors = [
    ...['NcBoolean', 'NcInt16', 'NcInt32', 'NcUint16', 'NcUint32', 'NcUint64', 'NcString'].map(primitive),
    {name: 'NcUri', type: NcDatatypeType.NcTypeDef, description: '', constraints: null, parentType: 'NcString', isSequence: false},
    enumeration('NcOverallStatus', {0: 'Inactive', 1: 'Healthy', 2: 'PartiallyHealthy', 3: 'Unhealthy'}),
    enumeration('NcLinkStatus', {1: 'AllUp', 2: 'SomeDown', 3: 'AllDown'}),
    enumeration('GainMode', {0: 'Manual', 1: 'Automatic'}),
    {name: 'NcElementId', type: NcDatatypeType.NcStruct, description: '', constraints: null, parentType: null, fields: [
        field('level', 'NcInt16', 'Level of the element'),
        field('index', 'NcUint16', 'Index of the element'),
    ]},
    {name: 'NcPropertyId', type: NcDatatypeType.NcStruct, description: '', constraints: null, parentType: 'NcElementId', fields: []},
    {name: 'GainRange', type: NcDatatypeType.NcStruct, description: '', constraints: null, parentType: null, fields: [
        field('minimum', 'NcInt32', 'Lowest gain'),
        field('maximum', 'NcInt32', 'Highest gain'),
    ]},
];

const property = (level, index, name, typeName, description, {isReadOnly = false, isSequence = false} = {}) => ({
    id: {level, index}, name, typeName, description, isReadOnly, isSequence,
    isNullable: false, isDeprecated: false, persistent: false, constraints: null,
});

const method = (level, index, name, description, parameters = []) => ({
    id: {level, index}, name, description, resultDatatype: 'NcMethodResult', isDeprecated: false,
    parameters: parameters.map(([parameterName, typeName, parameterDescription]) => ({
        name: parameterName, typeName, description: parameterDescription, isNullable: false, isSequence: false, constraints: null,
    })),
});

const objectProperties = [
    property(1, 1, 'classId', 'NcClassId', 'Class identity', {isReadOnly: true}),
    property(1, 6, 'userLabel', 'NcString', 'User label'),
];

const classDescriptors = {
    '1.1': {description: 'Block', events: [], methods: [], properties: [
        ...objectProperties,
        property(2, 1, 'enabled', 'NcBoolean', 'Whether the block is enabled', {isReadOnly: true}),
    ]},
    '1.3.1': {description: 'Device manager', events: [], methods: [], properties: [
        ...objectProperties,
        property(3, 1, 'ncVersion', 'NcString', 'Version of the control framework', {isReadOnly: true}),
        property(3, 4, 'serialNumber', 'NcString', 'Serial number', {isReadOnly: true}),
        property(3, 7, 'manualUri', 'NcUri', 'Manual URI', {isReadOnly: true}),
    ]},
    '1.3.2': {description: 'Class manager', events: [], methods: [], properties: objectProperties},
    '1.2.0.1': {description: 'Gain control', events: [], properties: [
        ...objectProperties,
        property(2, 1, 'enabled', 'NcBoolean', 'Whether gain is applied'),
        property(3, 1, 'gain', 'NcInt32', 'Gain in dB'),
        property(3, 2, 'gainMode', 'GainMode', 'How the gain is chosen'),
        property(3, 3, 'range', 'GainRange', 'Allowed gain range'),
        property(3, 4, 'presetNames', 'NcString', 'Names of the presets', {isSequence: true}),
        property(3, 5, 'linkStatus', 'NcLinkStatus', 'Status of the links', {isReadOnly: true}),
        property(3, 6, 'clipping', 'NcBoolean', 'Whether the signal is clipping', {isReadOnly: true}),
    ], methods: [
        method(3, 1, 'Reset', 'Resets the gain'),
        method(3, 2, 'SetGain', 'Sets the gain', [['gain', 'NcInt32', 'Gain in dB']]),
    ]},
    '1.2.2.1': {description: 'Receiver monitor', events: [], properties: [
        ...objectProperties,
        property(3, 1, 'overallStatus', 'NcOverallStatus', 'Overall status', {isReadOnly: true}),
        property(3, 2, 'overallStatusMessage', 'NcString', 'Overall status message', {isReadOnly: true}),
        property(3, 3, 'statusReportingDelay', 'NcUint32', 'Status reporting delay'),
        property(4, 1, 'linkStatus', 'NcLinkStatus', 'Link status', {isReadOnly: true}),
        property(4, 2, 'linkStatusMessage', 'NcString', 'Link status message', {isReadOnly: true}),
        property(4, 3, 'linkStatusTransitionCounter', 'NcUint64', 'Link status transition counter', {isReadOnly: true}),
        property(4, 4, 'connectionStatus', 'NcOverallStatus', 'Connection status', {isReadOnly: true}),
        property(4, 5, 'connectionStatusMessage', 'NcString', 'Connection status message', {isReadOnly: true}),
        property(4, 6, 'connectionStatusTransitionCounter', 'NcUint64', 'Connection status transition counter', {isReadOnly: true}),
        property(4, 14, 'autoResetCountersAndMessages', 'NcBoolean', 'Auto reset counters and messages'),
    ], methods: [
        method(4, 1, 'GetLostPacketCounters', 'Gets the lost packet counters'),
        method(4, 2, 'GetLatePacketCounters', 'Gets the late packet counters'),
        method(4, 3, 'ResetCountersAndMessages', 'Resets the counters and messages'),
    ]},
};

const member = (oid, owner, role, classId, description, userLabel = '') => ({
    oid, owner, role, classId, description, userLabel, constantOid: true, constraints: null,
});

const membersByBlock = {
    1: [
        member(CLASS_MANAGER_OID, 1, 'ClassManager', [1, 3, 2], 'Class manager'),
        member(4, 1, 'DeviceManager', [1, 3, 1], 'Device manager', 'Test device'),
        member(10, 1, 'Receivers', [1, 1], 'Receivers block'),
        member(GAIN_OID, 1, 'Gain', [1, 2, 0, 1], 'Input gain', 'Main gain'),
        member(30, 1, 'Outputs', [1, 1], 'Outputs block'),
    ],
    10: [member(RECEIVER_MONITOR_OID, 10, 'ReceiverMonitor', [1, 2, 2, 1], 'Monitors receiver 1', 'Receiver 1')],
    30: [member(31, 30, 'OutputGain', [1, 2, 0, 1], 'Output gain', 'Output gain')],
};

const gainValues = {'2.1': true, '3.1': 6, '3.2': 0, '3.3': {minimum: -10, maximum: 20}, '3.4': ['Speech', 'Music'], '3.5': 1, '3.6': false};

const objectValues = {
    1: {'1.6': 'Root'},
    [CLASS_MANAGER_OID]: {'1.6': '', '3.2': datatypeDescriptors},
    4: {'1.6': 'Test device', '3.1': 'v1.0', '3.4': 'SN-0001', '3.7': 'http://example.com/manual'},
    10: {'1.6': '', '2.1': true},
    [RECEIVER_MONITOR_OID]: {
        '1.6': 'Receiver 1', '3.1': 2, '3.2': 'One link is down', '3.3': 5,
        '4.1': 2, '4.2': 'Link 2 has no carrier', '4.3': 4,
        '4.4': 1, '4.5': '', '4.6': 0, '4.14': false,
    },
    [GAIN_OID]: {'1.6': 'Main gain', ...gainValues},
    30: {'1.6': '', '2.1': true},
    31: {'1.6': 'Output gain', ...gainValues},
};

const methodResults = {
    [`${GAIN_OID}.3.1`]: {status: NcMethodStatus.OK},
    [`${GAIN_OID}.3.2`]: {status: NcMethodStatus.OK, value: 'Gain set'},
    [`${RECEIVER_MONITOR_OID}.4.1`]: {status: NcMethodStatus.OK, value: [{name: 'Lost packets', value: 3, description: 'Since the last reset'}]},
    [`${RECEIVER_MONITOR_OID}.4.2`]: {status: NcMethodStatus.OK, value: [{name: 'Late packets', value: 0}]},
    [`${RECEIVER_MONITOR_OID}.4.3`]: {status: NcMethodStatus.OK},
};

const elementKey = ({level, index}) => `${level}.${index}`;

const copy = value => JSON.parse(JSON.stringify(value));

// a device that answers the IS-12 messages the client sends, as the Device
// Control Mock does, and keeps every command it receives so tests can assert
// on them; a successful Set is followed by a property changed notification
class FakeDevice {
    constructor() {
        this.values = copy(objectValues);
        this.methodResults = copy(methodResults);
        this.receivedMessages = [];
        this.sockets = [];
    }

    get commands() {
        return this.receivedMessages
            .filter(message => message.messageType === MSGTYPES.Command)
            .flatMap(message => message.commands);
    }

    commandsTo(oid, methodId) {
        return this.commands.filter(command => command.oid === oid && elementKey(command.methodId) === elementKey(methodId));
    }

    receive(socket, message) {
        this.receivedMessages.push(message);
        if (message.messageType === MSGTYPES.Subscription) {
            socket.reply({messageType: MSGTYPES.SubscriptionResponse, subscriptions: message.subscriptions});
            return;
        }
        const responses = message.commands.map(command => ({handle: command.handle, result: this.execute(command)}));
        socket.reply({messageType: MSGTYPES.CommandResponse, responses});
        message.commands.forEach((command, commandIndex) => {
            const succeeded = responses[commandIndex].result.status === NcMethodStatus.OK;
            if (succeeded && elementKey(command.methodId) === elementKey(METHOD_IDS.OBJECT.SET)) {
                this.notify(command.oid, command.arguments.id, command.arguments.value);
            }
            if (succeeded && elementKey(command.methodId) === elementKey(METHOD_IDS.OBJECT.SET_SEQUENCE_ITEM)) {
                this.notify(command.oid, command.arguments.id, command.arguments.value, command.arguments.index);
            }
        });
    }

    execute({oid, methodId, arguments: methodArguments}) {
        const propertyValues = this.values[oid];
        if (propertyValues === undefined) {
            return {status: NcMethodStatus.BadOid, errorMessage: `No object ${oid}`};
        }
        const methodKey = elementKey(methodId);
        if (methodKey === elementKey(METHOD_IDS.OBJECT.GET)) {
            const propertyKey = elementKey(methodArguments.id);
            return propertyKey in propertyValues
                ? {status: NcMethodStatus.OK, value: propertyValues[propertyKey]}
                : {status: NcMethodStatus.PropertyNotImplemented, errorMessage: `No property ${propertyKey}`};
        }
        if (methodKey === elementKey(METHOD_IDS.OBJECT.SET)) {
            propertyValues[elementKey(methodArguments.id)] = methodArguments.value;
            return {status: NcMethodStatus.OK};
        }
        if (methodKey === elementKey(METHOD_IDS.OBJECT.SET_SEQUENCE_ITEM)) {
            propertyValues[elementKey(methodArguments.id)][methodArguments.index] = methodArguments.value;
            return {status: NcMethodStatus.OK};
        }
        // the methods of blocks and the class manager share IDs with those of other classes
        if (oid in membersByBlock && methodKey === elementKey(METHOD_IDS.BLOCK.GET_MEMBERS_DESCRIPTORS)) {
            return {status: NcMethodStatus.OK, value: membersByBlock[oid]};
        }
        if (oid === CLASS_MANAGER_OID && methodKey === elementKey(METHOD_IDS.CLASS_MANAGER.GET_CONTROL_CLASS)) {
            return {status: NcMethodStatus.OK, value: classDescriptors[methodArguments.classId.join('.')]};
        }
        return this.methodResults[`${oid}.${methodKey}`]
            ?? {status: NcMethodStatus.MethodNotImplemented, errorMessage: 'Method not implemented'};
    }

    notify(oid, propertyId, value, sequenceItemIndex = null) {
        const notification = {
            oid,
            eventId: {level: 1, index: 1},
            eventData: {propertyId, changeType: sequenceItemIndex === null ? 0 : 2, value, sequenceItemIndex},
        };
        this.sockets.forEach(socket => socket.reply({messageType: MSGTYPES.Notification, notifications: [notification]}));
    }

    closeConnections() {
        this.sockets.forEach(socket => socket.close());
    }
}

// replaces the browser WebSocket with one connected to a new fake device;
// the socket opens, or fails to, on the next tick, as a browser's does
export const installFakeDevice = ({connects = true} = {}) => {
    const device = new FakeDevice();

    class FakeDeviceSocket {
        constructor(url) {
            this.url = url;
            this.readyState = FakeDeviceSocket.CONNECTING;
            device.sockets.push(this);
            setTimeout(() => {
                if (this.readyState !== FakeDeviceSocket.CONNECTING) return;
                if (connects) {
                    this.readyState = FakeDeviceSocket.OPEN;
                    this.onopen();
                } else {
                    this.onerror(new Event('error'));
                }
            });
        }

        send(data) {
            device.receive(this, JSON.parse(data));
        }

        reply(message) {
            setTimeout(() => {
                if (this.readyState === FakeDeviceSocket.OPEN) this.onmessage({data: JSON.stringify(message)});
            });
        }

        close() {
            if (this.readyState === FakeDeviceSocket.CLOSED) return;
            this.readyState = FakeDeviceSocket.CLOSED;
            setTimeout(() => this.onclose?.());
        }
    }
    ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach((state, value) => {
        FakeDeviceSocket[state] = value;
        FakeDeviceSocket.prototype[state] = value;
    });

    window.WebSocket = FakeDeviceSocket;
    return device;
};
