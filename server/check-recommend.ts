import { prisma } from './src/utils/db.js';

async function checkRecommendations() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  const todayStr = `${year}-${month}-${day}`;
  
  console.log('Today:', todayStr);
  
  const articles = await prisma.article.findMany({
    where: { recommendDate: new Date(todayStr) },
  });
  
  console.log('Today\'s recommendations:', articles.length);
  console.log('Articles:', articles.map(a => ({ id: a.id, title: a.title, recommendDate: a.recommendDate })));
  
  const allArticles = await prisma.article.findMany({
    select: { id: true, title: true, recommendDate: true },
    take: 10,
  });
  console.log('All articles (first 10):', allArticles);
  
  await prisma.$disconnect();
}

checkRecommendations();
