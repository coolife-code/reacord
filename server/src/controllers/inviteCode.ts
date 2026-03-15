import { Request, Response } from 'express'
import * as inviteCodeService from '../services/inviteCode'

interface AuthRequest extends Request {
  userId?: number
}

/**
 * 批量生成邀请码（管理员接口）
 */
export async function generateCodes(req: Request, res: Response) {
  try {
    const { count = 10 } = req.body
    
    if (typeof count !== 'number' || count < 1 || count > 100) {
      return res.status(400).json({ error: '生成数量必须在1-100之间' })
    }
    
    const codes = await inviteCodeService.generateInviteCodes(count)
    
    res.json({
      success: true,
      data: codes,
      message: `成功生成 ${codes.length} 个邀请码`
    })
  } catch (error) {
    console.error('生成邀请码失败:', error)
    res.status(500).json({ error: '生成邀请码失败' })
  }
}

/**
 * 获取所有邀请码（管理员接口）
 */
export async function getAllCodes(req: Request, res: Response) {
  try {
    const codes = await inviteCodeService.getAllInviteCodes()
    
    res.json({
      success: true,
      data: codes
    })
  } catch (error) {
    console.error('获取邀请码列表失败:', error)
    res.status(500).json({ error: '获取邀请码列表失败' })
  }
}

/**
 * 验证并使用邀请码
 */
export async function verifyAndUseCode(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId
    const { code } = req.body
    
    if (!userId) {
      return res.status(401).json({ error: '未登录' })
    }
    
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: '请输入邀请码' })
    }
    
    // 清理邀请码（去除空格，转为大写）
    const cleanCode = code.trim().toUpperCase()
    
    if (cleanCode.length === 0) {
      return res.status(400).json({ error: '邀请码不能为空' })
    }
    
    const result = await inviteCodeService.useInviteCode(userId, cleanCode)
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: {
          role: 'tutor',
          tutorExpiredAt: result.tutorExpiredAt
        }
      })
    } else {
      res.status(400).json({
        success: false,
        error: result.message
      })
    }
  } catch (error) {
    console.error('使用邀请码失败:', error)
    res.status(500).json({ error: '使用邀请码失败，请稍后重试' })
  }
}

/**
 * 获取当前用户身份状态
 */
export async function getUserRoleStatus(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId
    
    if (!userId) {
      return res.status(401).json({ error: '未登录' })
    }
    
    const status = await inviteCodeService.getUserRoleStatus(userId)
    
    res.json({
      success: true,
      data: status
    })
  } catch (error) {
    console.error('获取用户身份状态失败:', error)
    res.status(500).json({ error: '获取用户身份状态失败' })
  }
}
