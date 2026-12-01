import { useState } from 'react'
import toast from 'react-hot-toast'
import { getUploadText, uploadUrl } from '../api'
import type { Attachment } from '../types'

export default function FilePreview({ file }: { file: Attachment }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [fileError, setFileError] = useState('')
  const isText =
    file.mimeType.startsWith('text/') || file.originalName.toLowerCase().endsWith('.txt')

  async function openFile() {
    setOpen(true)
    if (!isText || text) return
    try {
      setText(await getUploadText(file.id))
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Failed to open file'
      setFileError(message)
      toast.error(message)
    }
  }

  return (
    <>
      {isText ? (
        <button type="button" onClick={() => void openFile()}>
          {file.originalName}
        </button>
      ) : (
        <button type="button" className="thumb" onClick={() => setOpen(true)}>
          <img src={uploadUrl(file.id)} alt={file.originalName} />
        </button>
      )}
      {open && (
        <div className="lightbox" onClick={() => setOpen(false)}>
          <div className="lightbox-card" onClick={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
            {isText ? (
              <pre>{fileError || text || 'Loading…'}</pre>
            ) : (
              <img src={uploadUrl(file.id)} alt={file.originalName} />
            )}
          </div>
        </div>
      )}
    </>
  )
}
