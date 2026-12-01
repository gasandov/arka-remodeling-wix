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

// ID links remain valid while a project is waiting for its first stored slug.
export function projectQuery(project) {
  return project.s ? 'p='+encodeURIComponent(project.s) : 'id='+encodeURIComponent(project.id);
}

export function resolveProject(projects, search) {
  const params = new URLSearchParams(search), id = params.get('id');
  if (id) return projects.find(project => project.id === id) || null;
  const slug = params.get('p');
  if (!slug) return null;
  const stored = projects.find(project => project.s === slug);
  if (stored) return stored;
  const legacy = projects.filter(project => !project.s && project.legacySlug === slug);
  return legacy.length === 1 ? legacy[0] : null;
}
