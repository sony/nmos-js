import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// react-router 7 needs these, and the jsdom in Jest 27 doesn't provide them
Object.assign(global, { TextDecoder, TextEncoder });

// react-admin shares identical requests made in the same tick and forgets
// them on a timer, which must run before the next test makes them again
afterEach(() => new Promise(resolve => setTimeout(resolve, 0)));
