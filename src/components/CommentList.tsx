import { formatDate } from '../format'
import type { Comment, SortBy, SortOrder } from '../types'
import CommentCard from './CommentCard'
import Pagination from './Pagination'

const SORT_COLUMNS: { field: SortBy; label: string }[] = [
  { field: 'username', label: 'User Name' },
  { field: 'email', label: 'E-mail' },
  { field: 'createdAt', label: 'Date' },
]

export default function CommentList({
  comments,
  loading,
  error,
  page,
  totalPages,
  sortBy,
  order,
  onSort,
  onPage,
  onReply,
}: {
  comments: Comment[]
  loading: boolean
  error: string
  page: number
  totalPages: number
  sortBy: SortBy
  order: SortOrder
  onSort: (field: SortBy) => void
  onPage: (page: number) => void
  onReply: (comment: Comment) => void
}) {
  return (
    <section className="list" aria-busy={loading}>
      {error && <p className="message error">{error}</p>}
      {loading && <p className="message">Loading comments…</p>}
      {!loading && comments.length === 0 && !error && (
        <p className="message">No comments yet.</p>
      )}

      {comments.length > 0 && (
        <div className="table-wrap">
          <div className="sort-columns">
            {SORT_COLUMNS.map((column) => (
              <div
                key={column.field}
                role="columnheader"
                aria-sort={
                  sortBy === column.field
                    ? order === 'ASC'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                }
              >
                <button type="button" onClick={() => onSort(column.field)}>
                  {column.label}
                  {sortBy === column.field ? (order === 'ASC' ? ' ↑' : ' ↓') : ''}
                </button>
              </div>
            ))}
          </div>
          <table>
            {comments.map((comment) => (
              <tbody key={comment.id}>
                <tr className="thread-row">
                  <td colSpan={3}>
                    <article className="thread">
                      <div className="root-meta">
                        <span>{comment.author.username}</span>
                        <a href={`mailto:${comment.author.email}`}>{comment.author.email}</a>
                        <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
                      </div>
                      <CommentCard comment={comment} onReply={onReply} />
                    </article>
                  </td>
                </tr>
              </tbody>
            ))}
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPage={onPage} />
    </section>
  )
}
