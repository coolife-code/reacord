declare module 'adm-zip' {
  export default class AdmZip {
    constructor(buffer: Buffer)
    getEntries(): any[]
    extractEntryTo(entry: any, targetPath: string): boolean
  }
}

declare module 'xml2js' {
  export function parseStringPromise(xml: string): Promise<any>
}
