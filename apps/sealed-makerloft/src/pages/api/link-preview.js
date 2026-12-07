import * as cheerio from 'cheerio'

// Unfurls a link (YouTube, shop page...) for the listing editor.
export default async function handler(req, res) {
  const { url } = req.query
  if (!url) return res.status(400).json({ error: 'url is required' })

  try {
    const response = await fetch(url, { headers: { 'user-agent': 'MakerloftBot/1.0' }, redirect: 'follow' })
    const html = await response.text()
    const $ = cheerio.load(html)
    res.status(200).json({
      url,
      status: response.status,
      title: $('meta[property="og:title"]').attr('content') || $('title').text() || null,
      description: $('meta[property="og:description"]').attr('content') || null,
      image: $('meta[property="og:image"]').attr('content') || null,
      // fallback text so the preview card is never empty
      snippet: html.slice(0, 500),
    })
  } catch (err) {
    res.status(502).json({ error: `Could not fetch ${url}: ${err.message}` })
  }
}
