# Port for Testing Facade to run on
TESTING_FACADE_PORT = 5001
# URL of nmos-js instance for testing
NCUT_URL = "http://localhost:3000/#/"
# Browser to use for testing. Matching webdriver must be installed
BROWSER = 'Chrome'
# Use browser in headless mode. Set to False to have each test run in a visible window
HEADLESS = True
# Time in seconds to wait for elements to load
WAIT_TIME = 5
# Client ID nmos-js presents to the NMOS Testing Tool's mock Authorization Server when testing with ENABLE_AUTH
AUTH_CLIENT_ID = "nmos-js-testing-facade"
# Accept the NMOS Testing Tool's test certificates, needed when testing with ENABLE_HTTPS unless its CA is installed in the browser
ACCEPT_INSECURE_CERTS = False
