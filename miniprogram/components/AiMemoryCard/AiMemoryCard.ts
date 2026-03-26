import type { WordMemoryCard } from '../../types'

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function applyInlineMarkdown(input: string): string {
  const escaped = escapeHtml(input)
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code style="background: #F5F5F5; padding: 2px 6px;">$1</code>')
}

function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r/g, '').split('\n')
  const blocks: string[] = []
  let listBuffer: string[] = []

  const flushList = () => {
    if (listBuffer.length === 0) {
      return
    }
    blocks.push(`<ul style="margin: 12px 0; padding-left: 20px;">${listBuffer.join('')}</ul>`)
    listBuffer = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushList()
      continue
    }

    if (line.startsWith('- ')) {
      const item = applyInlineMarkdown(line.slice(2))
      listBuffer.push(`<li style="margin: 6px 0; line-height: 1.7;">${item}</li>`)
      continue
    }

    flushList()

    if (line.startsWith('### ')) {
      blocks.push(`<h3 style="font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-weight: normal; color: #000; margin: 16px 0 8px;">${applyInlineMarkdown(line.slice(4))}</h3>`)
      continue
    }

    if (line.startsWith('## ')) {
      blocks.push(`<h2 style="font-family: Georgia, 'Times New Roman', serif; font-size: 18px; font-weight: normal; color: #000; margin: 16px 0 10px;">${applyInlineMarkdown(line.slice(3))}</h2>`)
      continue
    }

    if (line.startsWith('# ')) {
      blocks.push(`<h1 style="font-family: Georgia, 'Times New Roman', serif; font-size: 20px; font-weight: normal; color: #000; margin: 0 0 12px;">${applyInlineMarkdown(line.slice(2))}</h1>`)
      continue
    }

    blocks.push(`<p style="font-size: 14px; line-height: 1.8; color: #000; margin: 8px 0;">${applyInlineMarkdown(line)}</p>`)
  }

  flushList()
  return blocks.join('')
}

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    loading: {
      type: Boolean,
      value: false
    },
    error: {
      type: String,
      value: ''
    },
    card: {
      type: Object as () => WordMemoryCard | null,
      value: null
    }
  },

  data: {
    renderedHtml: ''
  },

  observers: {
    card(card: WordMemoryCard | null) {
      if (!card || !card.content_markdown) {
        this.setData({ renderedHtml: '' })
        return
      }
      this.setData({ renderedHtml: markdownToHtml(card.content_markdown) })
    }
  },

  methods: {
    onClose() {
      this.triggerEvent('close')
    },

    stopPropagation() {},

    onRegenerate() {
      this.triggerEvent('regenerate')
    },

    onRetry() {
      this.triggerEvent('retry')
    }
  }
})
