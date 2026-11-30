// Presentation helpers; media and records are returned by the shipped Wix CMS layer.
export function mediaIdentity(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'static.wixstatic.com' && parsed.pathname.startsWith('/media/')) {
      return 'wix:' + decodeURIComponent(parsed.pathname.split('/')[2]);
    }
    parsed.hash = '';
    parsed.search = '';
    return parsed.href;
  } catch { return url; }
}

export function galleryPhotos(project) {
  const seen = new Set();
  return (project.gallery || []).filter(url => {
    const id = mediaIdentity(url);
    if (!url || seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map((url, index) => ({url, label: project.t + ' — Photo ' + (index + 1), group: 'Gallery', groupKey: 'gallery'}));
}

export function previewPhotos(project, highlights = []) {
  const used = new Set(highlights.flatMap(item => [item.after, item.before]).filter(Boolean).map(mediaIdentity));
  return galleryPhotos(project).filter(photo => !used.has(mediaIdentity(photo.url))).slice(0, 5);
}
