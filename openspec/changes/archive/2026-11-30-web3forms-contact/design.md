# Design

## Context

The motivation is in the proposal. The facts below shape the approach. They were checked on 2026-11-30.

**The form today** (`src/pages/contact/index.astro`)
- A static `<form method="POST" action="/contact/thanks/">` with the attributes `data-netlify="true"` and `netlify-honeypot="bot-field"`, plus a `form-name` hidden field. Its `subject` hidden field carries Netlify's `data-remove-prefix`, and a `bot-field` text input sits inside a `<p hidden>` wrapper.
- Visible fields: `name`, `email`, `business`, `service` (the six services plus "Not sure yet") and `message` (10 to 5,000 characters). The browser enforces their rules with no script.
- On DigitalOcean the POST returns HTTP 400 and nothing is delivered (launch audit, 2026-11-18).
- `/contact/thanks/` is static, `noindex`, and kept out of the sitemap. The data-use sentence lives in `src/content/pages/contact.md` (`dataUse`).
- The site check's `platform/client-script` rule fails any built page that has a non-JSON-LD `<script>` or an inline `on*` handler.

**Web3Forms** (docs.web3forms.com. The pricing page returned 403 to automated fetches, so plan details come from third-party summaries of it.)
- A plain HTML form POSTs to `https://api.web3forms.com/submit` with an `access_key` field. The key is public by design: it's an alias for the owner's address, and leaking it only lets someone send the owner email.
- Reserved fields:
  - `subject`: the notification email's subject line
  - `from_name`: its sender name (default "Notifications")
  - `replyto`: defaults to the form's `email` field
  - `redirect`: works only for forms submitted without JavaScript. It must be an absolute `https://` URL. On the Free plan it must stay on the submitting site's domain.
  - `botcheck`: a hidden checkbox. The docs mark it "deprecated" and recommend a captcha.
- Every submission goes through a server-side spam check. The docs describe no spam folder to review: spam that gets through is reported by forwarding it to support.
- Storage: the docs' FAQ says "we do not store any form submissions", but the product site lists 30 days of submission history on Free. The owner confirmed on 2026-11-30 that the `Contact` form's dashboard lists submissions.
- Free plan: 250 submissions a month, after which submissions are refused until the next month. Captcha options other than hCaptcha, domain restriction, CC, autoresponder, attachments and webhooks are paid. Servers are in the US (US-East).

## Goals / Non-Goals

**Goals:**
- A visitor with JavaScript off can send a message that reaches the owner's inbox and the Web3Forms dashboard, then lands on the site's confirmation page.
- Every part of the wiring is in the built HTML and checked at build time.
- No change to the hosting configuration.

**Non-Goals:**
- Handling Web3Forms' error responses on the site. Without JavaScript, the visitor sees Web3Forms' own page when a submission is refused.
- Rate limiting or validation on the server beyond what Web3Forms does.
- Changing the visible form, its styles or the confirmation page.

## Decisions

### D1. A plain HTML POST to Web3Forms
The form's `action` becomes `https://api.web3forms.com/submit`, with `method="POST"`. The browser sends the fields straight to Web3Forms. Web3Forms emails the owner, stores the submission, and answers with a redirect to the confirmation page.

**Alternatives considered:**
- **Submitting with `fetch`.** The visitor would stay on the page, but it needs client JavaScript (forbidden by `site-platform`), and Web3Forms ignores `redirect` for script submissions.
- **Our own handler** (a DigitalOcean Function plus an email API such as Resend). It allows custom validation, rate limits and a reviewable spam store, but it adds server code, a second vendor and a secret. Revisit it if spam or the monthly limit becomes a problem, or if real inquiries are blocked.

### D2. The access key is committed in `src/site.config.ts`
`site.config.ts` gains a `contactForm` entry:
- `endpoint`: `https://api.web3forms.com/submit`
- `accessKey`: `7c97b834-58ff-4e47-af67-63c93c52cdeb` (the `Contact` form)
- `subject`: `Website inquiry: Elevation Code Works`, today's subject
- `fromName`: `Elevation Code Works website`

The page reads these values, so rotating the key is a one-line change.

**Alternative considered:** a build-time environment variable in `.do/app.yaml`. It would hide nothing, because the key ships in the HTML, and the repository is public either way. It would also need a DigitalOcean config change and leave local builds without a working form.

### D3. Redirect to the production confirmation page, always absolute
`redirect` is `new URL('/contact/thanks/', PRODUCTION_ORIGIN)`, which is `https://elevationcode.works/contact/thanks/`, in every build. Web3Forms rejects relative URLs, and on Free the URL must match the domain the form was submitted from. The starter `ondigitalocean.app` address already redirects to the production hostname, so live visitors always submit from `elevationcode.works`.

A submission from a local preview counts as cross-domain, so it may not redirect. D8 covers how testing gets around that.

### D4. Field mapping
- The hidden fields, in this order: `access_key`, `subject`, `from_name`, `redirect`.
- `replyto` is omitted, because Web3Forms falls back to the `email` field, which keeps its name.
- The visible field names stay `name`, `email`, `business`, `service` and `message`. They label the values in the notification email, and nothing else depends on them.
- The form's `name="contact"` attribute is Netlify's form identifier, so it goes. All Netlify attributes and fields are removed.

### D5. The trap field is a `botcheck` checkbox in the existing hidden wrapper
`<p hidden><label>Leave this box unchecked <input type="checkbox" name="botcheck" /></label></p>` replaces the `bot-field` text input:
- The `hidden` attribute keeps the field out of the layout, the tab order and the accessibility tree, as before.
- It needs no inline `style` (the site check bans raw values) and no class.

Web3Forms calls the honeypot deprecated. The owner chose it plus the server filter over hCaptcha on 2026-11-30. hCaptcha would need `web3forms.com/client/script.js`, which would fail `platform/client-script` and break the form with JavaScript off. It can also show visitors a challenge, which the spec rules out.

### D6. A site-check rule for the form's wiring
A new rule, `contact/form-wiring`, lives in `integrations/site-check/rules/contact.ts` and is registered in `rules/index.ts`. It reads `dist/contact/index.html` and reports a violation when any of these fails:
- The page has exactly one `form`, with `method="post"` (any case) and `action` equal to `https://api.web3forms.com/submit`.
- There is a hidden `access_key` input with a non-empty value.
- There is a hidden `redirect` input whose value is `${productionOrigin}/contact/thanks/`.
- There is a `botcheck` checkbox with an ancestor carrying the `hidden` attribute.

A second rule, `contact/no-netlify-forms`, fails any built page that contains `data-netlify`, `netlify-honeypot`, a `form-name` field or a `bot-field` field.

Both rules get unit tests in `contact.test.ts`, in the style of the existing rule tests: a passing page, then one failing page per condition. The README's rule table gains their rows.

The literal endpoint in the rule is intentional. It's a second source, so editing the config can't quietly break the form.

### D7. The data-use sentence
New copy: "I use your message only to reply to you. It goes through Web3Forms, a form service that stores it and screens it for spam, and it’s never shared for marketing." It keeps the old sentence's shape and typographic apostrophe, and passes the brand-copy rules (no banned words).

### D8. How it is verified
1. **Build and tests:** `npm test` and `npm run build`, with the new rules running inside the build. Then `npm run audit` for Lighthouse and axe on the Contact page.
2. **After merge, delivery:** the owner sends one test message, starting `TEST`, from `https://elevationcode.works/contact/` in their own browser with JavaScript blocked. Check that the visitor lands on `/contact/thanks/`, and that the email arrives:
   - with the subject and sender name from D2
   - with every field
   - with reply-to set to the test email address
   - listed in the `Contact` dashboard
3. **After merge, trap:** the owner removes `hidden` from the trap's wrapper in DevTools, ticks the box and sends a test. No email should arrive.

**Changed during implementation (2026-11-30):** the plan was to send these tests before merging, from the local preview and with `curl`. That proved impossible, and the owner chose to test only on the live site. The live form already failed with HTTP 400, so merging couldn't make it worse. Two things blocked the local tests:
- Web3Forms' Free plan refuses any request that doesn't come from a browser ("Use our API in client side… Pro plan is required").
- Cloudflare in front of `api.web3forms.com` answered an automated headless Chrome with a JavaScript challenge.

The details are in `verification.md`.

## Risks / Trade-offs

- **[A real inquiry is misjudged as spam and lost]** → Accepted by the owner (2026-11-30). There is no spam folder to recover it from. If a prospect reports a message that never arrived, revisit D1's alternative.
- **[Free plan limit of 250 a month]** → Far above expected volume. Past it, Web3Forms refuses submissions until the month resets. The README says where to see usage and that Pro raises the limit.
- **[The public key is used to spam the owner]** → Regenerate the key in the Web3Forms dashboard and update `site.config.ts`, or move to Pro and restrict the form to `elevationcode.works`.
- **[Cloudflare challenges real visitors with JavaScript off]** → An automated browser got "Enable JavaScript and cookies to continue" from `api.web3forms.com`. If real browsers with JavaScript off get it too, those visitors can't send a message, and the "Works without JavaScript" requirement fails. The live test (D8, step 2) checks this first. If it fails, revisit D1's alternative.
- **[A refused submission leaves the site]** → Without JavaScript, the visitor sees Web3Forms' page instead of ours. This only happens for spam or past the limit.
- **[The redirect stops working]** → Web3Forms decides "same domain" from the browser's request. If a later change sets `Referrer-Policy: no-referrer`, or Web3Forms changes its Free plan rules, visitors may stop returning to the site. The live test in D8 catches this today. The README notes the dependency.
- **[Web3Forms changes or retires its Free plan]** → The form would stop delivering without failing the build. The owner's dashboard and inbox are the signal, and D1's alternative is the fallback.

## Migration Plan

1. Merge to `main`. DigitalOcean builds and deploys automatically, with no app-spec change.
2. Run the live test (D8, step 4).
3. **Rollback:** revert the merge. That brings back the Netlify markup and a form that doesn't deliver, so rolling back only makes sense if the new form is worse than nothing (for example, if it sends visitors to a broken page).

## Open Questions

- **Retention:** Web3Forms lets each form set how long it keeps submissions. Should the `Contact` form keep the default? A shorter period fits minimal data handling, but anything under 30 days weakens the "no message is lost" guarantee. The owner can decide in the dashboard at any time. Neither choice changes the code.
