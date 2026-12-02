import { createContext, useContext, useEffect, useState } from 'react';
import { get, isEqual } from 'lodash';
import CONFIG from './config.json';

export const LOGGING_API = 'Logging API';
export const QUERY_API = 'Query API';
export const DNSSD_API = 'DNS-SD API';
export const AUTH_API = 'Authorization API';
export const USE_AUTH = 'Auth Enabled';

export const USE_RQL = 'RQL';
export const PAGING_LIMIT = 'Paging Limit';

export const FRIENDLY_PARAMETERS = 'Friendly Parameters';

export const CLIENT_ID = 'Client ID';

export const IS12_BROWSER = 'IS-12 Browser';

export const SDPOKER = 'SDPoker';

export const BRIDGE_API = 'NMOS Bridge API';
export const BRIDGE_MODE = 'NMOS Bridge Mode';
// NMOS Bridge modes
export const BRIDGE_DISABLED = 'disabled';
export const BRIDGE_AUTO = 'auto';
export const BRIDGE_FORCED = 'forced';

export const disabledSetting = name => get(CONFIG, `${name}.disabled`);
export const hiddenSetting = name => get(CONFIG, `${name}.hidden`);

export const concatUrl = (url, path) => {
    return (
        url + (url.endsWith('/') && path.startsWith('/') ? path.slice(1) : path)
    );
};

export const defaultUrl = api => {
    const configUrl = get(CONFIG, `${api}.value`);
    if (configUrl) {
        return configUrl;
    }
    let baseUrl = window.location.protocol + '//' + window.location.host;
    switch (api) {
        case LOGGING_API:
            return baseUrl + '/log/v1.0';
        case QUERY_API:
            return baseUrl + '/x-nmos/query/v1.3';
        case BRIDGE_API:
            return baseUrl + '/x-nmos-bridge/v1.0';
        case DNSSD_API:
            return baseUrl + '/x-dns-sd/v1.1';
        case AUTH_API:
            return baseUrl + '/.well-known/oauth-authorization-server';
        case IS12_BROWSER:
            return get(CONFIG, `${IS12_BROWSER}.value`) || '';
        case SDPOKER:
            // An empty value removes the Validate button
            return get(
                CONFIG,
                `${SDPOKER}.value`,
                'https://amwa-tv.github.io/sdpoker/'
            );
        default:
            // not expected to be used
            return '';
    }
};

export const apiUrl = api => {
    if (disabledSetting(api)) {
        return defaultUrl(api);
    }
    return window.localStorage.getItem(api) || defaultUrl(api);
};
// The Settings page shows the default of an unchanged setting in its helper text
const changedApiUrl = api => {
    if (disabledSetting(api)) {
        return defaultUrl(api);
    }
    return window.localStorage.getItem(api) || '';
};
// deprecated, see useSettingsContext()
export const setApiUrl = (api, url) => {
    if (disabledSetting(api)) {
        console.error(`Configuration does not allow ${api} to be changed`);
        return;
    }
    if (url && url !== defaultUrl(api)) {
        window.localStorage.setItem(api, url);
    } else {
        window.localStorage.removeItem(api);
    }
};

// NMOS Bridge Device collection (`/devices/{id}/{api}/{version}`) for
// deployments where the browser cannot reach Device control hrefs
export const deviceBridgeUrl = (deviceId, api, version) =>
    concatUrl(apiUrl(BRIDGE_API), `/devices/${deviceId}/${api}/${version}`);

// NMOS Bridge Node collection (`/nodes/{id}/{api}/{version}`)
export const nodeBridgeUrl = (nodeId, api, version) =>
    concatUrl(apiUrl(BRIDGE_API), `/nodes/${nodeId}/${api}/${version}`);

// version, e.g. 'v1.3', is always the last path component
export const apiVersion = api => apiUrl(api).match(/([^/]+)\/?$/g)[0];

export const queryVersion = () => apiVersion(QUERY_API);

export const is12BrowserUrl = () => apiUrl(IS12_BROWSER);

export const buildIs12BrowserLaunchUrl = (ncpWebSocketHref, deviceLabel) => {
    const base = is12BrowserUrl().replace(/\/$/, '');
    if (!base || !ncpWebSocketHref) return null;
    const params = new URLSearchParams({ uri: ncpWebSocketHref });
    if (deviceLabel) {
        params.set('label', deviceLabel);
    }
    return `${base}/?${params.toString()}`;
};

export const sdpokerUrl = () => apiUrl(SDPOKER);

// URL-safe base64 of the UTF-8 bytes, without padding, as in RFC 4648 Section 5,
// so that SDPoker gets the line endings and the value needs no percent-encoding
const encodeSdp = text => {
    const bytes = new TextEncoder().encode(text);
    return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
};

// The SDPoker setting may be relative to nmos-js
// SDPoker reads its parameters from the fragment, which the browser does not
// send to the server that hosts SDPoker, as well as from the query
export const buildSdpokerLaunchUrl = sdp => {
    const base = sdpokerUrl();
    if (!base) return null;
    try {
        const url = new URL(base, window.location.href);
        const fragment = new URLSearchParams(url.hash.slice(1));
        fragment.set('sdp', encodeSdp(sdp));
        url.hash = fragment.toString();
        return url.toString();
    } catch (e) {
        return null;
    }
};

// single value, not per-API, right now
// default to 10 rather than leaving undefined and letting the API use its default,
// in order to simplify pagination with client-side filtered results
export const apiPagingLimit = api => getJSONSetting(PAGING_LIMIT, 10);
// deprecated, see useSettingsContext()
export const setApiPagingLimit = (api, pagingLimit) => {
    if (typeof pagingLimit === 'number') {
        setJSONSetting(PAGING_LIMIT, pagingLimit);
    } else {
        unsetJSONSetting(PAGING_LIMIT);
    }
};

// single value, not per-API, right now
export const apiUsingRql = api => getJSONSetting(USE_RQL, true);
// deprecated, see useSettingsContext()
export const setApiUsingRql = (api, rql) => {
    if (typeof rql === 'boolean') {
        setJSONSetting(USE_RQL, rql);
    } else {
        unsetJSONSetting(USE_RQL);
    }
};

export const usingAuth = () => getJSONSetting(USE_AUTH, true);
export const setUsingAuth = auth => {
    if (typeof auth === 'boolean') {
        setJSONSetting(USE_AUTH, auth);
    } else {
        unsetJSONSetting(USE_AUTH);
    }
};

// an unrecognized stored value falls back to the default mode
export const bridgeMode = () => {
    const mode = getJSONSetting(BRIDGE_MODE, BRIDGE_DISABLED);
    return [BRIDGE_DISABLED, BRIDGE_AUTO, BRIDGE_FORCED].includes(mode)
        ? mode
        : BRIDGE_DISABLED;
};

export const authClientId = () => window.localStorage.getItem(CLIENT_ID) || '';
export const setAuthClientId = clientId =>
    window.localStorage.setItem(CLIENT_ID, clientId);

export const getJSONSetting = (name, defaultValue = {}) => {
    const configValue = get(CONFIG, `${name}.value`);
    if (configValue !== undefined) {
        defaultValue = configValue;
    }
    if (disabledSetting(name)) {
        return defaultValue;
    }
    try {
        const stored = window.localStorage.getItem(name);
        // treat empty string same as null (not found)
        return stored ? JSON.parse(stored) : defaultValue;
    } catch (e) {
        // treat parse error same as not found
        return defaultValue;
    }
};

export const setJSONSetting = (name, value) => {
    if (disabledSetting(name)) {
        console.error(`Configuration does not allow ${name} to be changed`);
        return;
    }
    // note that e.g. NaN becomes null
    const stored = JSON.stringify(value);
    window.localStorage.setItem(name, stored);
};

export const unsetJSONSetting = name => {
    window.localStorage.removeItem(name);
};

export const useJSONSetting = (name, defaultValue = {}) => {
    const [setting, setSetting] = useState(getJSONSetting(name, defaultValue));
    useEffect(() => {
        const configValue = get(CONFIG, `${name}.value`);
        const hasConfigValue = configValue !== undefined;
        if (!isEqual(setting, hasConfigValue ? configValue : defaultValue)) {
            setJSONSetting(name, setting);
        } else {
            unsetJSONSetting(name);
        }
    }, [name, setting, defaultValue]);

    return [setting, setSetting];
};

const useSettings = () => {
    const [values, setValues] = useState({
        [QUERY_API]: changedApiUrl(QUERY_API),
        [LOGGING_API]: changedApiUrl(LOGGING_API),
        [DNSSD_API]: changedApiUrl(DNSSD_API),
        [PAGING_LIMIT]: apiPagingLimit(QUERY_API),
        [USE_RQL]: apiUsingRql(QUERY_API),
        [FRIENDLY_PARAMETERS]: getJSONSetting(FRIENDLY_PARAMETERS, false),
        [BRIDGE_MODE]: bridgeMode(),
        [BRIDGE_API]: changedApiUrl(BRIDGE_API),
        [CLIENT_ID]: authClientId(),
        [AUTH_API]: changedApiUrl(AUTH_API),
        [IS12_BROWSER]: changedApiUrl(IS12_BROWSER),
        [SDPOKER]: changedApiUrl(SDPOKER),
    });

    const isEffective = name => !hiddenSetting(name) && !disabledSetting(name);
    useEffect(() => {
        if (isEffective(QUERY_API)) setApiUrl(QUERY_API, values[QUERY_API]);
        if (isEffective(LOGGING_API))
            setApiUrl(LOGGING_API, values[LOGGING_API]);
        if (isEffective(DNSSD_API)) setApiUrl(DNSSD_API, values[DNSSD_API]);
        if (isEffective(PAGING_LIMIT))
            setApiPagingLimit(QUERY_API, values[PAGING_LIMIT]);
        if (isEffective(USE_RQL)) setApiUsingRql(QUERY_API, values[USE_RQL]);
        if (isEffective(FRIENDLY_PARAMETERS))
            setJSONSetting(FRIENDLY_PARAMETERS, values[FRIENDLY_PARAMETERS]);
        if (isEffective(BRIDGE_MODE))
            setJSONSetting(BRIDGE_MODE, values[BRIDGE_MODE]);
        if (isEffective(BRIDGE_API)) setApiUrl(BRIDGE_API, values[BRIDGE_API]);
        if (isEffective(CLIENT_ID)) setAuthClientId(values[CLIENT_ID]);
        if (isEffective(AUTH_API)) setApiUrl(AUTH_API, values[AUTH_API]);
        if (isEffective(IS12_BROWSER))
            setApiUrl(IS12_BROWSER, values[IS12_BROWSER]);
        if (isEffective(SDPOKER)) setApiUrl(SDPOKER, values[SDPOKER]);
    }, [values]);

    return [values, setValues];
};

const SettingsContext = createContext();

export const SettingsContextProvider = props => {
    const [values, setValues] = useSettings();
    return <SettingsContext.Provider value={[values, setValues]} {...props} />;
};

export const useSettingsContext = () => useContext(SettingsContext);

// Authorization context for updating web interface when the "Use Auth" switch is toggled
const useAuthSettings = () => {
    const [useAuth, setUseAuth] = useState(usingAuth());

    const isEffective = name => !hiddenSetting(name) && !disabledSetting(name);
    useEffect(() => {
        if (isEffective(USE_AUTH)) setUsingAuth(useAuth);
    }, [useAuth]);

    return [useAuth, setUseAuth];
};

const AuthContext = createContext();

export const AuthContextProvider = props => {
    const [useAuth, setUseAuth] = useAuthSettings();
    return <AuthContext.Provider value={[useAuth, setUseAuth]} {...props} />;
};

export const useAuthContext = () => useContext(AuthContext);
