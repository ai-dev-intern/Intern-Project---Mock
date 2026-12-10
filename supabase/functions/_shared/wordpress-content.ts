import MarkdownIt from 'npm:markdown-it@15.0.3'

const markdown = new MarkdownIt({ html: false })

export function renderWordPressContent(version: Record<string, unknown>) {
  const source = [version.intro, version.body]
    .filter((part): part is string => typeof part === 'string' && Boolean(part.trim()))
    .join('\n\n')
  return markdown.render(source)
}
