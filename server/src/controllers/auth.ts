import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/db.js';
import { env } from '../utils/config.js';
import { AuthRequest } from '../middlewares/auth.js';
import * as inviteCodeService from '../services/inviteCode.js';

interface WxLoginResponse {
  openid: string;
  session_key: string;
}

async function code2Session(code: string): Promise<WxLoginResponse> {
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${env.wx.appid}&secret=${env.wx.secret}&js_code=${code}&grant_type=authorization_code`;
  const response = await fetch(url);
  return response.json() as Promise<WxLoginResponse>;
}

export const login = async (req: AuthRequest, res: Response) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({ error: '缺少code参数' });
  }

  try {
    const { openid } = await code2Session(code);

    let user = await prisma.user.findUnique({ where: { openid } });

    if (!user) {
      user = await prisma.user.create({ data: { openid } });
    }

    // 检查并更新阅读导师身份状态
    const roleStatus = await inviteCodeService.checkAndUpdateTutorStatus(user.id);

    const token = jwt.sign({ userId: user.id }, env.jwtSecret, { expiresIn: '7d' });

    res.json({
      data: {
        token,
        user: {
          id: user.id,
          openid: user.openid,
          nickname: user.nickname,
          role: roleStatus.role,
          tutor_expired_at: roleStatus.tutorExpiredAt,
          created_at: user.createdAt,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: '登录失败' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    return res.status(404).json({ error: '用户不存在' });
  }

  // 检查并更新阅读导师身份状态
  const roleStatus = await inviteCodeService.checkAndUpdateTutorStatus(user.id);

  res.json({
    id: user.id,
    openid: user.openid,
    nickname: user.nickname,
    role: roleStatus.role,
    tutor_expired_at: roleStatus.tutorExpiredAt,
    created_at: user.createdAt,
  });
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  const { nickname } = req.body;
  
  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { nickname },
  });

  // 检查并更新阅读导师身份状态
  const roleStatus = await inviteCodeService.checkAndUpdateTutorStatus(user.id);
  
  res.json({
    id: user.id,
    openid: user.openid,
    nickname: user.nickname,
    role: roleStatus.role,
    tutor_expired_at: roleStatus.tutorExpiredAt,
    created_at: user.createdAt,
  });
};
