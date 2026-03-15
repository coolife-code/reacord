/**
 * 批量生成邀请码脚本 (JavaScript版本，用于生产环境)
 * 
 * 使用方法:
 * node scripts/generateInviteCodes.js --count=10
 * 
 * 或者在Docker环境中:
 * docker exec -e DATABASE_URL="mysql://reacord:ReacordDb123@mysql:3306/reacord" reacord-server node scripts/generateInviteCodes.js --count=10
 */

const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

function generateRandomString(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

async function generateInviteCodes(count = 10) {
  const codes = []
  
  console.log(`开始生成 ${count} 个邀请码...`)
  
  for (let i = 0; i < count; i++) {
    let code
    let isUnique = false
    let attempts = 0
    
    // 确保邀请码唯一
    while (!isUnique && attempts < 10) {
      code = generateRandomString(8).toUpperCase()
      const existing = await prisma.inviteCode.findUnique({
        where: { code }
      })
      if (!existing) {
        isUnique = true
        codes.push(code)
      }
      attempts++
    }
    
    if (!isUnique) {
      console.warn(`警告: 第 ${i + 1} 个邀请码生成失败，重试次数过多`)
    }
  }
  
  // 批量创建邀请码
  if (codes.length > 0) {
    await prisma.inviteCode.createMany({
      data: codes.map(code => ({
        code,
        maxUses: 3,
        usedCount: 0,
        isActive: true
      }))
    })
  }
  
  return codes
}

async function main() {
  // 解析命令行参数
  const args = process.argv.slice(2)
  let count = 10
  
  for (const arg of args) {
    if (arg.startsWith('--count=')) {
      const value = parseInt(arg.split('=')[1], 10)
      if (!isNaN(value) && value > 0 && value <= 100) {
        count = value
      } else {
        console.error('错误: count 必须是 1-100 之间的数字')
        process.exit(1)
      }
    }
  }
  
  try {
    const codes = await generateInviteCodes(count)
    
    console.log('\n========================================')
    console.log(`成功生成 ${codes.length} 个邀请码`)
    console.log('========================================\n')
    
    codes.forEach((code, index) => {
      console.log(`${index + 1}. ${code}`)
    })
    
    console.log('\n每个邀请码可被 3 人使用')
    console.log('有效期: 180天')
    console.log('========================================\n')
    
  } catch (error) {
    console.error('生成邀请码失败:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
