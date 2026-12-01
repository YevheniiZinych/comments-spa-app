import axios from 'axios'
import type {
  CaptchaResponse,
  CommentsResponse,
  SortBy,
  SortOrder,
} from './types'

const API_ORIGIN = 'https://comments-api-m5oh.onrender.com'

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(new Error(readError(error))),
)

export async function getComments(
  page: number,
  sortBy: SortBy,
  order: SortOrder,
): Promise<CommentsResponse> {
  const { data } = await api.get<CommentsResponse>('/comments', {
    params: { page, sortBy, order },
  })
  return data
}

export async function getCaptcha(): Promise<CaptchaResponse> {
  const { data } = await api.get<CaptchaResponse>('/captcha')
  return data
}

export async function createComment(body: FormData): Promise<void> {
  await api.post('/comments', body)
}

export async function getUploadText(id: string): Promise<string> {
  const { data } = await api.get<string>(`/uploads/${id}`, {
    responseType: 'text',
  })
  return data
}

export function uploadUrl(id: string): string {
  return `${API_ORIGIN}/api/uploads/${id}`
}

function readError(error: unknown): string {
  if (!axios.isAxiosError<{ message?: string | string[] }>(error)) {
    return error instanceof Error ? error.message : 'Request failed'
  }

  const message = error.response?.data?.message
  if (Array.isArray(message)) return message.join(' ')
  if (typeof message === 'string' && message) return message
  return error.message || `Request failed (${error.response?.status ?? 0})`
}
