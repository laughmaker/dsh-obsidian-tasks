export function isSummaryHeading(title: string): boolean {
  return /^(summary|today['’]s summary|今日总结|今日复盘)$/i.test(title)
}

const thematicBreak = /^[ \t]*([-*_])(?:[ \t]*\1){2,}[ \t]*$/

function listItem(line: string) {
  return /^( {0,3})([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*))?$/.exec(line)
}

/** Find the editable, single-line bullets in a daily note's Summary section. */
export function summarySection(body: string) {
  const lines = body.split('\n')
  const headings: Array<{ index: number; title: string }> = []
  const topLevelItems = new Map<number, NonNullable<ReturnType<typeof listItem>>>()
  const paragraphLines = new Set<number>()
  let itemContentIndent = 0
  let frontmatter = /^\uFEFF?---[ \t]*\r?$/.test(lines[0])
  let fence = ''
  let comment = ''
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].replace(/\r$/, '')
    if (frontmatter) {
      if (index > 0 && /^(---|\.\.\.)[ \t]*$/.test(line)) frontmatter = false
      continue
    }
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = ''
      continue
    }
    if (comment || line.includes('<!--') || line.includes('%%')) {
      for (const token of line.match(/<!--|-->|%%/g) ?? []) {
        if (token === comment) comment = ''
        else if (!comment && token !== '-->') comment = token === '<!--' ? '-->' : token
      }
      continue
    }
    if (marker) { fence = marker[1]; continue }
    const indent = line.match(/^[ \t]*/)?.[0].replace(/\t/g, '    ').length ?? 0
    if (!line.trim() || (itemContentIndent > 0 && indent >= itemContentIndent)) continue
    if (/^ {0,3}(?:=+|-+)[ \t]*$/.test(line) && paragraphLines.has(index - 1)) {
      headings.push({ index: index - 1, title: lines[index - 1].trim() })
      itemContentIndent = 0
      continue
    }
    const item = listItem(line)
    if (item && !thematicBreak.test(line)) {
      topLevelItems.set(index, item)
      const padding = item[3]?.length ?? 1
      itemContentIndent = indent + item[2].length + (padding <= 4 ? padding : 1)
      continue
    }
    itemContentIndent = 0
    const heading = /^ {0,3}#{1,6}(?:[ \t]+(.*)|$)/.exec(line)
    if (heading) {
      headings.push({ index, title: (heading[1] ?? '').replace(/[ \t]+#+[ \t]*$/, '').trim() })
      continue
    }
    if (indent < 4 && !/^[>|]/.test(line.trimStart()) && !thematicBreak.test(line)) paragraphLines.add(index)
  }

  const summaries = headings.filter(({ title }) => isSummaryHeading(title))
  if (summaries.length > 1) return undefined
  const heading = summaries[0]?.index
  const end = heading === undefined ? lines.length : headings.find(({ index }) => index > heading)?.index ?? lines.length
  if (end === lines.length && (frontmatter || fence || comment)) return undefined
  const bullets: Array<{ line: number; text: string; prefix: string }> = []
  for (let index = (heading ?? end) + 1; index < end; index++) {
    const item = topLevelItems.get(index)
    if (!item || item[2].length !== 1) continue
    const [, indent, marker, padding = ' ', content = ''] = item
    const text = content.trim()
    if (/^\[[ xX]\](?:\s|$)/.test(text) || padding.length > 4 || padding.includes('\t')) continue
    let next = index + 1
    while (next < end && !lines[next].trim()) next++
    // A continuation or nested block belongs to the item, so leave it intact.
    if (next < end && !topLevelItems.has(next) && (next === index + 1
      || /^[ \t]/.test(lines[next]))) continue
    bullets.push({ line: index + 1, text, prefix: indent + marker + padding })
  }
  return { lines, heading, end, bullets }
}

/** Prevent a single input from creating another Markdown block or checkbox. */
export function summaryText(value: string): string {
  const text = value.trim()
  if (!text || thematicBreak.test(text) || thematicBreak.test(`- ${text}`)
    || /[\r\n\u0000]|<!--|-->|%%/.test(value) || /^(\[[ xX]\](?:\s|$)|[-*+>#]\s|\d+[.)]\s|`{3,}|~{3,})/.test(text)) {
    throw new Error('INVALID_SUMMARY_BULLET: enter one ordinary bullet')
  }
  return text
}
