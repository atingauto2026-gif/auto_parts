#!/usr/bin/env node
/**
 * Push all indexable URLs to Bing via the IndexNow protocol.
 *
 * IndexNow lets search engines know when pages are added or updated, so they
 * get crawled far faster than waiting for a normal scheduled crawl. Bing is
 * the main engine that benefits; participating engines share submissions.
 *
 * How to use (from the site_build directory):
 *   node scripts/indexnow-push.mjs
 *
 * What it does:
 *   1. Fetches https://vaktraparts.com/sitemap.xml
 *   2. Extracts every <loc> URL
 *   3. POSTs them to https://www.bing.com/indexnow in batches of 10,000
 *
 * Requirements:
 *   - Node 18+ (uses built-in fetch, no npm install needed)
 *   - The key file must be publicly reachable at:
 *       https://vaktraparts.com/4a2f151a87772788ee909bd973eefb86.txt
 *     (it is in public/, so Cloudflare Pages serves it at the site root)
 */

const KEY = '4a2f151a87772788ee909bd973eefb86'
const HOST = 'vaktraparts.com'
const SITEMAP = 'https://vaktraparts.com/sitemap.xml'
const ENDPOINTS = [
  'https://www.bing.com/indexnow',
  'https://api.indexnow.org/indexnow', // shared endpoint: propagates to other participating engines
]
const BATCH = 10000

async function fetchUrls() {
  const res = await fetch(SITEMAP, {
    headers: { 'User-Agent': 'VAKTRA-IndexNow-Pusher/1.0' },
  })
  if (!res.ok) throw new Error(`Failed to fetch sitemap: HTTP ${res.status}`)
  const xml = await res.text()
  const urls = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)]
    .map(m => m[1].trim())
    .filter(u => u.startsWith(`https://${HOST}/`))
  return [...new Set(urls)]
}

async function push(urls) {
  const body = JSON.stringify({ host: HOST, key: KEY, urlList: urls })
  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body,
      })
      const text = await res.text()
      console.log(`  ${res.status} ${endpoint}${text ? ` — ${text}` : ''}`)
      if (res.status === 200 || res.status === 202) {
        console.log(`  ✓ accepted ${urls.length} URL(s)`)
      } else {
        console.log('  ✗ rejected — check the key file is reachable at the site root.')
      }
    } catch (err) {
      console.error(`  ✗ ${endpoint}: ${err.message}`)
    }
  }
}

async function main() {
  console.log(`Fetching URLs from ${SITEMAP} ...`)
  const urls = await fetchUrls()
  console.log(`Found ${urls.length} unique URLs on ${HOST}.`)

  // Verify the key file is publicly reachable before pushing.
  const keyUrl = `https://${HOST}/${KEY}.txt`
  try {
    const keyRes = await fetch(keyUrl)
    const keyBody = (await keyRes.text()).trim()
    if (!keyRes.ok || keyBody !== KEY) {
      console.error(`✗ Key file check failed at ${keyUrl}`)
      console.error(`  HTTP ${keyRes.status}, body="${keyBody}"`)
      console.error('  Make sure public/' + KEY + '.txt is uploaded and deployed.')
      process.exitCode = 1
      return
    }
    console.log(`✓ Key file verified at ${keyUrl}`)
  } catch (err) {
    console.error(`✗ Could not verify key file: ${err.message}`)
    process.exitCode = 1
    return
  }

  for (let i = 0; i < urls.length; i += BATCH) {
    const batch = urls.slice(i, i + BATCH)
    console.log(`Pushing batch ${Math.floor(i / BATCH) + 1} (${batch.length} URLs) ...`)
    await push(batch)
  }
  console.log('Done. Bing typically picks up IndexNow submissions within minutes to hours.')
}

main().catch(err => {
  console.error(err)
  process.exitCode = 1
})
