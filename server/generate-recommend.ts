import { bailianService } from './src/services/bailian.js';

async function generateRecommendations() {
  console.log('Starting to generate recommendations...');
  const articleIds = await bailianService.generateDailyRecommend();
  console.log('Generated article IDs:', articleIds);
  process.exit(0);
}

generateRecommendations().catch(console.error);
