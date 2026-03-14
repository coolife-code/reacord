import type { ApiResponse } from '../types'
import { AppConfig } from './config'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, unknown>
  header?: Record<string, string>
}

function getToken(): string {
  return wx.getStorageSync('token') || ''
}

// 登录队列，避免重复登录
let isLoggingIn = false
let loginQueue: Array<{ resolve: (value: boolean) => void; reject: (reason?: any) => void }> = []

// 执行微信登录并获取 token
async function doLogin(): Promise<boolean> {
  if (isLoggingIn) {
    return new Promise((resolve, reject) => {
      loginQueue.push({ resolve, reject })
    })
  }

  isLoggingIn = true

  try {
    const { code } = await wx.login()
    const res = await new Promise<any>((resolve, reject) => {
      wx.request({
        url: `${AppConfig.baseUrl}/auth/login`,
        method: 'POST',
        data: { code },
        header: { 'Content-Type': 'application/json' },
        success: (res) => {
          if (res.statusCode === 200) {
            resolve(res.data)
          } else {
            reject(new Error('登录失败'))
          }
        },
        fail: reject
      })
    })

    if (res.data && res.data.token) {
      wx.setStorageSync('token', res.data.token)
      const app = getApp<any>()
      if (app && app.globalData) {
        app.globalData.token = res.data.token
        app.globalData.userInfo = res.data.user
      }
      // 通知队列中的请求
      loginQueue.forEach(({ resolve }) => resolve(true))
      loginQueue = []
      return true
    }
    throw new Error('登录失败：未获取到token')
  } catch (error) {
    loginQueue.forEach(({ reject }) => reject(error))
    loginQueue = []
    throw error
  } finally {
    isLoggingIn = false
  }
}

export async function request<T>(options: RequestOptions, timeout: number = 30000): Promise<T> {
  const { url, method = 'GET', data, header = {} } = options

  const token = getToken()
  if (token) {
    header['Authorization'] = `Bearer ${token}`
  }
  header['Content-Type'] = 'application/json'

  return new Promise((resolve, reject) => {
    const requestTask = wx.request({
      url: `${AppConfig.baseUrl}${url}`,
      method,
      data,
      header,
      timeout: timeout,
      success: async (res) => {
        if (res.statusCode === 200) {
          resolve(res.data as T)
        } else if (res.statusCode === 401) {
          // Token 无效，尝试重新登录
          try {
            await doLogin()
            // 重新发起请求
            const newToken = getToken()
            const newHeader = { ...header, 'Authorization': `Bearer ${newToken}` }
            wx.request({
              url: `${AppConfig.baseUrl}${url}`,
              method,
              data,
              header: newHeader,
              success: (retryRes) => {
                if (retryRes.statusCode === 200) {
                  resolve(retryRes.data as T)
                } else {
                  const response = retryRes.data as ApiResponse<unknown>
                  reject(new Error(response.message || '请求失败'))
                }
              },
              fail: (err) => reject(new Error(err.errMsg || '网络请求失败'))
            })
          } catch (loginError) {
            wx.removeStorageSync('token')
            reject(new Error('登录失败，请重试'))
          }
        } else {
          const response = res.data as ApiResponse<unknown>
          reject(new Error(response.message || '请求失败'))
        }
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

export function get<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'GET', data })
}

export function post<T>(url: string, data?: Record<string, unknown>, timeout?: number): Promise<T> {
  return request<T>({ url, method: 'POST', data }, timeout)
}

// 长超时请求（用于 AI 搜索等耗时操作）
export function postWithLongTimeout<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'POST', data }, 120000) // 2分钟超时
}

export function put<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'PUT', data })
}

export function del<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'DELETE', data })
}

export async function upload<T>(
  url: string,
  filePath: string,
  options: {
    name: string
    formData?: Record<string, string>
    header?: Record<string, string>
  }
): Promise<T> {
  const token = getToken()
  const header: Record<string, string> = {
    ...options.header,
  }
  if (token) {
    header['Authorization'] = `Bearer ${token}`
  }

  return new Promise((resolve, reject) => {
    const doUpload = (authHeader: Record<string, string>) => {
      wx.uploadFile({
        url: `${AppConfig.baseUrl}${url}`,
        filePath,
        name: options.name,
        formData: options.formData,
        header: authHeader,
        success: async (res) => {
          if (res.statusCode === 200) {
            try {
              const data = JSON.parse(res.data)
              resolve(data as T)
            } catch {
              resolve(res.data as unknown as T)
            }
          } else if (res.statusCode === 401) {
            // Token 无效，尝试重新登录
            try {
              await doLogin()
              const newToken = getToken()
              doUpload({ ...authHeader, 'Authorization': `Bearer ${newToken}` })
            } catch (loginError) {
              wx.removeStorageSync('token')
              reject(new Error('登录失败，请重试'))
            }
          } else {
            try {
              const data = JSON.parse(res.data)
              reject(new Error(data.message || '上传失败'))
            } catch {
              reject(new Error('上传失败'))
            }
          }
        },
        fail: (err) => {
          reject(new Error(err.errMsg || '上传失败'))
        },
      })
    }

    doUpload(header)
  })
}
