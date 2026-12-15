import time
from selenium import webdriver
from selenium.common.exceptions import NoSuchElementException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
import Config as CONFIG

class GenericAutoTest:
    """
    Base test class for automated version of NMOS Controller test suite without Testing Façade
    """
    def __init__(self):
        self.NCuT_url = CONFIG.NCUT_URL
        self.multipart_question_storage = {}
        self.query_api_url = None
        self.auth_server_url = None

    def reset_for_new_suite(self):
        """
        Clear per-suite state on the shared automation instance
        """
        self.multipart_question_storage = {}
        self.query_api_url = None
        self.auth_server_url = None

    def set_up_test(self):
        # Set up webdriver
        browser = getattr(webdriver, CONFIG.BROWSER)
        get_options = getattr(webdriver, CONFIG.BROWSER + 'Options', False)
        if get_options:
            options = get_options()
            options.accept_insecure_certs = CONFIG.ACCEPT_INSECURE_CERTS
            if CONFIG.HEADLESS:
                options.add_argument("--headless=new")
                options.add_argument("--window-size=1920,1080");
                options.add_argument("--start-maximized");
            self.driver = browser(options=options)
        else:
            self.driver = browser()
        self.driver.implicitly_wait(CONFIG.WAIT_TIME)
        # Launch browser and navigate to nmos-js
        self.driver.get(self.NCuT_url + "Settings")

        # Log in to the mock Authorization Server announced by the test suite when it runs with ENABLE_AUTH
        if self.auth_server_url:
            self.driver.find_element(
                By.XPATH, "//button[@role='tab' and normalize-space()='Advanced']").click()
            use_auth = self.driver.find_element(By.NAME, "useauth")
            if use_auth.get_attribute('checked') != "true":
                use_auth.click()
            # The Client ID field is only enabled once the Settings page has remounted with authorization
            WebDriverWait(self.driver, 20).until(EC.element_to_be_clickable((By.NAME, "clientid")))
            self.set_text_field("clientid", CONFIG.AUTH_CLIENT_ID)
            self.set_text_field("authapi", self.auth_server_url)
            WebDriverWait(self.driver, 20).until(EC.element_to_be_clickable((By.NAME, "login"))).click()
            # The mock Authorization Server redirects straight back to nmos-js,
            # which then exchanges the authorization code for a bearer token
            WebDriverWait(self.driver, 20).until(
                lambda driver: driver.execute_script("return localStorage.getItem('token')"))
            self.driver.get(self.NCuT_url + "Settings")

        # Update query api url to the mock registry announced by the test suite
        self.set_text_field("queryapi", self.query_api_url)

        # Ensure that RQL is switched off
        use_rql = self.driver.find_element(By.NAME, "userql")
        if use_rql.get_attribute('checked') == "true":
            use_rql.click()

        # Open menu to show link names if not already open
        open_menu = self.driver.find_elements(
            By.XPATH, '//*[@title="Open menu" or @aria-label="Open menu"]')
        if open_menu:
            open_menu[0].click()

    def tear_down_test(self):
        self.driver.close()

    def refresh_page(self):
        """
        Click refresh button and sleep to allow loading time
        """
        refresh = WebDriverWait(self.driver, 20).until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[aria-label='Refresh']")))
        refresh.click()
        time.sleep(1)

    def navigate_to_page(self, page):
        """
        Navigate to page by link text, refresh page and sleep to allow loading time
        """
        self.driver.find_element(By.LINK_TEXT, page).click()
        self.refresh_page()

    def set_text_field(self, name, value):
        """
        Replace the value of a text field on the nmos-js Settings page
        """
        # Set the value in a single input event, since typing more than about 50 characters
        # at webdriver speed makes nmos-js exceed React's maximum update depth and drop keystrokes
        text_field = self.driver.find_element(By.NAME, name)
        self.driver.execute_script("""
            const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setValue.call(arguments[0], arguments[1]);
            arguments[0].dispatchEvent(new Event('input', { bubbles: true }));
            """, text_field, value)

    def find_resource_labels(self):
        """
        Find all resources on a page by label
        Returns list of labels
        """
        resources = self.driver.find_elements(By.NAME, "label")
        return [entry.text for entry in resources]

    def set_rql_enabled(self, enabled):
        """
        Enable or disable RQL queries in nmos-js settings
        """
        use_rql = self.driver.find_element(By.NAME, "userql")
        is_checked = use_rql.get_attribute('checked') == "true"
        if enabled != is_checked:
            use_rql.click()

    def get_summary_transport(self):
        """
        Read the transport value from a resource summary show page
        """
        try:
            transport_element = self.driver.find_element(By.NAME, "transport")
            return transport_element.text.strip()
        except NoSuchElementException:
            return ''

    def list_connect_tab_senders(self, receiver_label):
        """
        Return sender labels shown on a receiver's Connect tab
        """
        self.navigate_to_page('Receivers')
        self.navigate_to_page(receiver_label)
        if not self.check_connectable():
            return []

        connect = WebDriverWait(self.driver, 20).until(
            EC.element_to_be_clickable((By.NAME, "connect")))
        connect.click()
        time.sleep(1)
        return self.find_resource_labels()

    def next_page(self):
        """
        Navigate to next page via next button and sleep to allow loading time
        """
        self.driver.find_element(By.NAME, "next").click()
        time.sleep(1)

    def check_connectable(self):
        """
        Check if connect tab is active
        returns True if available, False if disabled
        """
        connect_button = WebDriverWait(self.driver, 10).until(EC.visibility_of_element_located((By.NAME,
                                                                                                "connect")))
        # MUI only sets aria-disabled on a link tab when it is disabled
        return connect_button.get_attribute("aria-disabled") != 'true'

    def make_connection(self, sender):
        """
        Navigate to connect tab, activate connection to given sender
        """
        connect = WebDriverWait(self.driver, 20).until(EC.element_to_be_clickable((By.NAME, "connect")))
        connect.click()

        # Find the row containing the correct sender and activate connection
        senders = self.find_resource_labels()
        row = [i for i, s in enumerate(senders) if s == sender][0]
        activate_button = self.driver.find_elements(By.NAME, "activate")[row]
        activate_button.click()
        time.sleep(2)

    def remove_connection(self, receiver):
        """
        Deactivate a connection on a given receiver
        """
        receivers = self.find_resource_labels()
        row = [i for i, r in enumerate(receivers) if r == receiver][0]
        deactivate_button = self.driver.find_elements(By.NAME, "active")[row]
        if deactivate_button.get_attribute('value') == "true":
            deactivate_button.click()
        time.sleep(2)

    def get_active_receiver(self):
        """
        Identify an active receiver
        Returns string of receiver label or None
        """
        active_buttons = self.driver.find_elements(By.NAME, 'active')
        active_row = [i for i, b in enumerate(active_buttons) if b.get_attribute('value') == "true"]
        return None if not active_row else self.driver.find_elements(By.NAME, 'label')[active_row[0]].text

    def get_connected_sender(self):
        """
        Identify the sender a receiver is connected to
        Returns string of sender label
        """
        active = WebDriverWait(self.driver, 20).until(EC.element_to_be_clickable((By.NAME, "active")))
        active.click()

        return self.driver.find_element(By.NAME, "sender").text
