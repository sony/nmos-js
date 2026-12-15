import react from '@vitejs/plugin-react';
import { defineConfig, transformWithOxc } from 'vite';

const sourceJsFile = /^(?!.*[\\/]node_modules[\\/]).*[\\/]src[\\/].*\.js$/;
let oxcOptions;

export default defineConfig({
    plugins: [
        // Vite only parses JSX in .jsx files, but nmos-js keeps JSX in .js files,
        // whose names build-nmos-cpp's patch depends on
        {
            name: 'nmos-js:jsx-in-js',
            enforce: 'pre',
            configResolved(config) {
                oxcOptions = config.oxc;
            },
            transform(code, id) {
                if (!sourceJsFile.test(id)) return null;
                const {
                    include,
                    exclude,
                    jsxInject,
                    jsxRefreshInclude,
                    jsxRefreshExclude,
                    ...transformOptions
                } = oxcOptions;
                return transformWithOxc(code, id, {
                    ...transformOptions,
                    lang: 'jsx',
                });
            },
        },
        react(),
    ],
    optimizeDeps: {
        rolldownOptions: {
            moduleTypes: { '.js': 'jsx' },
        },
    },
    // node-polyglot's dependencies include a has-symbols version that reads
    // the Node.js global, as webpack used to provide
    define: { global: 'globalThis' },
    // relative, so that the build can be served from any path, such as /admin/
    base: './',
    build: {
        outDir: 'build',
    },
    server: {
        host: true,
        port: 3000,
        strictPort: true,
    },
    resolve: {
        // Node loads react-router's module-sync build for the dependencies
        // Vitest leaves to it, such as react-router-dom, so the tests resolve
        // the same build, or they would get a second copy of react-router
        // without the app's Router
        ...(process.env.VITEST && { conditions: ['module-sync'] }),
    },
    test: {
        environment: 'jsdom',
        // the tests expect the API URLs derived from this page URL
        environmentOptions: { jsdom: { url: 'http://localhost/' } },
        globals: true,
        // the tests expect every mock to start each test without calls
        mockReset: true,
        setupFiles: './src/setupTests.js',
        server: {
            deps: {
                // the tests spy on react-admin's fetchUtils, which Node's ES
                // module loader would make read-only; the ra- packages are
                // inlined together, so that they share one copy of ra-core
                inline: [/[\\/]node_modules[\\/](react-admin|ra-[\w-]+)[\\/]/],
            },
        },
    },
});
