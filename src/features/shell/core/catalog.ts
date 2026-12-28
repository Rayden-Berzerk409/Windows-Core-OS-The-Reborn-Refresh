/* Apps and sites that Get Started offers, in the order of Windows 11. */
export const popularApps = [
  { id: 'whatsapp', url: 'https://web.whatsapp.com/' },
  { id: 'spotify', url: 'https://open.spotify.com/' },
  { id: 'linkedin', url: 'https://www.linkedin.com/' },
  { id: 'tiktok', url: 'https://www.tiktok.com/' },
  { id: 'duolingo', url: 'https://www.duolingo.com/' },
  { id: 'netflix', url: 'https://www.netflix.com/' },
] as const

export const popularSites = [
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/' },
  { id: 'amazon', name: 'Amazon', url: 'https://www.amazon.com/' },
  { id: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/' },
  { id: 'reddit', name: 'Reddit', url: 'https://www.reddit.com/' },
  { id: 'x', name: 'X', url: 'https://x.com/' },
  { id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/' },
  { id: 'wikipedia', name: 'Wikipedia', url: 'https://www.wikipedia.org/' },
  { id: 'ebay', name: 'eBay', url: 'https://www.ebay.com/' },
] as const

export type PopularAppId = typeof popularApps[number]['id']
export type PopularSiteId = typeof popularSites[number]['id']
