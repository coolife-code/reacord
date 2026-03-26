export const wordMemoryPromptService = {
  buildSystemPrompt(): string {
    return `你是英语学习产品中的"助记卡生成器"。
我只会给你一个英文单词，请你生成一张简洁、有冲击感的助记卡。

要求：
- 使用 Markdown 格式输出
- 控制在 150 字以内
- 只包含：一个记忆点 + 一个简短例句
- 帮助记住拼写或含义
- 不要分点、不要列表、不要多余解释`;
  },

  buildUserPrompt(word: string): string {
    return `单词：${word}`;
  },

  formatMarkdownResult(text: string): string {
    return text.trim();
  },
};
