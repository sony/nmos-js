import '@testing-library/jest-dom/vitest';

// react-admin shares identical requests made in the same tick and forgets
// them on a timer, which must run before the next test makes them again
afterEach(() => new Promise(resolve => setTimeout(resolve, 0)));
