import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, transformWithOxc } from 'vite';

const nodeModulesDirectory = fileURLToPath(
    new URL('./node_modules', import.meta.url)
);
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
    // react-admin's CommonJS build would load its own CommonJS copies of
    // react-router, react-query and react-hook-form, so the tests use its
    // ES module build, as the app does, and every import resolves to one copy
    ...(process.env.VITEST && {
        resolve: { conditions: ['module-sync'] },
    }),
    test: {
        alias: [
            {
                find: /^(react-admin|ra-[\w-]+)$/,
                replacement: `${nodeModulesDirectory}/$1/dist/esm/index.js`,
            },
        ],
        environment: 'jsdom',
        // the tests expect the API URLs derived from this page URL
        environmentOptions: { jsdom: { url: 'http://localhost/' } },
        globals: true,
        // the tests expect every mock to start each test without calls
        mockReset: true,
        setupFiles: './src/setupTests.js',
        server: {
            deps: {
                inline: [/[\\/]node_modules[\\/](react-admin|ra-[\w-]+)[\\/]/],
            },
        },
    },
});
