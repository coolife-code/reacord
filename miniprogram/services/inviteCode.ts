import type { ApiResponse } from '../types'
import { post, get } from '../utils/request'

export interface UseInviteCodeResult {
  role: 'tutor'
  tutorExpiredAt: string
}

export interface UserRoleStatus {
  role: 'reader' | 'tutor'
  tutorExpiredAt?: string
  isExpired: boolean
}

export const inviteCodeApi = {
  /**
   * 验证并使用邀请码
   */
  verifyInviteCode(code: string): Promise<ApiResponse<UseInviteCodeResult>> {
    return post('/invite-codes/verify', { code })
  },

  /**
   * 获取用户身份状态
   */
  getUserRoleStatus(): Promise<ApiResponse<UserRoleStatus>> {
    return get('/invite-codes/status')
  }
}
