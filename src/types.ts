export type SortBy = 'username' | 'email' | 'createdAt'
export type SortOrder = 'ASC' | 'DESC'

export interface Author {
  id: string
  username: string
  email: string
  homepage: string | null
}

export interface Attachment {
  id: string
  commentId: string
  originalName: string
  mimeType: string
  size: number
}

export interface Comment {
  id: string
  userId: string
  parentId: string | null
  text: string
  createdAt: string
  updatedAt: string
  author: Author
  replies: Comment[]
  attachments: Attachment[]
}

export interface CommentsMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface CommentsResponse {
  data: Comment[]
  meta: CommentsMeta
}

export interface CaptchaResponse {
  captchaId: string
  image: string
}
