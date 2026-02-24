import { BookParser, BookMetadata, ParsedBook, ParsedChapter, ParseOptions } from './BookParser.js'
import { HtmlToTextConverter } from './HtmlToText.js'
import AdmZip from 'adm-zip'
import { parseStringPromise } from 'xml2js'

export class EpubParser extends BookParser {
  readonly format = 'epub'
  readonly supportedExtensions = ['epub']
  private htmlConverter: HtmlToTextConverter

  constructor() {
    super()
    this.htmlConverter = new HtmlToTextConverter()
  }

  detectFormat(fileBuffer: Buffer): boolean {
    // 检查 ZIP 文件头
    const zipSignature = Buffer.from([0x50, 0x4b, 0x03, 0x04])
    if (fileBuffer.length < 4 || !fileBuffer.slice(0, 4).equals(zipSignature)) {
      return false
    }
    return true
  }

  async parse(fileBuffer: Buffer, options: ParseOptions = {}): Promise<ParsedBook> {
    const zip = new AdmZip(fileBuffer)
    const zipEntries = zip.getEntries()

    // 找到 OPF 文件
    const opfEntry = zipEntries.find((entry: any) => entry.entryName.endsWith('.opf'))
    if (!opfEntry) {
      throw new Error('OPF file not found in EPUB')
    }

    // 解析 OPF
    const opfContent = opfEntry.getData().toString('utf-8')
    const opf = await parseStringPromise(opfContent)

    // 提取元数据
    const metadata = this.parseMetadata(opf)

    // 获取 manifest 和 spine
    const manifest = opf.package.manifest?.[0]?.item || []
    const spine = opf.package.spine?.[0]?.itemref || []

    // 提取章节
    const chapters = await this.extractChapters(zip, zipEntries, manifest, spine, opfEntry.entryName)

    // 计算总字数
    let totalWords = 0
    let totalChars = 0
    for (const chapter of chapters) {
      totalWords += chapter.wordCount
      totalChars += chapter.charCount
    }

    // 提取封面
    const cover = await this.extractCoverImage(zip, manifest, metadata)

    return {
      title: metadata.title || 'Untitled',
      author: metadata.author,
      description: metadata.description,
      cover,
      language: metadata.language,
      format: 'epub',
      chapters,
      totalWords,
      totalChars,
      metadata,
    }
  }

  async extractMetadata(fileBuffer: Buffer, encoding?: string): Promise<BookMetadata> {
    const zip = new AdmZip(fileBuffer)
    const zipEntries = zip.getEntries()

    const opfEntry = zipEntries.find((entry: any) => entry.entryName.endsWith('.opf'))
    if (!opfEntry) {
      throw new Error('OPF file not found in EPUB')
    }

    const opfContent = opfEntry.getData().toString('utf-8')
    const opf = await parseStringPromise(opfContent)

    return this.parseMetadata(opf)
  }

  private parseMetadata(opf: any): BookMetadata {
    const metadata = opf.package.metadata?.[0] || {}

    // 处理可能的数组或字符串
    const getValue = (field: any): string | undefined => {
      if (!field) return undefined
      if (Array.isArray(field)) {
        const first = field[0]
        if (typeof first === 'string') return first
        if (first && first._) return first._
        return undefined
      }
      if (typeof field === 'string') return field
      if (field && field._) return field._
      return undefined
    }

    return {
      title: getValue(metadata['dc:title']) || 'Untitled',
      author: getValue(metadata['dc:creator']) || getValue(metadata['dc:author']),
      description: getValue(metadata['dc:description']),
      language: getValue(metadata['dc:language']),
    }
  }

  private async extractChapters(
    zip: AdmZip,
    zipEntries: any[],
    manifest: any[],
    spine: any[],
    opfPath: string
  ): Promise<ParsedChapter[]> {
    const chapters: ParsedChapter[] = []
    const opfDir = opfPath.substring(0, opfPath.lastIndexOf('/') + 1)

    for (let i = 0; i < spine.length; i++) {
      const spineItem = spine[i]
      const idref = spineItem.$.idref

      // 在 manifest 中找到对应的 item
      const manifestItem = manifest.find((item: any) => item.$.id === idref)
      if (!manifestItem) {
        console.warn(`Manifest item not found for idref: ${idref}`)
        continue
      }

      const href = manifestItem.$.href
      const fullPath = opfDir + href

      try {
        // 找到并读取章节文件
        const entry = zipEntries.find((e: any) => e.entryName === fullPath)
        if (!entry) {
          console.warn(`Chapter file not found: ${fullPath}`)
          continue
        }

        // 获取原始数据
        const rawData = entry.getData()
        
        // 尝试 UTF-8 编码
        let html = rawData.toString('utf-8')
        console.log(`Chapter ${i} - UTF-8 preview:`, html.substring(0, 100))
        console.log(`Chapter ${i} - Has garbled text (UTF-8):`, this.hasGarbledText(html))

        // 如果包含乱码，尝试 GBK 编码
        if (this.hasGarbledText(html)) {
          const iconv = await import('iconv-lite')
          html = iconv.decode(rawData, 'gbk')
          console.log(`Chapter ${i} - GBK preview:`, html.substring(0, 100))
          console.log(`Chapter ${i} - Has garbled text (GBK):`, this.hasGarbledText(html))
        }

        // 转换 HTML 为段落
        const paragraphs = this.htmlConverter.convert(html)

        if (paragraphs.length === 0) {
          continue
        }

        // 计算字数
        let wordCount = 0
        let charCount = 0
        for (const para of paragraphs) {
          charCount += para.content.length
          for (const seg of para.segments) {
            if (seg.type === 'word') {
              if (seg.isEnglish) {
                wordCount++
              } else {
                wordCount += seg.content.length
              }
            }
          }
        }

        chapters.push({
          id: i,
          title: `Chapter ${i + 1}`,
          content: paragraphs.map(p => p.content).join('\n\n'),
          paragraphs,
          wordCount,
          charCount,
        })
      } catch (error) {
        console.warn(`Failed to extract chapter ${i}:`, error)
      }
    }

    return chapters
  }

  private hasGarbledText(text: string): boolean {
    // 检测是否包含常见的乱码字符
    const garbledPattern = /[\uFFFD]|�|\x00-\x08|\x0B-\x0C|\x0E-\x1F/
    return garbledPattern.test(text)
  }

  private async extractCoverImage(
    zip: AdmZip,
    manifest: any[],
    metadata: BookMetadata
  ): Promise<string | undefined> {
    try {
      // 查找封面图片
      let coverHref: string | undefined

      // 1. 查找名为 cover 的图片
      const coverItem = manifest.find((item: any) => {
        const href = item.$.href?.toLowerCase()
        return href?.includes('cover') && item.$['media-type']?.startsWith('image/')
      })

      if (coverItem) {
        coverHref = coverItem.$.href
      }

      if (!coverHref) {
        return undefined
      }

      // 读取图片
      const zipEntries = zip.getEntries()
      const entry = zipEntries.find((e: any) => e.entryName.endsWith(coverHref!))
      if (!entry) {
        return undefined
      }

      const imageBuffer = entry.getData()
      const base64 = imageBuffer.toString('base64')
      const mimeType = coverItem.$['media-type'] || 'image/jpeg'

      return `data:${mimeType};base64,${base64}`
    } catch (error) {
      console.warn('Failed to extract cover image:', error)
      return undefined
    }
  }
}
