import { prisma } from './src/utils/db.js';

async function cleanAndRegenerate() {
  console.log('Cleaning articles table...');
  
  await prisma.userArticle.deleteMany({});
  console.log('Deleted user_articles');
  
  await prisma.article.deleteMany({});
  console.log('Deleted articles');
  
  console.log('Table cleaned successfully!');
  
  await prisma.$disconnect();
}

cleanAndRegenerate().catch(console.error);
