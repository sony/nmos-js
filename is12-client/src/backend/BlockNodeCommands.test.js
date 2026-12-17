import {NCAConnection} from './ConnectionHandler';
import {getBlockProps, getDatatypes, getFormattedBlockNodes, getRootBlock} from './BlockNodeCommands';
import {NcDatatypeType} from '../global/Types';
import {DEVICE_URL, installFakeDevice} from '../testUtils';

let connection;

beforeEach(async () => {
    installFakeDevice();
    connection = new NCAConnection(DEVICE_URL);
    await connection.startWS();
});

test('lists the oids of the root block members in order', async () => {
    expect(await getRootBlock(connection)).toEqual([3, 4, 10, 20, 30]);
});

test('finds the members of nested blocks, leaving out managers other than the device manager', async () => {
    const nodes = await getFormattedBlockNodes(connection, false, true);

    expect(Object.keys(nodes)).toEqual(['4', '10', '11', '20', '30', '31']);
    expect(nodes[10].children).toEqual([11]);
    expect(nodes[31]).toMatchObject({role: 'OutputGain', owner: 30, classId: [1, 2, 0, 1]});
});

test('keeps the class manager when managers are not filtered', async () => {
    const nodes = await getFormattedBlockNodes(connection, false, false);

    expect(nodes[3]).toMatchObject({role: 'ClassManager'});
});

test('resolves enums, inherited struct fields and typedefs from the class manager', async () => {
    const datatypes = await getDatatypes(connection);

    expect(datatypes.GainMode).toMatchObject({
        type: NcDatatypeType.NcEnum,
        enum: [{name: 'Manual', value: 0, description: ''}, {name: 'Automatic', value: 1, description: ''}],
    });
    expect(datatypes.NcPropertyId).toMatchObject({type: NcDatatypeType.NcStruct, baseTypeName: 'NcElementId'});
    expect(datatypes.NcPropertyId.fields.map(field => [field.name, field.datatype.typeName])).toEqual([
        ['level', 'NcInt16'],
        ['index', 'NcUint16'],
    ]);
    expect(datatypes.NcUri).toMatchObject({type: NcDatatypeType.NcPrimitive, typeName: 'NcString'});
});

test('lists the properties of an object, leaving out the common ones other than the user label', async () => {
    const datatypes = await getDatatypes(connection);
    const nodes = await getFormattedBlockNodes(connection, false, true);

    const properties = await getBlockProps(connection, datatypes, nodes[20]);

    expect(Object.keys(properties)).toEqual(['1.6', '2.1', '3.1', '3.2', '3.3', '3.4', '3.5', '3.6']);
    expect(properties['3.2']).toMatchObject({name: 'gainMode', isReadOnly: false, datatype: datatypes.GainMode});
    expect(properties['3.4']).toMatchObject({name: 'presetNames', isSequence: true});
});
