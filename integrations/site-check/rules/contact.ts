import type { HTMLElement } from 'node-html-parser'
import { parsePage } from '../html.ts'
import type { ParsedPage } from '../html.ts'
import type { Rule, Violation } from '../types.ts'

/** The built Contact page. */
export const CONTACT_PAGE = 'dist/contact/index.html'

/**
 * Web3Forms' submission endpoint. Kept literal here, apart from
 * `src/site.config.ts`, so an edit there can't quietly break the form
 * (web3forms-contact design D6).
 */
export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit'

/** Attributes and field names that only mean something to Netlify Forms. */
const NETLIFY_ATTRIBUTES = ['netlify', 'data-netlify', 'netlify-honeypot']
const NETLIFY_FIELDS = ['form-name', 'bot-field']

function violation(
  page: ParsedPage,
  el: HTMLElement | null,
  text: string,
  message: string
): Violation {
  return {
    rule: 'contact/form-wiring',
    file: page.file,
    line: el ? page.lineOf(el.range[0]) : 1,
    text,
    message
  }
}

/** Is this element inside one carrying the `hidden` attribute? */
function insideHidden(el: HTMLElement): boolean {
  let node = el.parentNode as HTMLElement | null
  while (node && typeof node.hasAttribute === 'function') {
    if (node.hasAttribute('hidden')) return true
    node = node.parentNode as HTMLElement | null
  }
  return false
}

/** Short source text for a report. */
const snippet = (el: HTMLElement) => el.outerHTML.split('\n')[0].slice(0, 80)

/**
 * The Contact form posts to Web3Forms with an access key, an absolute
 * redirect to the production confirmation page and a hidden trap checkbox
 * (contact-form spec; web3forms-contact design D1–D6). A broken form loses
 * messages without any error, so the build fails instead.
 */
export const formWiring: Rule = (inputs) => {
  const source = inputs.html.find((f) => f.file === CONTACT_PAGE)
  if (!source)
    return [
      {
        rule: 'contact/form-wiring',
        file: CONTACT_PAGE,
        line: 1,
        text: '(missing)',
        message: 'The Contact page must be built.'
      }
    ]

  const page = parsePage(source)
  const forms = page.root.querySelectorAll('form')
  if (forms.length !== 1)
    return [
      violation(
        page,
        forms[1] ?? null,
        `(${forms.length} forms)`,
        'The Contact page has exactly one form.'
      )
    ]

  const out: Violation[] = []
  const [form] = forms
  const method = (form.getAttribute('method') ?? '').toLowerCase()
  const action = form.getAttribute('action') ?? ''
  if (method !== 'post' || action !== WEB3FORMS_ENDPOINT)
    out.push(
      violation(
        page,
        form,
        snippet(form),
        `The form posts (method="POST") to ${WEB3FORMS_ENDPOINT}.`
      )
    )

  const field = (name: string) => form.querySelector(`input[name="${name}"]`)
  const isHiddenInput = (el: HTMLElement | null) =>
    (el?.getAttribute('type') ?? '').toLowerCase() === 'hidden'

  const key = field('access_key')
  if (!isHiddenInput(key) || !(key?.getAttribute('value') ?? '').trim())
    out.push(
      violation(
        page,
        key ?? form,
        key ? snippet(key) : '(no access_key)',
        'The form carries its Web3Forms key in a hidden access_key field.'
      )
    )

  const thanks = new URL('/contact/thanks/', inputs.productionOrigin).href
  const redirect = field('redirect')
  if (!isHiddenInput(redirect) || redirect?.getAttribute('value') !== thanks)
    out.push(
      violation(
        page,
        redirect ?? form,
        redirect ? snippet(redirect) : '(no redirect)',
        `A hidden redirect field sends visitors to ${thanks}. Web3Forms needs an absolute URL on the production domain.`
      )
    )

  const trap = field('botcheck')
  if (
    !trap ||
    (trap.getAttribute('type') ?? '').toLowerCase() !== 'checkbox' ||
    !insideHidden(trap)
  )
    out.push(
      violation(
        page,
        trap ?? form,
        trap ? snippet(trap) : '(no botcheck)',
        'The trap is a botcheck checkbox inside an element with the hidden attribute.'
      )
    )

  return out
}

/** No page carries Netlify Forms markup, which does nothing on DigitalOcean. */
export const noNetlifyForms: Rule = (inputs) =>
  inputs.html.flatMap((source) => {
    const page = parsePage(source)
    return page.root
      .querySelectorAll('*')
      .filter(
        (el) =>
          NETLIFY_ATTRIBUTES.some((a) => el.hasAttribute(a)) ||
          NETLIFY_FIELDS.includes(el.getAttribute('name') ?? '')
      )
      .map((el) => ({
        rule: 'contact/no-netlify-forms',
        file: page.file,
        line: page.lineOf(el.range[0]),
        text: snippet(el),
        message:
          'Netlify Forms markup does nothing on this host. The form posts to Web3Forms.'
      }))
  })

export const contactRules: Rule[] = [formWiring, noNetlifyForms]
