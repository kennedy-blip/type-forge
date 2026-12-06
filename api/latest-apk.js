const REPO = 'kennedy-blip/type-forge'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD')
    return response.status(405).json({ available: false, reason: 'Use GET or HEAD.' })
  }
  try {
    const releaseResponse = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Type-Forge-Download-Hub' },
    })
    if (releaseResponse.status === 404) return response.status(200).json({ available: false, reason: 'No published APK release yet.' })
    if (!releaseResponse.ok) return response.status(200).json({ available: false, reason: 'Release lookup is temporarily unavailable.' })
    const release = await releaseResponse.json()
    const apk = release.assets?.find(asset => asset.name === 'type-forge.apk')
    if (!apk) return response.status(200).json({ available: false, reason: 'Latest release has no APK asset.' })
    const checksumAsset = release.assets?.find(asset => asset.name === 'type-forge.apk.sha256')
    let sha256 = null
    if (checksumAsset) {
      const checksumResponse = await fetch(checksumAsset.browser_download_url, { headers: { 'User-Agent': 'Type-Forge-Download-Hub' } })
      if (checksumResponse.ok) sha256 = (await checksumResponse.text()).trim().split(/\s+/)[0] || null
    }
    return response.status(200).json({ available: true, tag: release.tag_name, url: apk.browser_download_url, size: apk.size, sha256 })
  } catch {
    return response.status(200).json({ available: false, reason: 'Release lookup failed; use the included offline bootstrap.' })
  }
}
