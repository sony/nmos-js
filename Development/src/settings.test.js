import CONFIG from './config.json';
import { SDPOKER, buildSdpokerLaunchUrl } from './settings';

const transportFileUrl =
    'http://node.local:8080/x-nmos/connection/v1.1/single/senders/abc/transportfile';

beforeEach(() => {
    window.localStorage.clear();
});

test('opens the transport file in the public SDPoker by default', () => {
    expect(buildSdpokerLaunchUrl(transportFileUrl)).toBe(
        'https://amwa-tv.github.io/sdpoker/?url=' +
            encodeURIComponent(transportFileUrl)
    );
});

test('opens no SDPoker when the configured value is empty', () => {
    const configured = CONFIG[SDPOKER];
    CONFIG[SDPOKER] = { value: '' };
    try {
        expect(buildSdpokerLaunchUrl(transportFileUrl)).toBeNull();
    } finally {
        CONFIG[SDPOKER] = configured;
    }
});

test('resolves a site-relative SDPoker against nmos-js', () => {
    window.localStorage.setItem(SDPOKER, '/admin/sdpoker/');
    expect(buildSdpokerLaunchUrl(transportFileUrl)).toBe(
        `${window.location.origin}/admin/sdpoker/?url=` +
            encodeURIComponent(transportFileUrl)
    );
});

test('keeps the query parameters of the SDPoker setting', () => {
    window.localStorage.setItem(SDPOKER, 'https://sdpoker.local/?ipmx=1');
    expect(buildSdpokerLaunchUrl(transportFileUrl)).toBe(
        'https://sdpoker.local/?ipmx=1&url=' +
            encodeURIComponent(transportFileUrl)
    );
});
