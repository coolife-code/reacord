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

export function request<T>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, header = {} } = options
  
  const token = getToken()
  if (token) {
    header['Authorization'] = `Bearer ${token}`
  }
  header['Content-Type'] = 'application/json'

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${AppConfig.baseUrl}${url}`,
      method,
      data,
      header,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data as T)
        } else if (res.statusCode === 401) {
          wx.removeStorageSync('token')
          wx.reLaunch({ url: '/pages/library/index' })
          reject(new Error('未授权，请重新登录'))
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

export function post<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'POST', data })
}

export function put<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'PUT', data })
}

export function del<T>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'DELETE', data })
}

export function upload<T>(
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
    wx.uploadFile({
      url: `${AppConfig.baseUrl}${url}`,
      filePath,
      name: options.name,
      formData: options.formData,
      header,
      success: (res) => {
        if (res.statusCode === 200) {
          try {
            const data = JSON.parse(res.data)
            resolve(data as T)
          } catch {
            resolve(res.data as unknown as T)
          }
        } else if (res.statusCode === 401) {
          wx.removeStorageSync('token')
          wx.reLaunch({ url: '/pages/library/index' })
          reject(new Error('未授权，请重新登录'))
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
  })
}
