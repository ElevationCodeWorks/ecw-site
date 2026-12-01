import { test } from 'node:test'
import assert from 'node:assert/strict'
import { siteCheckConfig as config } from '../../../site-check.config.ts'
import { htmlInputs } from '../test-helpers.ts'
import { CONTACT_PAGE, formWiring, noNetlifyForms } from './contact.ts'

interface FormParts {
  method?: string
  action?: string
  key?: string
  redirect?: string
  trap?: string
}

/** A Contact form, wired correctly unless a part is overridden. */
function contactForm(parts: FormParts = {}): string {
  const {
    method = 'POST',
    action = 'https://api.web3forms.com/submit',
    key = '<input type="hidden" name="access_key" value="abc-123">',
    redirect = '<input type="hidden" name="redirect" value="https://elevationcode.works/contact/thanks/">',
    trap = '<p hidden><label>Leave this box unchecked <input type="checkbox" name="botcheck"></label></p>'
  } = parts
  return [
    `<form method="${method}" action="${action}">`,
    key,
    '<input type="hidden" name="subject" value="Website inquiry">',
    redirect,
    trap,
    '<label for="email">Email</label> <input id="email" name="email" type="email" required>',
    '<button type="submit">Send message</button>',
    '</form>'
  ].join('\n')
}

const wiring = (body: string, file = CONTACT_PAGE) =>
  formWiring(htmlInputs(body, file), config)

const netlify = (body: string) => noNetlifyForms(htmlInputs(body), config)

test('form wiring: a correctly wired Contact form passes', () => {
  assert.deepEqual(wiring(contactForm()), [])
  assert.deepEqual(wiring(contactForm({ method: 'post' })), [])
})

test('form wiring: a missing Contact page fails', () => {
  const result = wiring(contactForm(), 'dist/index.html')
  assert.equal(result.length, 1)
  assert.equal(result[0].text, '(missing)')
})

test('form wiring: no form, or more than one, fails', () => {
  assert.equal(wiring('<p>No form here</p>').length, 1)
  assert.equal(wiring(contactForm() + contactForm()).length, 1)
})

test('form wiring: the wrong action or method fails', () => {
  assert.equal(wiring(contactForm({ action: '/contact/thanks/' })).length, 1)
  assert.equal(
    wiring(contactForm({ action: 'http://api.web3forms.com/submit' })).length,
    1
  )
  assert.equal(wiring(contactForm({ method: 'GET' })).length, 1)
})

test('form wiring: a missing, empty or visible access key fails', () => {
  assert.equal(wiring(contactForm({ key: '' })).length, 1)
  assert.equal(
    wiring(
      contactForm({
        key: '<input type="hidden" name="access_key" value=" ">'
      })
    ).length,
    1
  )
  assert.equal(
    wiring(contactForm({ key: '<input name="access_key" value="abc-123">' }))
      .length,
    1
  )
})

test('form wiring: a missing, relative or wrong-origin redirect fails', () => {
  for (const redirect of [
    '',
    '<input type="hidden" name="redirect" value="/contact/thanks/">',
    '<input type="hidden" name="redirect" value="https://king-prawn-app.ondigitalocean.app/contact/thanks/">',
    '<input type="hidden" name="redirect" value="https://elevationcode.works/contact/">'
  ]) {
    const result = wiring(contactForm({ redirect }))
    assert.equal(result.length, 1, redirect)
    assert.match(result[0].message ?? '', /redirect/)
  }
})

test('form wiring: a missing, visible or non-checkbox trap fails', () => {
  for (const trap of [
    '',
    '<p><label>Leave this box unchecked <input type="checkbox" name="botcheck"></label></p>',
    '<p hidden><label>Leave this field empty <input name="botcheck"></label></p>'
  ]) {
    const result = wiring(contactForm({ trap }))
    assert.equal(result.length, 1, trap)
    assert.match(result[0].message ?? '', /botcheck/)
  }
})

test('no Netlify forms: a Web3Forms form passes', () => {
  assert.deepEqual(netlify(contactForm()), [])
})

test('no Netlify forms: Netlify attributes and fields fail', () => {
  assert.equal(
    netlify('<form name="contact" method="POST" data-netlify="true"></form>')
      .length,
    1
  )
  assert.equal(
    netlify('<form method="POST" netlify netlify-honeypot="bot-field"></form>')
      .length,
    1
  )
  assert.equal(
    netlify('<input type="hidden" name="form-name" value="contact">').length,
    1
  )
  assert.equal(
    netlify('<p hidden><label>Empty <input name="bot-field"></label></p>')
      .length,
    1
  )
})
