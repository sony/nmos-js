import { Tooltip, Typography } from '@mui/material';
import { useRecordContext } from 'react-admin';
import { get, map } from 'lodash';
import HintTypography from './HintTypography';
import labelize from './labelize';
import { FRIENDLY_PARAMETERS, useJSONSetting } from '../settings';
import { parseTransportUrn } from '../transportUrn';

// const SOME_PARAMETER_REGISTER = {
//    'urn:x-vendor:foo:bar': {
//        label: 'Foo Bar',
//        versions: ['v1.0', 'v1.1'], // optional
//    },
// };

export const unversionedParameter = param => param.split('/')[0];
export const parameterVersion = param => param.split('/')[1];

export const parameterAutocompleteProps = register => ({
    freeSolo: true,
    options: [].concat.apply(
        [],
        map(register, (info, unversioned) =>
            map(
                get(info, 'versions') || [''],
                version => unversioned + (version ? '/' + version : '')
            )
        )
    ),
    // the option is the list item Autocomplete's props go on, which select it
    renderOption: ({ key, ...props }, option) => {
        const unversioned = unversionedParameter(option);
        const version = parameterVersion(option);
        const info = get(register, unversioned);
        return (
            <li key={key} {...props}>
                {info
                    ? info.label + (version ? ' ' + version : '')
                    : unversioned + (version ? '/' + version : '')}
            </li>
        );
    },
});

// the register's label or the URN itself, for somewhere a Parameter and its
// own tooltip don't fit, like inside another tooltip
export const parameterLabel = (register, value, friendly) => {
    if (!value) return '';
    const unversioned = unversionedParameter(value);
    const version = parameterVersion(value);
    const info = get(register, unversioned);
    // a register entry ending with ':' is a namespace which must be followed
    // by a user-assigned name, e.g. 'urn:x-nmos:tag:user:favourite-colour'
    const lastColon = unversioned.lastIndexOf(':');
    const name = unversioned.substring(lastColon + 1);
    const namespace =
        info || !name
            ? undefined
            : get(register, unversioned.substring(0, lastColon + 1));
    if (friendly && (info || namespace)) {
        const label = info
            ? info.label
            : namespace.label + ' ' + labelize(name);
        return label + (version ? ' ' + version : '');
    }
    return unversioned + (version ? '/' + version : '');
};

export const Parameter = ({ register, value, name }) => {
    const [friendlyFirst] = useJSONSetting(FRIENDLY_PARAMETERS, false);
    if (!value) return null;
    const unversioned = unversionedParameter(value);
    const friendly = parameterLabel(register, value, true);
    const unfriendly = parameterLabel(register, value, false);
    if (friendly !== unfriendly) {
        return (
            <div key={unversioned} name={name}>
                <Tooltip
                    title={friendlyFirst ? unfriendly : friendly}
                    placement="right"
                    arrow
                >
                    <HintTypography variant="body2">
                        {friendlyFirst ? friendly : unfriendly}
                    </HintTypography>
                </Tooltip>
            </div>
        );
    } else {
        return (
            <Typography key={unversioned} variant="body2" name={name}>
                {unfriendly}
            </Typography>
        );
    }
};

export const ParameterField = props => {
    const record = useRecordContext(props);
    return (
        <Parameter
            register={props.register}
            value={get(record, props.source)}
            name={props.name}
        />
    );
};

// Device Types in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/device-types
export const DEVICE_TYPES = {
    'urn:x-nmos:device:generic': {
        label: 'Generic Device',
    },
    'urn:x-nmos:device:pipeline': {
        label: 'Pipeline Device',
    },
};

// Device Control Types in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/device-control-types
export const CONTROL_TYPES = {
    // IS-05
    'urn:x-nmos:control:sr-ctrl': {
        label: 'Connection API',
        versions: ['v1.2', 'v1.1', 'v1.0'],
    },
    // IS-07
    'urn:x-nmos:control:events': {
        label: 'Events API',
        versions: ['v1.0'],
    },
    // IS-08
    'urn:x-nmos:control:cm-ctrl': {
        label: 'Channel Mapping API',
        versions: ['v1.0'],
    },
    // IS-12
    'urn:x-nmos:control:ncp': {
        label: 'Control Protocol',
        versions: ['v1.0'],
    },
    // IS-14
    'urn:x-nmos:control:configuration': {
        label: 'Configuration API',
        versions: ['v1.0'],
    },
    // Manifest Base
    'urn:x-nmos:control:manifest-base': {
        label: 'Manifest Base',
        versions: ['v1.0'],
    },
};

// Node Service Types in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/node-service-types
export const SERVICE_TYPES = {
    // IS-13
    'urn:x-nmos:service:annotation': {
        label: 'Annotation API',
        versions: ['v1.0'],
    },
};

// Formats in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/formats
export const FORMATS = {
    'urn:x-nmos:format:video': {
        label: 'Video',
    },
    'urn:x-nmos:format:audio': {
        label: 'Audio',
    },
    'urn:x-nmos:format:data': {
        label: 'Data',
    },
    'urn:x-nmos:format:mux': {
        label: 'Multiplexed',
    },
};

// Tags in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/tags
export const TAGS = {
    'urn:x-nmos:tag:grouphint': {
        label: 'Group Hint',
        versions: ['v1.0'],
    },
    // IS-13 requires tags in the user namespace to be writable
    'urn:x-nmos:tag:user:': {
        label: 'User-Assigned Tag',
    },
    // Work-in-progress BCP-002-02 Asset Distinguishing Information
    // See https://specs.amwa.tv/bcp-002-02/
    'urn:x-nmos:tag:asset:manufacturer': {
        label: 'Manufacturer',
        versions: ['v1.0'],
    },
    'urn:x-nmos:tag:asset:product': {
        label: 'Product Name',
        versions: ['v1.0'],
    },
    'urn:x-nmos:tag:asset:instance-id': {
        label: 'Instance Identifier',
        versions: ['v1.0'],
    },
    'urn:x-nmos:tag:asset:function': {
        label: 'Function',
        versions: ['v1.0'],
    },
};

// Transports in the NMOS Parameter Registers
// see https://github.com/AMWA-TV/nmos-parameter-registers/tree/master/transports
// oneToOne on an entry copies each parameter name present on both the
// Sender's active transport_params and the Receiver's staged transport_params.
// An explicit mapping for that transport takes precedence.
// transportFileType is the default media type for a transport that uses a file.
// A registered transport without it does not use one.
// These helpers read the URN base, so rtp.mcast uses the rtp entry.
export const TRANSPORTS = {
    'urn:x-nmos:transport:rtp': {
        label: 'RTP',
        transportFileType: 'application/sdp',
    },
    'urn:x-nmos:transport:rtp.mcast': {
        label: 'RTP Multicast',
    },
    'urn:x-nmos:transport:rtp.ucast': {
        label: 'RTP Unicast',
    },
    'urn:x-nmos:transport:dash': {
        label: 'DASH',
    },
    'urn:x-nmos:transport:mqtt': {
        label: 'MQTT',
    },
    'urn:x-nmos:transport:websocket': {
        label: 'WebSocket',
    },
    'urn:x-nmos:transport:mxl': {
        label: 'MXL',
    },
};

const transportEntry = transport =>
    get(TRANSPORTS, [get(parseTransportUrn(transport), 'base')]);

export const transportIsOneToOne = transport =>
    Boolean(get(transportEntry(transport), 'oneToOne'));

// The default media type, when this transport uses a transport file.
export const transportFileType = transport => {
    const type = get(transportEntry(transport), 'transportFileType');
    return typeof type === 'string' && type !== '' ? type : undefined;
};

export const transportUsesTransportFile = transport =>
    transportFileType(transport) !== undefined;

// Registered, and it does not use a transport file.
// An unrecognised transport is not in this set.
export const transportOmitsTransportFile = transport =>
    Boolean(transportEntry(transport)) &&
    !transportUsesTransportFile(transport);
