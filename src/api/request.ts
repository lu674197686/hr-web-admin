const API_BASE = '/api'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export type RequestConfig = RequestInit & { successCodes?: number[] }

interface ErrorBody {
  detail?: string | { msg?: string }[]
  message?: string
}

async function resolveErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as ErrorBody

    if (typeof body.detail === 'string' && body.detail) return body.detail

    if (Array.isArray(body.detail)) {
      const messages = body.detail
        .map((item) => item.msg)
        .filter((msg): msg is string => Boolean(msg))
      if (messages.length) return messages.join('；')
    }

    if (body.message) return body.message
  } catch {
    // 响应不是 JSON 时使用默认提示
  }

  return fallback
}

export async function requestFull<T>(path: string, init?: RequestConfig): Promise<T> {
  const { successCodes = [2000], ...fetchInit } = init ?? {}

  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...fetchInit,
  })

  if (!response.ok) {
    throw new Error(await resolveErrorMessage(response, `请求失败（${response.status}）`))
  }

  const result = (await response.json()) as ApiResponse<unknown>

  if (!successCodes.includes(result.code)) {
    throw new Error(result.message || '请求失败')
  }

  return result as T
}

export async function request<T>(path: string, init?: RequestConfig): Promise<T> {
  const result = await requestFull<ApiResponse<T>>(path, init)
  return result.data
}
