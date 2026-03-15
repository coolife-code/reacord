import { Router } from 'express'
import { auth } from '../middlewares/auth'
import * as inviteCodeController from '../controllers/inviteCode'

const router = Router()

// 公开接口（需要登录）
router.post('/verify', auth, inviteCodeController.verifyAndUseCode)
router.get('/status', auth, inviteCodeController.getUserRoleStatus)

// 管理员接口（需要登录，后期可添加管理员权限校验）
router.post('/generate', auth, inviteCodeController.generateCodes)
router.get('/', auth, inviteCodeController.getAllCodes)

export default router
