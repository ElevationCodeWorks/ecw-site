# Proposal

## Why

The site has had no working contact path since it launched on DigitalOcean on 2026-11-19. The contact form still carries Netlify Forms markup, so a submission returns HTTP 400 from the platform and nothing is delivered. The owner's email address was also taken off the site that day (owner decision 2026-11-19), so the form is the only way to reach the business. The owner has now set up a Web3Forms form named `Contact`, which takes a plain HTML POST, emails each message to the owner, and keeps a copy in its dashboard. That lets the form work again without adding server code or client JavaScript.

## What Changes

- **The form posts to Web3Forms.** It sends a plain HTML POST to `https://api.web3forms.com/submit` with the form's access key. A hidden `redirect` field returns the visitor to `https://elevationcode.works/contact/thanks/`. The visible fields, their labels and the browser's input rules stay as they are.
- **Netlify markup removed.** `data-netlify`, `netlify-honeypot`, the `form-name` field, `data-remove-prefix` and the `bot-field` trap go. Web3Forms' `subject` and `from_name` fields set the notification's subject and sender name. Its reply-to defaults to the visitor's `email` field.
- **Spam screening without JavaScript.** A hidden `botcheck` checkbox is the trap field, and Web3Forms' server-side filter screens the rest. There is no captcha (owner decision 2026-11-30): hCaptcha would need a script on the Contact page and could show visitors a challenge. A suspected-spam submission that Web3Forms blocks sends no email and can't be reviewed, so the spec drops its promise of a spam folder the owner can check.
- **The stored copy moves to Web3Forms.** A genuine submission is listed in the owner's Web3Forms dashboard for as long as the plan keeps submission history, even when its notification email goes missing (owner confirmed 2026-11-30 that the dashboard lists submissions).
- **The data-use sentence names the form service.** The Contact page currently says messages are stored with the site's host. It will say they go through Web3Forms, which stores them and screens them for spam.
- **A build check guards the wiring.** A new site-check rule fails the build if the contact form loses its Web3Forms endpoint, its access key, its trap field or its absolute production redirect, or if Netlify Forms markup comes back. A broken form loses messages silently, so a build failure is the earliest signal.
- **The README's Contact form section is rewritten for Web3Forms:** the dashboard, reporting spam, the Free plan's monthly limit and rotating the access key.

**Out of scope:**
- **Captcha, autoresponder, CC, file uploads, webhooks, domain restriction.** These are hCaptcha or Web3Forms Pro features, and none is needed to deliver a message.
- **A JavaScript-enhanced form** (inline success message, no page change). The site ships no client JavaScript.
- **New fields or new copy** other than the data-use sentence.
- **Removing the Netlify project.** It's a separate follow-up from the launch change.

## Capabilities

### New Capabilities

None. Delivery, spam screening and data handling already belong to `contact-form`.

### Modified Capabilities

- `contact-form`:
  - "Spam protection without a visitor challenge": the trap field plus the form service's server-side filter. Blocked spam is no longer kept for review.
  - "No message is lost": the copy is kept in the form service's dashboard for its submission-history window, instead of in the host's form inbox.
  - "Minimal data handling": the data is held by the form service rather than the host, and the Contact page names that service.

`site-platform` is unchanged: the form still works with JavaScript off, and pages still ship no client scripts.

## Impact

- **Code:**
  - `src/pages/contact/index.astro`: form markup
  - `src/site.config.ts`: the Web3Forms endpoint and access key
  - `src/content/pages/contact.md`: the data-use sentence
  - a new site-check rule and its tests under `integrations/site-check/rules/`
  - `README.md`: the site-check rule table and the Contact form section
- **Dependencies:** none added. No client script is added either.
- **Systems:** Web3Forms (the owner's `Contact` form on the Free plan) becomes the form's processor. Its servers are in the US. DigitalOcean's configuration doesn't change. Merging to `main` deploys the fix live.
- **Owner inputs:**
  - confirm that test submissions reach the inbox and appear in the Web3Forms dashboard
  - optionally, check the form's retention setting in the dashboard
- **Risk:**
  - Free plan limit: 250 submissions a month. Past that, Web3Forms refuses submissions until the next month.
  - The access key is public by design, so anyone can use it to send the owner email. If that becomes a problem, the key can be regenerated or the form upgraded to Pro for domain restriction.
  - A rejected submission (spam, over the limit) shows the visitor a Web3Forms page instead of the site's.
