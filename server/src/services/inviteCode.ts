import { PrismaClient } from '@prisma/client'
import { generateRandomString } from '../utils/random'

const prisma = new PrismaClient()

const TUTOR_VALIDITY_DAYS = 180

export interface InviteCodeInfo {
  id: number
  code: string
  maxUses: number
  usedCount: number
  isActive: boolean
  createdAt: Date
}

export interface UseInviteCodeResult {
  success: boolean
  message: string
  tutorExpiredAt?: Date
}

/**
 * 批量生成邀请码
 * @param count 生成数量
 * @returns 生成的邀请码列表
 */
export async function generateInviteCodes(count: number = 10): Promise<string[]> {
  const codes: string[] = []
  
  for (let i = 0; i < count; i++) {
    let code: string
    let isUnique = false
    
    // 确保邀请码唯一
    while (!isUnique) {
      code = generateRandomString(8).toUpperCase()
      const existing = await prisma.inviteCode.findUnique({
        where: { code }
      })
      if (!existing) {
        isUnique = true
        codes.push(code)
      }
    }
  }
  
  // 批量创建邀请码
  await prisma.inviteCode.createMany({
    data: codes.map(code => ({
      code,
      maxUses: 3,
      usedCount: 0,
      isActive: true
    }))
  })
  
  return codes
}

/**
 * 获取所有邀请码
 */
export async function getAllInviteCodes(): Promise<InviteCodeInfo[]> {
  const codes = await prisma.inviteCode.findMany({
    orderBy: { createdAt: 'desc' }
  })
  
  return codes.map(code => ({
    id: code.id,
    code: code.code,
    maxUses: code.maxUses,
    usedCount: code.usedCount,
    isActive: code.isActive,
    createdAt: code.createdAt
  }))
}

/**
 * 验证邀请码是否有效
 */
export async function validateInviteCode(code: string): Promise<{ valid: boolean; message: string; inviteCodeId?: number }> {
  const inviteCode = await prisma.inviteCode.findUnique({
    where: { code }
  })
  
  if (!inviteCode) {
    return { valid: false, message: '邀请码不存在' }
  }
  
  if (!inviteCode.isActive) {
    return { valid: false, message: '邀请码已失效' }
  }
  
  if (inviteCode.usedCount >= inviteCode.maxUses) {
    return { valid: false, message: '邀请码使用次数已达上限' }
  }
  
  return { valid: true, message: '邀请码有效', inviteCodeId: inviteCode.id }
}

/**
 * 使用邀请码升级用户为阅读导师
 */
export async function useInviteCode(userId: number, code: string): Promise<UseInviteCodeResult> {
  // 验证邀请码
  const validation = await validateInviteCode(code)
  if (!validation.valid) {
    return { success: false, message: validation.message }
  }
  
  const inviteCodeId = validation.inviteCodeId!
  
  // 检查用户是否已经使用过这个邀请码
  const existingUsage = await prisma.inviteCodeUsage.findUnique({
    where: {
      codeId_userId: {
        codeId: inviteCodeId,
        userId
      }
    }
  })
  
  if (existingUsage) {
    return { success: false, message: '您已经使用过这个邀请码了' }
  }
  
  // 计算过期时间（180天后）
  const tutorExpiredAt = new Date()
  tutorExpiredAt.setDate(tutorExpiredAt.getDate() + TUTOR_VALIDITY_DAYS)
  
  // 使用事务确保数据一致性
  await prisma.$transaction(async (tx) => {
    // 更新邀请码使用次数
    await tx.inviteCode.update({
      where: { id: inviteCodeId },
      data: { usedCount: { increment: 1 } }
    })
    
    // 记录使用记录
    await tx.inviteCodeUsage.create({
      data: {
        codeId: inviteCodeId,
        userId,
        usedAt: new Date()
      }
    })
    
    // 更新用户角色和过期时间
    await tx.user.update({
      where: { id: userId },
      data: {
        role: 'tutor',
        tutorExpiredAt
      }
    })
  })
  
  return {
    success: true,
    message: '恭喜！您已成为阅读导师',
    tutorExpiredAt
  }
}

/**
 * 检查并更新用户阅读导师身份状态
 * 如果已过期，将角色重置为reader
 */
export async function checkAndUpdateTutorStatus(userId: number): Promise<{ role: string; tutorExpiredAt?: Date }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, tutorExpiredAt: true }
  })
  
  if (!user) {
    throw new Error('用户不存在')
  }
  
  // 如果是阅读导师且已过期
  if (user.role === 'tutor' && user.tutorExpiredAt && new Date() > user.tutorExpiredAt) {
    // 更新为阅读者
    await prisma.user.update({
      where: { id: userId },
      data: {
        role: 'reader',
        tutorExpiredAt: null
      }
    })
    
    return { role: 'reader' }
  }
  
  return {
    role: user.role,
    tutorExpiredAt: user.tutorExpiredAt || undefined
  }
}

/**
 * 获取用户身份状态（包含过期检查）
 */
export async function getUserRoleStatus(userId: number): Promise<{ role: string; tutorExpiredAt?: Date; isExpired: boolean }> {
  const result = await checkAndUpdateTutorStatus(userId)
  const isExpired = result.role === 'reader' && !result.tutorExpiredAt
  
  return {
    role: result.role,
    tutorExpiredAt: result.tutorExpiredAt,
    isExpired
  }
}
