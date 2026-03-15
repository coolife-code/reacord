import { config } from 'dotenv';
config();

export const env = {
  port: parseInt(process.env.PORT || '3000'),
  jwtSecret: process.env.JWT_SECRET || 'your-jwt-secret',
  serverUrl: process.env.SERVER_URL || 'http://localhost:3000',
  proxy: process.env.HTTPS_PROXY || process.env.HTTP_PROXY || '',
  
  wx: {
    appid: process.env.WX_APPID || '',
    secret: process.env.WX_SECRET || '',
  },
  
  database: {
    url: process.env.DATABASE_URL || '',
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  youdao: {
    appKey: process.env.YOUDAO_APP_KEY || '',
    appSecret: process.env.YOUDAO_APP_SECRET || '',
  },
  
  bailian: {
    apiKey: process.env.BAILIAN_API_KEY || '',
  },
  
  scrapingbee: {
    apiKey: process.env.SCRAPINGBEE_API_KEY || '',
  },
  
  tavily: {
    apiKey: process.env.TAVILY_API_KEY || '',
  },
};
