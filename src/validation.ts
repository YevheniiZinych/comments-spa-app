import { htmlError } from './html'

export const USERNAME_PATTERN = '[A-Za-z0-9А-Яа-яЁёІіЇїЄєҐґ]+'

export function validateForm(values: {
  username: string
  email: string
  homepage: string
  text: string
  captchaText: string
  file: File | null
}): string | null {
  if (!new RegExp(`^${USERNAME_PATTERN}$`).test(values.username.trim())) {
    return 'User Name must contain only letters and numbers'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    return 'E-mail format is invalid'
  }
  if (values.homepage.trim()) {
    try {
      const url = new URL(values.homepage.trim())
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return 'Home page must be a URL with http or https'
      }
    } catch {
      return 'Home page must be a URL with http or https'
    }
  }
  if (!/^[A-Za-z0-9]{6}$/.test(values.captchaText.trim())) {
    return 'CAPTCHA must be 6 Latin letters or numbers'
  }
  return htmlError(values.text) ?? (values.file ? validateFile(values.file) : null)
}

export function validateFile(file: File): string | null {
  const name = file.name.toLowerCase()
  if (name.endsWith('.txt')) {
    if (file.size > 100 * 1024) return 'TXT file must not exceed 100 KB'
    return null
  }
  if (/\.(jpe?g|png|gif)$/.test(name)) return null
  return 'Only JPG, GIF, PNG and TXT files are allowed'
}
