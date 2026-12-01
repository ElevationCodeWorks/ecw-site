/**
 * Site-wide settings (design D5). Copy that belongs to a single page lives in
 * src/content/; this file holds values shared across pages and metadata.
 */

/** A question the owner still needs to answer before launch. Never rendered. */
export interface Pending {
  question: string
}

/** The canonical origin. Every canonical URL and sitemap entry uses it. */
export const PRODUCTION_ORIGIN = 'https://elevationcode.works'

export const site = {
  brandName: 'Elevation Code Works',
  brandLine: 'AI-powered, human-driven',
  location: { city: 'Denver', region: 'CO', regionName: 'Colorado' },
  /** Appended to every page title except Home. */
  titleSuffix: ' | Elevation Code Works',
  /** Promised on the contact confirmation page. */
  replyTime: 'within 48 hours'
} as const

export const founder = {
  name: 'Tejen Shrestha',
  title: 'Founder & CEO'
  // No `sameAs` profile links (owner decision 2026-11-12).
} as const

/**
 * The Contact page's form posts to Web3Forms (web3forms-contact design D1, D2).
 * The access key is public by design: it ships in the page's HTML, and it can
 * only send the owner email. Rotate it in the Web3Forms dashboard if abused.
 */
export const contactForm = {
  /** Where the form posts. */
  endpoint: 'https://api.web3forms.com/submit',
  /** The owner's Web3Forms form named `Contact`. */
  accessKey: '7c97b834-58ff-4e47-af67-63c93c52cdeb',
  /** Subject line of the notification email. */
  subject: 'Website inquiry: Elevation Code Works',
  /** Sender name on the notification email. */
  fromName: 'Elevation Code Works website'
} as const

export const nav = [
  { label: 'Services', href: '/services/' },
  { label: 'Work', href: '/work/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' }
] as const

/** Open owner questions about site-wide settings (see `npm run release-check`). */
export const pending: Pending[] = []
