import { env } from '../utils/config.js';
import { prisma } from '../utils/db.js';
import { wordMemoryPromptService } from './ai/wordMemoryPromptService.js';
import { checkAndUpdateTutorStatus } from './inviteCode.js';

interface VolcengineChatResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

type WordMemoryCardRecord = Awaited<ReturnType<typeof prisma.wordMemoryCard.findUnique>>;

function mapCard(record: NonNullable<WordMemoryCardRecord>) {
  return {
    id: record.id,
    word_id: record.wordId,
    content_markdown: record.contentMarkdown,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  };
}

export class WordMemoryService {
  private bailianApiKey = env.bailian.apiKey;
  private bailianApiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

  private async ensureWordRecord(word: string) {
    const lowerWord = word.trim().toLowerCase();
    const existing = await prisma.word.findUnique({ where: { word: lowerWord } });
    if (existing) {
      return existing;
    }
    return prisma.word.create({
      data: {
        word: lowerWord,
      },
    });
  }

  private async generateMarkdown(word: string): Promise<string> {
    if (!this.bailianApiKey) {
      return `## ${word}：快速记忆\n\n- 联想：从拼写和读音建立画面。\n- 快记：${word} = 看到就想起词义。\n- 用法：放进一个你熟悉的句子里复述一遍。`;
    }

    const response = await fetch(this.bailianApiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.bailianApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'doubao-seed-1-6-lite-251015',
        messages: [
          {
            role: 'system',
            content: wordMemoryPromptService.buildSystemPrompt(),
          },
          {
            role: 'user',
            content: wordMemoryPromptService.buildUserPrompt(word),
          },
        ],
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI生成失败: ${response.status} ${errorText}`);
    }

    const data = (await response.json()) as VolcengineChatResponse;
    const content = data.choices[0]?.message?.content || '';
    return wordMemoryPromptService.formatMarkdownResult(content);
  }

  async getWordMemory(word: string) {
    const lowerWord = word.trim().toLowerCase();
    const wordRecord = await prisma.word.findUnique({ where: { word: lowerWord } });
    if (!wordRecord) {
      return null;
    }

    const record = await prisma.wordMemoryCard.findUnique({
      where: { wordId: wordRecord.id },
    });

    if (!record) {
      return null;
    }

    return mapCard(record);
  }

  async generateWordMemory(userId: number, word: string, forceRegenerate = false) {
    const roleStatus = await checkAndUpdateTutorStatus(userId);
    if (roleStatus.role !== 'tutor') {
      throw new Error('仅阅读导师可生成助记卡');
    }

    const lowerWord = word.trim().toLowerCase();
    const wordRecord = await this.ensureWordRecord(lowerWord);

    const existing = await prisma.wordMemoryCard.findUnique({
      where: { wordId: wordRecord.id },
    });

    if (existing && !forceRegenerate) {
      return mapCard(existing);
    }

    const markdown = await this.generateMarkdown(lowerWord);

    const record = await prisma.wordMemoryCard.upsert({
      where: { wordId: wordRecord.id },
      update: { contentMarkdown: markdown },
      create: {
        wordId: wordRecord.id,
        contentMarkdown: markdown,
      },
    });

    return mapCard(record);
  }
}

export const wordMemoryService = new WordMemoryService();
