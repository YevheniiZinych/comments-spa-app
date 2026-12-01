import { useEffect, useRef, useState, type FormEvent } from 'react'
import toast from 'react-hot-toast'
import { createComment, getCaptcha } from '../api'
import { joinPresence } from '../presence'
import { formatDate, safeHttpUrl } from '../format'
import { htmlError } from '../html'
import type { Comment } from '../types'
import { USERNAME_PATTERN, validateFile, validateForm } from '../validation'
import CommentText from './CommentText'
import Modal from './Modal'

export default function CommentForm({
  replyTo,
  onCreated,
}: {
  replyTo: Comment | null
  onCreated: (parentId: string | null) => void
}) {
  const textRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [homepage, setHomepage] = useState('')
  const [text, setText] = useState('')
  const [captchaText, setCaptchaText] = useState('')
  const [captchaId, setCaptchaId] = useState('')
  const [captchaImage, setCaptchaImage] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<
    { kind: 'image'; url: string } | { kind: 'text'; text: string } | null
  >(null)
  const previewUrl = useRef<string | null>(null)
  const fileRequest = useRef(0)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [messagePreviewAt, setMessagePreviewAt] = useState<string | null>(null)
  const [attachmentOpen, setAttachmentOpen] = useState(false)

  async function loadCaptcha() {
    try {
      const captcha = await getCaptcha()
      setCaptchaId(captcha.captchaId)
      setCaptchaImage(captcha.image)
      setCaptchaText('')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Failed to load CAPTCHA'
      setError(message)
      toast.error(message)
    }
  }

  useEffect(() => {
    let ignore = false
    getCaptcha()
      .then((captcha) => {
        if (ignore) return
        setCaptchaId(captcha.captchaId)
        setCaptchaImage(captcha.image)
        setCaptchaText('')
      })
      .catch((reason: unknown) => {
        if (ignore) return
        const message = reason instanceof Error ? reason.message : 'Failed to load CAPTCHA'
        setError(message)
        toast.error(message)
      })
    return () => {
      ignore = true
    }
  }, [])

  function insertTag(tag: 'i' | 'strong' | 'code' | 'a') {
    const field = textRef.current
    const start = field?.selectionStart ?? text.length
    const end = field?.selectionEnd ?? text.length
    const selected = text.slice(start, end)
    let snippet = `<${tag}>${selected}</${tag}>`

    if (tag === 'a') {
      const href = window.prompt('Link URL')
      if (!href) return
      const title = window.prompt('Title, optional') ?? ''
      const titleAttr = title.trim() ? ` title="${title.trim().replaceAll('"', '')}"` : ''
      snippet = `<a href="${href.trim().replaceAll('"', '')}"${titleAttr}>${selected || 'link'}</a>`
    }

    setText(text.slice(0, start) + snippet + text.slice(end))
  }

  function openMessagePreview() {
    const problem = htmlError(text)
    if (problem) {
      setError(problem)
      toast.error(problem)
      return
    }
    setError('')
    setAttachmentOpen(false)
    setMessagePreviewAt(new Date().toISOString())
  }

  function closeMessagePreview() {
    setAttachmentOpen(false)
    setMessagePreviewAt(null)
  }

  function clearFilePreview() {
    if (previewUrl.current) {
      URL.revokeObjectURL(previewUrl.current)
      previewUrl.current = null
    }
    setFilePreview(null)
  }

  useEffect(() => {
    return () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current)
    }
  }, [])

  async function onFile(next: File | null) {
    const requestId = ++fileRequest.current
    clearFilePreview()
    if (!next) {
      setFile(null)
      return
    }
    const problem = validateFile(next)
    if (problem) {
      setError(problem)
      toast.error(problem)
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    setError('')
    setFile(next)
    const name = next.name.toLowerCase()
    if (name.endsWith('.txt') || next.type.startsWith('text/')) {
      const text = await next.text()
      if (fileRequest.current !== requestId) return
      setFilePreview({ kind: 'text', text })
      return
    }
    const url = URL.createObjectURL(next)
    previewUrl.current = url
    setFilePreview({ kind: 'image', url })
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateForm({ username, email, homepage, text, captchaText, file })
    if (problem) {
      setError(problem)
      toast.error(problem)
      return
    }

    const body = new FormData()
    body.set('username', username.trim())
    body.set('email', email.trim())
    if (homepage.trim()) body.set('homepage', homepage.trim())
    body.set('text', text)
    body.set('captchaId', captchaId)
    body.set('captchaText', captchaText.trim())
    if (replyTo) body.set('parentId', replyTo.id)
    if (file) body.set('file', file)

    setSending(true)
    setError('')
    try {
      await createComment(body)
      toast.success(replyTo ? 'Reply sent' : 'Comment sent')
      setText('')
      setFile(null)
      clearFilePreview()
      if (fileRef.current) fileRef.current.value = ''
      onCreated(replyTo?.id ?? null)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Failed to save comment'
      setError(message)
      toast.error(message)
      await loadCaptcha()
    } finally {
      setSending(false)
    }
  }

  const homepageUrl = safeHttpUrl(homepage.trim() || null)
  const previewName = username.trim() || 'User Name'
  const previewEmail = email.trim() || 'E-mail'

  return (
    <>
    <form id="comment-form" className="form" onSubmit={(event) => void onSubmit(event)}>
      <h2>{replyTo ? `Reply to ${replyTo.author.username}` : 'Add a comment'}</h2>

      <label>
        User Name
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          onBlur={() => joinPresence(username)}
          required
          maxLength={100}
          pattern={USERNAME_PATTERN}
          title="Latin, Russian or Ukrainian letters and numbers"
          autoComplete="username"
        />
      </label>
      <label>
        E-mail
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          maxLength={255}
          autoComplete="email"
        />
      </label>
      <label>
        Home page
        <input
          type="url"
          value={homepage}
          onChange={(event) => setHomepage(event.target.value)}
          maxLength={255}
          placeholder="https://"
        />
      </label>
      <div className="field">
        <span>Text</span>
        <div className="toolbar">
          <button type="button" onClick={() => insertTag('i')}>
            [i]
          </button>
          <button type="button" onClick={() => insertTag('strong')}>
            [strong]
          </button>
          <button type="button" onClick={() => insertTag('code')}>
            [code]
          </button>
          <button type="button" onClick={() => insertTag('a')}>
            [a]
          </button>
        </div>
        <textarea
          ref={textRef}
          value={text}
          aria-label="Text"
          onChange={(event) => setText(event.target.value)}
          required
          rows={5}
        />
      </div>

      <label>
        File
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.gif,.txt,image/jpeg,image/png,image/gif,text/plain"
          onChange={(event) => void onFile(event.target.files?.[0] ?? null)}
        />
      </label>
      {filePreview && (
        <div className="preview">
          <span>{file?.name}</span>
          {filePreview.kind === 'image' ? (
            <img src={filePreview.url} alt={file?.name ?? 'Selected image'} />
          ) : (
            <pre>{filePreview.text}</pre>
          )}
        </div>
      )}

      <div className="captcha">
        {captchaImage && <img src={captchaImage} alt="CAPTCHA" />}
        <label>
          CAPTCHA
          <input
            value={captchaText}
            onChange={(event) => setCaptchaText(event.target.value)}
            required
            minLength={6}
            maxLength={6}
            pattern="[A-Za-z0-9]{6}"
            autoComplete="off"
          />
        </label>
        <button type="button" onClick={() => void loadCaptcha()}>
          New CAPTCHA
        </button>
      </div>

      {error && <p className="message error">{error}</p>}
      <div className="form-actions">
        <button type="button" onClick={openMessagePreview}>
          Preview
        </button>
        <button type="submit" disabled={sending || !captchaId}>
          {sending ? 'Sending…' : 'Send'}
        </button>
      </div>
    </form>
    {messagePreviewAt && (
      <Modal
        stacked
        title="Preview"
        onClose={attachmentOpen ? () => setAttachmentOpen(false) : closeMessagePreview}
      >
        <div className="modal-preview">
          {replyTo ? (
            <article className="comment comment-reply">
              <p className="reply-meta">
                <strong>{previewName}</strong>
                {email.trim() ? (
                  <a href={`mailto:${email.trim()}`}>{email.trim()}</a>
                ) : (
                  <span>{previewEmail}</span>
                )}
                <time dateTime={messagePreviewAt}>{formatDate(messagePreviewAt)}</time>
              </p>
              <PreviewBody
                text={text}
                homepageUrl={homepageUrl}
                file={file}
                filePreview={filePreview}
                onOpenFile={() => setAttachmentOpen(true)}
              />
            </article>
          ) : (
            <article className="thread">
              <div className="root-meta">
                <span>{previewName}</span>
                {email.trim() ? (
                  <a href={`mailto:${email.trim()}`}>{email.trim()}</a>
                ) : (
                  <span>{previewEmail}</span>
                )}
                <time dateTime={messagePreviewAt}>{formatDate(messagePreviewAt)}</time>
              </div>
              <div className="comment comment-root">
                <PreviewBody
                  text={text}
                  homepageUrl={homepageUrl}
                  file={file}
                  filePreview={filePreview}
                  onOpenFile={() => setAttachmentOpen(true)}
                />
              </div>
            </article>
          )}
        </div>
      </Modal>
    )}
    {attachmentOpen && file && filePreview && (
      <div
        className="lightbox"
        onClick={(event) => {
          event.stopPropagation()
          setAttachmentOpen(false)
        }}
      >
        <div className="lightbox-card" onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => setAttachmentOpen(false)}>
            Close
          </button>
          {filePreview.kind === 'text' ? (
            <pre>{filePreview.text}</pre>
          ) : (
            <img src={filePreview.url} alt={file.name} />
          )}
        </div>
      </div>
    )}
    </>
  )
}

function PreviewBody({
  text,
  homepageUrl,
  file,
  filePreview,
  onOpenFile,
}: {
  text: string
  homepageUrl: string | null
  file: File | null
  filePreview: { kind: 'image'; url: string } | { kind: 'text'; text: string } | null
  onOpenFile: () => void
}) {
  return (
    <>
      <CommentText text={text} />
      {homepageUrl && (
        <p className="homepage">
          <span>Home page</span>
          <a href={homepageUrl} target="_blank" rel="noreferrer">
            {homepageUrl}
          </a>
        </p>
      )}
      {file && filePreview && (
        <ul className="files">
          <li>
            {filePreview.kind === 'image' ? (
              <button type="button" className="thumb" onClick={onOpenFile}>
                <img src={filePreview.url} alt={file.name} />
              </button>
            ) : (
              <button type="button" onClick={onOpenFile}>
                {file.name}
              </button>
            )}
          </li>
        </ul>
      )}
    </>
  )
}
