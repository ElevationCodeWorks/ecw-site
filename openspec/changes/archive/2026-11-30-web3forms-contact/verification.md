# Verification

## 4.1 Build, tests and audit (2026-11-30, branch `web3forms-contact`)

- `npm run fmt:check`: all files use Prettier code style.
- `npm test`: 187 tests, 187 pass. That includes 9 new tests in `integrations/site-check/rules/contact.test.ts` and `readme.test.ts`.
- `npm run build`: passes, with the site check (and the new `contact/` rules) running inside it.
- Deliberate break (task 3.2): with the `redirect` set to the relative `/contact/thanks/`, `npm run build` failed with `dist/contact/index.html:84  contact/form-wiring` ("A hidden redirect field sends visitors to https://elevationcode.works/contact/thanks/…"). Reverted, and the build passes again.
- `npm run audit` (`SITE_ENV=production`): **AUDIT PASSED**.

  | Page               | Performance | Accessibility | Best practices | SEO     | LCP    | CLS | TBT  |
  | ------------------ | ----------- | ------------- | -------------- | ------- | ------ | --- | ---- |
  | `/contact/`        | 100         | 100           | 100            | 100     | 752 ms | 0   | 0 ms |
  | `/contact/thanks/` | 100         | 100           | 100            | 63 [^1] | 752 ms | 0   | 0 ms |

  - axe (WCAG 2.2 AA): no violations on 64 page, viewport and scheme combinations.
  - `/contact/`: the keyboard checks pass in light and dark, and the reflow at 320 px, reduced-motion and no-JavaScript checks also pass.

[^1]: The thanks page is `noindex` on purpose, and the audit asserts the SEO category only on sitemap pages.

The built form (`dist/contact/index.html`) posts to `https://api.web3forms.com/submit`. Its hidden fields are `access_key`, `subject` ("Website inquiry: Elevation Code Works"), `from_name` ("Elevation Code Works website") and `redirect` (`https://elevationcode.works/contact/thanks/`). A `botcheck` checkbox sits inside a `<p hidden>` wrapper. The page's only script is its JSON-LD block.

## 4.2 / 4.3 Pre-merge submissions: findings (2026-12-01 01:59 UTC)

Nothing has been delivered yet. Both attempts below were stopped before they reached Web3Forms, so no email was sent and none of the monthly limit was used.

- **The automated browser is challenged by Cloudflare.** The test used Playwright with the local Chrome in headless mode (user agent `HeadlessChrome/158`) and JavaScript disabled, served `dist/` on `http://127.0.0.1:4410`, and submitted the form. The POST to `https://api.web3forms.com/submit` (Origin `http://127.0.0.1:4410`) returned **HTTP 403** from Cloudflare with the page "Enable JavaScript and cookies to continue": a bot challenge, which can't be passed with JavaScript off. The browser stayed on that page.
- **Requests from outside a browser are refused on the Free plan.** A plain `curl` request returns Web3Forms' own **HTTP 403**: `{"success": false, "message": "This method is not allowed. Use our API in client side or contact support with server IP address (Pro plan is required)"}`. The `curl` steps planned in design D8 (the delivery fallback and the trap test) can't run on Free.
- **Open question:** whether Cloudflare also challenges a real visitor's browser with JavaScript off, or only automation. Only a submission from a real browser can answer it.

## 5.1 Merge and deploy (2026-12-01 02:05 UTC)

- PR #17 was merged as `12e6572`. DigitalOcean deployment `55a7f52c` (cause: the push of `12e6572` to `main`) is `ACTIVE`, 5/5.
- `curl -s https://elevationcode.works/contact/`: the form posts to `https://api.web3forms.com/submit`, with `access_key`, `redirect` set to `https://elevationcode.works/contact/thanks/`, and the `botcheck` trap. It has no `data-netlify` or `bot-field`, and the data-use sentence names Web3Forms.

## 5.2 Live delivery test (owner, 2026-12-01 UTC, after the deploy)

The owner sent a `TEST` message from `https://elevationcode.works/contact/` in their own browser, with JavaScript blocked for the site:

- After Send, the browser landed on `https://elevationcode.works/contact/thanks/`. There was no Cloudflare challenge and no Web3Forms page. The challenge seen in 4.2 only affected the automated browser, so "Works without JavaScript" holds for real visitors.
- One email arrived. Its subject was "Website inquiry: Elevation Code Works", and it carried name, email, business, service and message.
- Replying addressed the email typed into the form.
- The submission is listed under the `Contact` form in the Web3Forms dashboard.

## 5.3 Live trap test (owner, 2026-12-01 UTC)

The owner opened `https://elevationcode.works/contact/`, added the `checked` attribute to the hidden `botcheck` input in DevTools, and sent a `TEST trap` message. Web3Forms refused it and showed its own page: "Form submission failed! Honeypot Error. Botcheck field should be hidden and should not check." The submission failed, so nothing was delivered. As design D8 expects, a refused submission leaves the visitor on a Web3Forms page rather than the site's.

When the trap box is unhidden, it looks like a long empty rectangle and shows no tick. The form's field styling (`appearance: none`, full width) also applies to it. Visitors never see it, because it sits inside a `hidden` wrapper. To run this test again, add `checked` in DevTools rather than clicking the box.
