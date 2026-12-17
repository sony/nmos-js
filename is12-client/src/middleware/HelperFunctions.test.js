import {getValueHolderTypeName, isElementIdDatatype, makeDefaultValue, makeValueHolder} from './HelperFunctions';
import {NcDatatypeType} from '../global/Types';

const primitive = typeName => ({type: NcDatatypeType.NcPrimitive, typeName, enum: null, fields: null, sequenceType: false});

const field = (name, typeName) => ({name, typeName, description: `${name} field`, isNullable: false, isSequence: false, constraints: null, datatype: primitive(typeName)});

const rangeDatatype = {
    type: NcDatatypeType.NcStruct,
    typeName: 'GainRange',
    baseTypeName: 'GainRange',
    enum: null,
    fields: [field('minimum', 'NcInt32'), field('maximum', 'NcInt32')],
    sequenceType: false,
};

const propertyIdDatatype = {
    ...rangeDatatype,
    typeName: 'NcPropertyId',
    baseTypeName: 'NcElementId',
    fields: [field('level', 'NcInt16'), field('index', 'NcUint16')],
};

test('holds a primitive value with its name and description', async () => {
    const valueHolder = await makeValueHolder(6, false, primitive('NcInt32'), false, 'NcInt32', 'gain', 'Gain in dB');

    expect(valueHolder).toMatchObject({value: 6, values: undefined, valueMap: undefined, name: 'gain', description: 'Gain in dB', isReadOnly: false});
});

test('holds each item of a sequence', async () => {
    const valueHolder = await makeValueHolder(['Speech', 'Music'], true, primitive('NcString'), true, 'NcString', 'presetNames', 'Names');

    expect(valueHolder.value).toBeUndefined();
    expect(valueHolder.values.map(item => item.value)).toEqual(['Speech', 'Music']);
    expect(valueHolder.values[0].isReadOnly).toBe(true);
});

test('holds each field of a struct by name', async () => {
    const valueHolder = await makeValueHolder({minimum: -10, maximum: 20}, false, rangeDatatype, false, 'GainRange', 'range', 'Allowed range');

    expect(valueHolder.valueMap.minimum).toMatchObject({value: -10, name: 'minimum', description: 'minimum field'});
    expect(valueHolder.valueMap.maximum.value).toBe(20);
});

test('names a struct in a sequence from its role when it has no name of its own', async () => {
    const valueHolder = await makeValueHolder({role: 'Gain', minimum: 0, maximum: 1}, false, rangeDatatype, true, 'GainRange', undefined, undefined);

    expect(valueHolder.name).toBe('Gain');
});

test('starts the level and index of an ID at 1 and other numbers at 0', async () => {
    const propertyId = await makeValueHolder(null, false, propertyIdDatatype, false, 'NcPropertyId', 'id', 'Property', true);
    const range = await makeValueHolder(null, false, rangeDatatype, false, 'GainRange', 'range', 'Range', true);

    expect(propertyId.valueMap.level.value).toBe(1);
    expect(propertyId.valueMap.index.value).toBe(1);
    expect(range.valueMap.minimum.value).toBe(0);
});

test('holds a value of an unknown datatype with its type name', async () => {
    const valueHolder = await makeValueHolder('anything', false, undefined, false, 'NcAny', 'value', 'Any value');

    expect(valueHolder).toMatchObject({value: 'anything', datatype: undefined, typeName: 'NcAny'});
    expect(getValueHolderTypeName(valueHolder)).toBe('NcAny');
    expect(getValueHolderTypeName({})).toBe('NcString');
});

test('gives each primitive type a default value', () => {
    expect(makeDefaultValue('NcUint16')).toBe(0);
    expect(makeDefaultValue('NcFloat64')).toBe(0);
    expect(makeDefaultValue('NcBoolean')).toBe(false);
    expect(makeDefaultValue('NcString')).toBe('');
    expect(makeDefaultValue(undefined)).toBe('');
});

test('recognises datatypes derived from NcElementId as IDs', () => {
    expect(isElementIdDatatype(propertyIdDatatype)).toBe(true);
    expect(isElementIdDatatype(rangeDatatype)).toBe(false);
    expect(isElementIdDatatype(primitive('NcInt32'))).toBe(false);
    expect(isElementIdDatatype(undefined)).toBe(false);
});
