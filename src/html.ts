const ALLOWED_TAGS = new Set(['a', 'code', 'i', 'strong'])
const LINK_ATTRIBUTES = new Set(['href', 'title'])

const HTML_ERROR =
  'Invalid HTML. Allowed tags: a, code, i, strong. A link may only have href and title.'

function attributesAllowed(tag: string, raw: string, selfClosing: boolean): boolean {
  let attrs = selfClosing ? raw.replace(/\/\s*$/, '') : raw
  attrs = attrs.trim()
  if (!attrs) return tag !== 'a'

  const seen = new Set<string>()
  let href = ''
  let rest = attrs

  while (rest.length > 0) {
    const match = /^([a-z]+)="([^"]*)"/.exec(rest)
    if (!match) return false

    const name = match[1]
    const allowed = tag === 'a' && LINK_ATTRIBUTES.has(name)
    if (!allowed || seen.has(name)) return false
    seen.add(name)
    if (name === 'href') href = match[2]

    rest = rest.slice(match[0].length).trim()
  }

  if (tag !== 'a') return true
  if (!seen.has('href')) return false

  try {
    const url = new URL(href)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function htmlError(html: string): string | null {
  if (!html.trim()) return 'Text is required'

  const stack: string[] = []
  const tags = /<\/?([a-zA-Z]+)([^<>]*)>/g
  let cursor = 0
  let match: RegExpExecArray | null

  while ((match = tags.exec(html))) {
    if (html.slice(cursor, match.index).includes('<')) return HTML_ERROR

    const name = match[1]
    if (!ALLOWED_TAGS.has(name)) return HTML_ERROR

    const token = match[0]
    const selfClosing = token.endsWith('/>')
    if (token.startsWith('</')) {
      if (match[2].trim() || stack.pop() !== name) return HTML_ERROR
    } else if (!attributesAllowed(name, match[2], selfClosing)) {
      return HTML_ERROR
    } else if (!selfClosing) {
      stack.push(name)
    }

    cursor = match.index + token.length
  }

  if (html.slice(cursor).includes('<') || stack.length > 0) return HTML_ERROR
  return null
}

export function sanitizeCommentHtml(html: string): string {
  const document = new DOMParser().parseFromString(
    `<div>${html}</div>`,
    'text/html',
  )
  const source = document.body.firstElementChild
  if (!source) return ''

  const clean = document.createElement('div')
  source.childNodes.forEach((node) => {
    const next = sanitizeNode(node)
    if (next) clean.append(next)
  })
  return clean.innerHTML
}

function sanitizeNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.textContent ?? '')
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null

  const element = node as Element
  const tag = element.tagName.toLowerCase()

  if (!ALLOWED_TAGS.has(tag)) {
    const fragment = document.createDocumentFragment()
    element.childNodes.forEach((child) => {
      const next = sanitizeNode(child)
      if (next) fragment.append(next)
    })
    return fragment
  }

  const safe = document.createElement(tag)
  if (tag === 'a') {
    const href = element.getAttribute('href') ?? ''
    if (/^(https?:|mailto:)/i.test(href)) {
      safe.setAttribute('href', href)
      safe.setAttribute('rel', 'nofollow noopener noreferrer')
      safe.setAttribute('target', '_blank')
    }
    const title = element.getAttribute('title')
    if (title) safe.setAttribute('title', title)
  }

  element.childNodes.forEach((child) => {
    const next = sanitizeNode(child)
    if (next) safe.append(next)
  })
  return safe
}
