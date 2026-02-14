import { crawlerService } from './src/services/crawler.js';

const testUrls = [
  { name: 'BBC Future (Bilingual)', url: 'https://www.bbc.com/future/article/20160811-the-amazing-benefits-of-being-bilingual' },
  { name: 'National Geographic (Plastic)', url: 'https://www.nationalgeographic.com/environment/article/plastic-pollution' },
  { name: 'BBC Culture (Coffee)', url: 'https://www.bbc.com/culture/article/20131119-the-surprising-history-of-the-coffee-break' },
  { name: 'VOA Learning English', url: 'https://learningenglish.voanews.com/a/tips-for-taking-online-classes/5551190.html' },
  { name: 'Wired (TikTok)', url: 'https://www.wired.com/story/tiktok-algorithm/' },
  { name: 'Berkeley (Happiness)', url: 'https://greatergood.berkeley.edu/article/item/the_science_of_happiness' },
  { name: 'Verywell Mind (Body Language)', url: 'https://www.verywellmind.com/understand-body-language-and-facial-expressions-4147228' },
  { name: 'New Yorker (Reading)', url: 'https://www.newyorker.com/culture/cultural-comment/the-case-for-reading-fiction' },
];

async function runTests() {
  console.log('=== Crawler Service Test ===\n');
  
  const results: { name: string; url: string; success: boolean; title?: string; contentLength?: number; error?: string }[] = [];
  
  for (const test of testUrls) {
    console.log(`Testing: ${test.name}`);
    console.log(`URL: ${test.url}`);
    
    try {
      const result = await crawlerService.importArticle(test.url);
      console.log(`✓ Success: ${result.title}`);
      console.log(`  Content length: ${result.content.length} chars`);
      console.log(`  Source: ${result.source}`);
      results.push({
        name: test.name,
        url: test.url,
        success: true,
        title: result.title,
        contentLength: result.content.length,
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.log(`✗ Failed: ${errorMsg}`);
      results.push({
        name: test.name,
        url: test.url,
        success: false,
        error: errorMsg,
      });
    }
    
    console.log('');
  }
  
  console.log('\n=== Test Summary ===');
  const successCount = results.filter(r => r.success).length;
  console.log(`Total: ${results.length}`);
  console.log(`Success: ${successCount}`);
  console.log(`Failed: ${results.length - successCount}`);
  
  console.log('\n=== Results ===');
  results.forEach(r => {
    if (r.success) {
      console.log(`✓ ${r.name}: ${r.title} (${r.contentLength} chars)`);
    } else {
      console.log(`✗ ${r.name}: ${r.error}`);
    }
  });
  
  process.exit(0);
}

runTests().catch(console.error);
