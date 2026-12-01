import { formatDate, safeHttpUrl } from '../format'
import type { Comment } from '../types'
import CommentText from './CommentText'
import FilePreview from './FilePreview'

export default function CommentCard({
  comment,
  onReply,
  nested = false,
}: {
  comment: Comment
  onReply: (comment: Comment) => void
  nested?: boolean
}) {
  const homepage = safeHttpUrl(comment.author.homepage)
  const replies = comment.replies ?? []

  return (
    <article className={nested ? 'comment comment-reply' : 'comment comment-root'}>
      {nested && (
        <p className="reply-meta">
          <strong>{comment.author.username}</strong>
          <a href={`mailto:${comment.author.email}`}>{comment.author.email}</a>
          <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
        </p>
      )}
      <CommentText text={comment.text} />
      {homepage && (
        <p className="homepage">
          <span>Home page</span>
          <a href={homepage} target="_blank" rel="noreferrer">
            {homepage}
          </a>
        </p>
      )}
      {(comment.attachments ?? []).length > 0 && (
        <ul className="files">
          {comment.attachments.map((file) => (
            <li key={file.id}>
              <FilePreview file={file} />
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="reply-button" onClick={() => onReply(comment)}>
        Reply
      </button>
      {replies.length > 0 && (
        <div className="replies">
          <p className="reply-count">
            {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
          </p>
          <ul>
            {replies.map((reply) => (
              <li key={reply.id}>
                <CommentCard comment={reply} onReply={onReply} nested />
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}
