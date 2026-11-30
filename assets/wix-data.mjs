// CMS contracts: https://www.wix.com/skills/headless-templates/cms/static.md
// The shipped modules own authentication, pagination response mapping and image normalization.
import { queryItems, getItemById } from '/js/wix/items.js';

export async function collectionItems(collectionId, filters = []) {
  const items = [];
  let skip = 0;
  while (true) {
    const page = await queryItems(collectionId, {filters, limit: 100, skip});
    items.push(...page.items);
    if (!page.hasNext) return items;
    if (!page.items.length) throw new Error('CMS pagination did not advance');
    skip += page.items.length;
  }
}

export async function latestReels() {
  const snapshot = await getItemById('InstagramFeed', 'latest');
  if (!snapshot) return [];
  const reels = snapshot.snapshot?.reels;
  if (!Array.isArray(reels)) throw new Error('Invalid reel snapshot');
  return reels.filter(reel => {
    try {
      const url = new URL(reel.permalink);
      return url.protocol === 'https:' && ['www.instagram.com', 'instagram.com'].includes(url.hostname) && /^\/reel\/[A-Za-z0-9_-]+\/?$/.test(url.pathname);
    } catch { return false; }
  }).slice(0, 5);
}
