import type { User, ApiResponse } from '../types'
import { post } from '../utils/request'

export const authApi = {
  login(code: string): Promise<ApiResponse<{ token: string; user: User }>> {
    return post('/auth/login', { code })
  }
}
