from selenium.common.exceptions import (ElementClickInterceptedException, StaleElementReferenceException,
                                        TimeoutException)
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from GenericAutoTest import GenericAutoTest

# The question gives the tag only in its text, not in its metadata
USER_TAG_NAME = 'urn:x-nmos:tag:user:favourite-colour'
USER_TAG_VALUE = 'teal'
# The possible answer for an empty field or tag
NO_VALUE_ANSWER = '(no value)'

# The Show page renders again as the record and the Annotation API are fetched
RERENDER_EXCEPTIONS = [StaleElementReferenceException, ElementClickInterceptedException]


class IS1302AutoTest(GenericAutoTest):
    """
    Automated version of NMOS Controller test suite IS1302
    """

    def show(self, resource, resource_id):
        """
        Load the Show page of a Sender or Receiver afresh
        """
        # Reload rather than only navigate, so that nothing from the previous page,
        # such as its Annotation API, is still shown while this resource loads
        self.driver.get(self.NCuT_url + resource + '/' + resource_id + '/show')
        self.driver.refresh()

    def wait_for(self, condition, timeout=10):
        return WebDriverWait(self.driver, timeout, ignored_exceptions=RERENDER_EXCEPTIONS).until(condition)

    def button(self, label):
        return self.driver.find_element(By.CSS_SELECTOR, "[aria-label='{}']".format(label))

    def click_button(self, label):
        self.wait_for(lambda driver: self.button(label).click() or True)

    def replace_text(self, field, text):
        field.send_keys(Keys.CONTROL + "a")
        field.send_keys(Keys.DELETE)
        field.send_keys(text)

    def field_text(self, name):
        # The field's heading is also a paragraph, so find the value next to its Edit button
        return self.driver.find_element(
            By.XPATH, "//*[@aria-label='Edit {}']/preceding-sibling::*[1]".format(name)).text

    def tag_text(self, name):
        return self.driver.find_element(
            By.XPATH, "//*[@aria-label='Reset {}']/ancestor::tr/td[2]".format(name)).text

    def label_is(self, label):
        return self.field_text('label') == label

    def shown_answer(self, answers, reset_button, read_value):
        """
        Choose the answer that matches the value shown on the Show page
        """
        # The value is only editable, and so only final, once nmos-js has found the
        # Annotation API of the Node
        self.wait_for(lambda driver: self.button(reset_button))
        shown = read_value() or NO_VALUE_ANSWER
        return [answer['answer_id'] for answer in answers if answer['display_answer'] == shown][0]

    def test_01(self, answers, metadata):
        """
        Identify which Senders can be annotated
        """
        # The Annotation API is advertised on a Node's services array, with a type of
        # urn:x-nmos:service:annotation/ followed by the API version.
        # Refresh the NCuT and select the Senders whose label you can edit.

        # The label of a Sender is only editable once nmos-js has found the
        # Annotation API of its Node
        actual_answers = []
        for answer in answers:
            self.show('senders', answer['resource']['id'])
            try:
                self.wait_for(EC.presence_of_element_located((By.CSS_SELECTOR, "[aria-label='Edit label']")), 5)
                actual_answers.append(answer['answer_id'])
            except TimeoutException:
                pass

        return actual_answers

    def test_02(self, answers, metadata):
        """
        Set a Sender label via the Annotation API
        """
        # Set the label of this Sender to exactly: x
        # Click the 'Next' button once the label has been saved.

        sender = metadata['sender']
        self.show('senders', sender['id'])
        self.click_button('Edit label')
        self.replace_text(self.driver.find_element(By.CSS_SELECTOR, '.ra-field-label input'), sender['label'])
        self.click_button('Save label')
        # The editor closes once the Annotation API has accepted the change
        self.wait_for(lambda driver: self.label_is(sender['label']))

    def test_03(self, answers, metadata):
        """
        Set a user-namespace tag via the Annotation API
        """
        # On this Sender, set the tag x to the single value y
        # Click the 'Next' button once the tag has been saved.

        sender = metadata['sender']
        self.show('senders', sender['id'])
        self.click_button('Add tag')
        self.replace_text(self.driver.find_element(By.ID, 'name'), USER_TAG_NAME)
        self.driver.find_element(By.ID, 'value').send_keys(USER_TAG_VALUE)
        self.click_button('Save new tag')
        self.wait_for(lambda driver: self.button('Edit ' + USER_TAG_NAME))

    def test_04(self, answers, metadata):
        """
        Reset a Sender label via the Annotation API
        """
        # Refresh the NCuT. This Sender's label is currently x.
        # Reset that label.
        # Click the 'Next' button once the label has been reset.

        # The metadata gives the label that the reset restores
        sender = metadata['sender']
        self.show('senders', sender['id'])
        self.click_button('Reset label')
        self.wait_for(lambda driver: self.label_is(sender['label']))

    def test_04_1(self, answers, metadata):
        """
        Reset a Sender label via the Annotation API
        Second question
        """
        # What label does the NCuT now show for this Sender?

        self.show('senders', metadata['sender']['id'])
        return self.shown_answer(answers, 'Reset label', lambda: self.field_text('label'))

    def test_05(self, answers, metadata):
        """
        Controller shows a label change made through the Annotation API
        First question
        """
        # Find this Sender and watch its label.
        # Click the 'Next' button once you are watching it.

        sender = metadata['sender']
        self.show('senders', sender['id'])

    def test_05_1(self, answers, metadata):
        """
        Controller shows a label change made through the Annotation API
        Second question
        """
        # This Sender's label will change to x at a random moment within the next 15 seconds.
        # As soon as the NCuT shows that label, click the 'Next' button.
        # The button must be clicked within 30 seconds of the label changing.

        # Periodically refresh until the new label is shown
        sender = metadata['sender']
        self.show('senders', sender['id'])
        for i in range(1, 20):
            try:
                self.wait_for(lambda driver: self.label_is(sender['label']), 2)
                break
            except TimeoutException:
                self.driver.refresh()

    def test_06(self, answers, metadata):
        """
        Set a Receiver description via the Annotation API
        """
        # Set the description of this Receiver to exactly: x
        # Click the 'Next' button once the description has been saved.

        receiver = metadata['receiver']
        self.show('receivers', receiver['id'])
        self.click_button('Edit description')
        self.replace_text(
            self.driver.find_element(By.CSS_SELECTOR, '.ra-field-description input'), receiver['description'])
        self.click_button('Save description')
        # The editor closes once the Annotation API has accepted the change
        self.wait_for(lambda driver: self.field_text('description') == receiver['description'])

    def test_07(self, answers, metadata):
        """
        Reset a Receiver tag via the Annotation API
        """
        # Refresh the NCuT. This Receiver's x tag is currently y.
        # Reset that tag.
        # Click the 'Next' button once the tag has been reset.

        # Neither the question metadata nor the question text gives the value
        # that the reset restores, so wait for the value to change
        receiver = metadata['receiver']
        self.show('receivers', receiver['id'])
        self.wait_for(lambda driver: self.button('Reset ' + USER_TAG_NAME))
        before = self.tag_text(USER_TAG_NAME)
        self.click_button('Reset ' + USER_TAG_NAME)
        self.wait_for(lambda driver: self.tag_text(USER_TAG_NAME) != before)

    def test_07_1(self, answers, metadata):
        """
        Reset a Receiver tag via the Annotation API
        Second question
        """
        # What value does the NCuT now show for this Receiver's x tag?

        self.show('receivers', metadata['receiver']['id'])
        return self.shown_answer(answers, 'Reset ' + USER_TAG_NAME, lambda: self.tag_text(USER_TAG_NAME))

    def test_08(self, answers, metadata):
        """
        Reset a Receiver description via the Annotation API
        """
        # Refresh the NCuT. This Receiver's description is currently x.
        # Reset that description.
        # Click the 'Next' button once the description has been reset.

        # The metadata gives the description that the reset restores
        receiver = metadata['receiver']
        self.show('receivers', receiver['id'])
        self.click_button('Reset description')
        self.wait_for(lambda driver: self.field_text('description') == receiver['description'])

    def test_08_1(self, answers, metadata):
        """
        Reset a Receiver description via the Annotation API
        Second question
        """
        # What description does the NCuT now show for this Receiver?

        self.show('receivers', metadata['receiver']['id'])
        return self.shown_answer(answers, 'Reset description', lambda: self.field_text('description'))


IS1302tests = IS1302AutoTest()
