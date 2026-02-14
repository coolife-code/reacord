interface FreeDictPhonetic {
  text: string;
  audio?: string;
}

interface FreeDictMeaning {
  partOfSpeech: string;
  definitions: { definition: string; example?: string }[];
}

interface FreeDictResponse {
  word: string;
  phonetic?: string;
  phonetics: FreeDictPhonetic[];
  meanings: FreeDictMeaning[];
}

export class FreeDictService {
  async getWord(word: string): Promise<{
    phonetic: string | null;
    audioUrl: string | null;
    meanings: { partOfSpeech: string; definitions: string[] }[];
    examples: { sentence: string; translation?: string }[];
  }> {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`
    );

    if (!response.ok) {
      return {
        phonetic: null,
        audioUrl: null,
        meanings: [],
        examples: [],
      };
    }

    const data = (await response.json()) as FreeDictResponse[];
    const entry = data[0];

    const phonetic = entry.phonetic || entry.phonetics[0]?.text || null;
    const audioUrl =
      entry.phonetics.find((p) => p.audio)?.audio || null;

    const meanings = entry.meanings.map((m) => ({
      partOfSpeech: m.partOfSpeech,
      definitions: m.definitions.map((d) => d.definition),
    }));

    const examples = entry.meanings
      .flatMap((m) => m.definitions)
      .filter((d) => d.example)
      .slice(0, 3)
      .map((d) => ({ sentence: d.example! }));

    return { phonetic, audioUrl, meanings, examples };
  }
}

export const freeDictService = new FreeDictService();
