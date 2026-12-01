import { useEffect, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { getComments } from './api'
import { subscribeComments, subscribePresence } from './presence'
import CommentForm from './components/CommentForm'
import CommentList from './components/CommentList'
import Modal from './components/Modal'
import type { Comment, CommentsMeta, SortBy, SortOrder } from './types'
import './App.css'

export default function App() {
  const [comments, setComments] = useState<Comment[]>([])
  const [meta, setMeta] = useState<CommentsMeta>({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState<SortBy>('createdAt')
  const [order, setOrder] = useState<SortOrder>('DESC')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [replyTo, setReplyTo] = useState<Comment | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [reload, setReload] = useState(0)
  const [online, setOnline] = useState(0)

  useEffect(() => {
    let ignore = false

    getComments(page, sortBy, order)
      .then((result) => {
        if (ignore) return
        setComments(result.data)
        setMeta(result.meta)
      })
      .catch((reason: unknown) => {
        if (ignore) return
        const message = reason instanceof Error ? reason.message : 'Failed to load comments'
        setError(message)
        toast.error(message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [page, sortBy, order, reload])

  useEffect(() => subscribePresence((presence) => setOnline(presence.count)), [])

  useEffect(() => subscribeComments(() => setReload((current) => current + 1)), [])

  function goToPage(next: number) {
    if (next === page) return
    setLoading(true)
    setError('')
    setPage(next)
  }

  function changeSort(field: SortBy) {
    setLoading(true)
    setError('')
    if (field === sortBy) {
      setOrder((current) => (current === 'ASC' ? 'DESC' : 'ASC'))
    } else {
      setSortBy(field)
      setOrder(field === 'createdAt' ? 'DESC' : 'ASC')
    }
    setPage(1)
  }

  function openForm(comment: Comment | null) {
    setReplyTo(comment)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setReplyTo(null)
  }

  function handleCreated(parentId: string | null) {
    closeForm()
    setLoading(true)
    setError('')
    if (!parentId && page !== 1) {
      setPage(1)
      return
    }
    setReload((current) => current + 1)
  }

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1>Comments</h1>
          <p className="online">
            <span className="online-dot" aria-hidden="true" />
            {online} online
          </p>
        </div>
        <button type="button" className="primary" onClick={() => openForm(null)}>
          Add a comment
        </button>
      </header>

      {formOpen && (
        <Modal
          title={replyTo ? `Reply to ${replyTo.author.username}` : 'Add a comment'}
          onClose={closeForm}
        >
          <CommentForm replyTo={replyTo} onCreated={handleCreated} />
        </Modal>
      )}
      <CommentList
        comments={comments}
        loading={loading}
        error={error}
        page={page}
        totalPages={meta.totalPages}
        sortBy={sortBy}
        order={order}
        onSort={changeSort}
        onPage={goToPage}
        onReply={openForm}
      />
      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 50 }}
        toastOptions={{ duration: 4000 }}
      />
    </main>
  )
}
