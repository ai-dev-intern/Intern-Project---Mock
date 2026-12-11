import { renderWordPressContent } from '../functions/_shared/wordpress-content.ts'

Deno.test('renders blog introductions, Markdown headings, and lists for WordPress', () => {
  const html = renderWordPressContent({
    intro: 'Prepare one clear point before a group discussion.',
    body: '## Key takeaway\n\n- Bring an example\n- Summarize the decision',
  })
  const expected = [
    '<p>Prepare one clear point before a group discussion.</p>',
    '<h2>Key takeaway</h2>',
    '<ul>',
    '<li>Bring an example</li>',
  ]
  for (const fragment of expected) {
    if (!html.includes(fragment)) throw new Error(`Missing HTML fragment: ${fragment}`)
  }
})

Deno.test('keeps raw HTML inert and prevents unsafe Markdown URLs', () => {
  const html = renderWordPressContent({
    body: '<script>alert(1)</script>\n\n[Unsafe](javascript:alert(1))\n\n[Valid](https://example.org)',
  })
  if (html.includes('<script>') || html.includes('href="javascript:'))
    throw new Error('Untrusted content became active HTML.')
  if (!html.includes('href="https://example.org"')) throw new Error('A safe link was dropped.')
})
