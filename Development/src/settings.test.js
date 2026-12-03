import { TextEncoder } from 'util';
import CONFIG from './config.json';
import { SDPOKER, buildSdpokerLaunchUrl } from './settings';

// The jsdom test environment has no TextEncoder, which browsers have
global.TextEncoder = TextEncoder;

// URL-safe base64 of 'v=0\r\n'
const sdp = 'v=0\r\n';
const encodedSdp = 'dj0wDQo';

beforeEach(() => {
    window.localStorage.clear();
});

test('opens the SDP in the public SDPoker by default', () => {
    expect(buildSdpokerLaunchUrl(sdp)).toBe(
        `https://amwa-tv.github.io/sdpoker/#sdp=${encodedSdp}`
    );
});

test('opens no SDPoker when the configured value is empty', () => {
    const configured = CONFIG[SDPOKER];
    CONFIG[SDPOKER] = { value: '' };
    try {
        expect(buildSdpokerLaunchUrl(sdp)).toBeNull();
    } finally {
        CONFIG[SDPOKER] = configured;
    }
});

test('resolves a site-relative SDPoker against nmos-js', () => {
    window.localStorage.setItem(SDPOKER, '/admin/sdpoker/');
    expect(buildSdpokerLaunchUrl(sdp)).toBe(
        `${window.location.origin}/admin/sdpoker/#sdp=${encodedSdp}`
    );
});

test('keeps the query parameters of the SDPoker setting', () => {
    window.localStorage.setItem(SDPOKER, 'https://sdpoker.local/?ipmx=1');
    expect(buildSdpokerLaunchUrl(sdp)).toBe(
        `https://sdpoker.local/?ipmx=1#sdp=${encodedSdp}`
    );
});

test('keeps the fragment parameters of the SDPoker setting', () => {
    window.localStorage.setItem(SDPOKER, 'https://sdpoker.local/#ipmx=1');
    expect(buildSdpokerLaunchUrl(sdp)).toBe(
        `https://sdpoker.local/#ipmx=1&sdp=${encodedSdp}`
    );
});

test('encodes the UTF-8 text of the SDP, keeping its line endings', () => {
    const text = 'v=0\r\ns=Caf\u00e9 \u{1f3a5}\n';
    const encoded = new URL(buildSdpokerLaunchUrl(text)).hash.slice(
        '#sdp='.length
    );
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(Buffer.from(encoded, 'base64url').toString('utf8')).toBe(text);
});
