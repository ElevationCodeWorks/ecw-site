# Tasks

## 1. Branch

- [x] 1.1 Create the branch `web3forms-contact` from `main`. Verify that `git status` is clean and `git log -1 main` is `20ed542` or later

## 2. Form wiring (design D1–D5, D7)

- [x] 2.1 Add the `contactForm` entry to `src/site.config.ts` (design D2): `endpoint`, `accessKey`, `subject`, `fromName`, each with a one-line comment, and a note that the key is public by design. Verify that `npx astro check` passes
- [x] 2.2 Rewrite the form in `src/pages/contact/index.astro`:
  - `action` from `contactForm.endpoint`, with `method="POST"`
  - hidden `access_key`, `subject` and `from_name` fields from the config
  - a hidden `redirect` field set to `new URL('/contact/thanks/', PRODUCTION_ORIGIN)`
  - the `botcheck` checkbox inside the existing `<p hidden>` wrapper
  - every Netlify attribute and field removed, along with `name="contact"`
  - the comment above the form updated to describe Web3Forms

  Leave the visible fields and styles unchanged. Verify that `npm run build` passes, and that `dist/contact/index.html` posts to `https://api.web3forms.com/submit` with `redirect` set to `https://elevationcode.works/contact/thanks/`. Also verify it has no `<script>` and no `netlify`, `form-name` or `bot-field` text
- [x] 2.3 Replace `dataUse` in `src/content/pages/contact.md` with the design D7 sentence. Verify that the built Contact page shows it under the form and that the build's brand-copy rules pass
- [x] 2.4 Rewrite the README:
  - the "Contact form" section: how the form reaches Web3Forms, where submissions are kept (the `Contact` dashboard), how to report spam that gets through, the Free plan's 250-a-month limit, how to rotate the access key, and that the redirect depends on the browser's referrer and the Free plan's same-domain rule
  - the intro line that says the form doesn't deliver yet
  - the `src/site.config.ts` line in the file map

  Verify that `grep -rniI netlify` over the repository finds nothing outside `node_modules`, `dist`, `.git`, `package-lock.json`, archived changes and this change's files, and that `npm test` passes, including `readme.test.ts`

## 3. Build check for the wiring (design D6)

- [x] 3.1 Add `integrations/site-check/rules/contact.ts` with the `contact/form-wiring` and `contact/no-netlify-forms` rules, and register them in `rules/index.ts`. Add `contact.test.ts` with a passing Contact page and one failing page for each condition in design D6: wrong action, missing or empty key, relative or wrong-origin redirect, visible or missing trap, and Netlify markup present. Verify that `npm test` passes
- [x] 3.2 Add both rules to the README's rule table. Verify that `npm test` (including `readme.test.ts`) and `npm run build` pass. Then temporarily change the `redirect` to `/contact/thanks/`, confirm that `npm run build` fails with `contact/form-wiring`, and revert the change

## 4. Verification before merge (design D8)

- [x] 4.1 Run `npm run fmt:check`, `npm test`, `npm run build` and `npm run audit`. Verify that all pass and that the Contact page still meets the Lighthouse thresholds and axe checks in both color schemes. Record the results in this change's `verification.md`
The owner dropped the pre-merge test submissions on 2026-11-30 (design D8). Web3Forms' Free plan refuses requests from outside a browser, and Cloudflare challenges automated browsers (`verification.md`). Every submission test runs in group 5, from the owner's own browser on the live site.

## 5. Launch and live check

- [ ] 5.1 Open a pull request against `main`. When the owner merges it, verify that the DigitalOcean deployment succeeds and that `curl -s https://elevationcode.works/contact/` shows the form posting to `https://api.web3forms.com/submit`
- [ ] 5.2 The owner sends one test message (starting `TEST`) from `https://elevationcode.works/contact/`, in their own browser with JavaScript blocked for the site. Verify:
  - the browser lands on `https://elevationcode.works/contact/thanks/`
  - one email arrives with the configured subject and sender name and every field
  - replying addresses the test email
  - the Web3Forms `Contact` dashboard lists the submission

  If the browser shows Cloudflare's "Enable JavaScript and cookies to continue" or another Web3Forms page instead, record that and repeat with JavaScript on. Then pause the change and revisit design D1 with the owner, because "Works without JavaScript" doesn't hold. Record the outcome in `verification.md`
- [ ] 5.3 The owner sends one trap test from the live page: in the browser's DevTools, remove `hidden` from the wrapper above "Name", tick the box, and send a message starting `TEST`. Verify that no email arrives, and record in `verification.md` what the browser showed and whether the dashboard lists it

## Workflow follow-up

- Archive the change once the live check passes. That syncs the `contact-form` delta into the main spec.
- Update the owner's notes that the contact form was broken until the Web3Forms change.
