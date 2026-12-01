# Spec Delta

## MODIFIED Requirements

### Requirement: Spam protection without a visitor challenge
The form SHALL screen out automated submissions without asking human visitors to solve a challenge or run a script. Screening uses a hidden trap field and the form service's server-side spam filter. Submissions that fail screening MUST NOT notify the owner. They are not kept for review (owner decision 2026-11-30).

#### Scenario: Hidden field filled
- **WHEN** a submission arrives with the hidden trap field filled in
- **THEN** the submission is rejected and the owner is not notified

#### Scenario: Classified as spam
- **WHEN** the form service's spam filter classifies a submission as spam
- **THEN** the owner is not notified

#### Scenario: No challenge for visitors
- **WHEN** a visitor opens the Contact page and submits a valid form
- **THEN** no captcha or other challenge is shown, and the page loads no script for spam screening

### Requirement: No message is lost
Every submission that passes spam screening SHALL be kept in the owner's dashboard at the form service, whether or not the email notification arrives, for as long as the service's plan keeps submission history. The site SHALL NOT publish the owner's email address (owner decision 2026-11-19).

#### Scenario: Notification email missing
- **WHEN** a genuine submission's notification email is not received
- **THEN** the submission is still listed in the owner's form-service dashboard, with every submitted field, for the length of the plan's submission history

#### Scenario: Email address not published
- **WHEN** any built page, including its metadata and structured data, is searched for the owner's email address
- **THEN** it is not found

### Requirement: Minimal data handling
Submission data SHALL be used only to respond to the visitor. It is held only by the form service and in the owner's inbox, and is not shared with any other third party. The Contact page says this in one plain sentence that names the form service.

#### Scenario: Data-use statement
- **WHEN** a visitor opens the Contact page
- **THEN** a plain sentence near the form says the message is used only to reply, names the form service that stores it and screens it for spam, and says it is never shared for marketing

#### Scenario: Submission goes only to the form service
- **WHEN** a visitor submits the form
- **THEN** the browser sends the submission over HTTPS to the form service's endpoint and to no other destination
