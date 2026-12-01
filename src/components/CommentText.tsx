import { sanitizeCommentHtml } from '../html'

export default function CommentText({ text }: { text: string }) {
  return (
    <div
      className="comment-text"
      dangerouslySetInnerHTML={{ __html: sanitizeCommentHtml(text) }}
    />
  )
}
