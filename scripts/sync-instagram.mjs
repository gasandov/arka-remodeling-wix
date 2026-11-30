// Official contracts:
// https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
// https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
// https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/v21.0/
// https://www.wix.com/skills/wix-manage/references/cms/cms-data-items-crud.md
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export function latestFiveReels(media) {
  const seen = new Set();
  return media.filter(item => {
    if (!item.id || seen.has(item.id) || item.media_type !== 'VIDEO' || !Number.isFinite(Date.parse(item.timestamp))) return false;
    let url;
    try { url = new URL(item.permalink); } catch { return false; }
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) || !/^\/reel\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return false;
    seen.add(item.id);
    return true;
  }).sort((a,b) => Date.parse(b.timestamp)-Date.parse(a.timestamp) || a.id.localeCompare(b.id)).slice(0,5).map(item => ({
    id: item.id, permalink: new URL(item.permalink).origin + new URL(item.permalink).pathname,
    caption: typeof item.caption === 'string' ? item.caption : '', publishedAt: new Date(item.timestamp).toISOString()
  }));
}

export function needsRefresh(credentials, now = Date.now()) {
  const issued = Date.parse(credentials.issuedAt);
  if (!credentials.accessToken || !Number.isFinite(issued) || issued > now) throw new Error('Invalid INSTAGRAM_CREDENTIALS; see docs/instagram-setup.md');
  const age = now-issued;
  if (age >= 60*86400000) throw new Error('Instagram authorization expired; authorize again');
  return age >= 7*86400000;
}

async function jsonRequest(url, options = {}) {
  let response;
  try { response = await fetch(url, {...options, signal: AbortSignal.timeout(30000)}); }
  catch { throw new Error('Network request failed; previous feed was retained'); }
  // Do not log URLs, response bodies or provider error text: they may contain tokens.
  if (!response.ok) throw new Error('Provider request failed (HTTP '+response.status+'); previous feed was retained');
  let body;
  try { body = await response.json(); } catch { throw new Error('Provider returned invalid JSON; previous feed was retained'); }
  if (body.error) throw new Error('Provider returned an error; previous feed was retained');
  return body;
}

function saveCredentials(credentials, env) {
  const result = spawnSync('gh', ['secret','set','INSTAGRAM_CREDENTIALS','--repo',env.GITHUB_REPOSITORY], {
    input: JSON.stringify(credentials), encoding:'utf8', timeout:30000,
    env:{...process.env, GH_TOKEN:env.INSTAGRAM_SECRET_WRITE_TOKEN}, stdio:['pipe','pipe','pipe']
  });
  if (result.error || result.status !== 0) throw new Error('Could not persist refreshed Instagram credentials; check secret-writer access');
}

export async function syncInstagram(env = process.env) {
  for (const name of ['INSTAGRAM_CREDENTIALS','INSTAGRAM_USER_ID','WIX_API_KEY','INSTAGRAM_SECRET_WRITE_TOKEN','GITHUB_REPOSITORY']) {
    if (!env[name]) throw new Error('Missing '+name+'; complete docs/instagram-setup.md');
  }
  if (!/^\d+$/.test(env.INSTAGRAM_USER_ID)) throw new Error('Invalid INSTAGRAM_USER_ID');
  let credentials;
  try { credentials = JSON.parse(env.INSTAGRAM_CREDENTIALS); } catch { throw new Error('INSTAGRAM_CREDENTIALS must contain the documented JSON object'); }
  const refresh = needsRefresh(credentials);
  let accessToken = credentials.accessToken;
  if (refresh) {
    const url = new URL('https://graph.instagram.com/refresh_access_token');
    url.searchParams.set('grant_type','ig_refresh_token');url.searchParams.set('access_token',accessToken);
    const refreshed = await jsonRequest(url);
    if (typeof refreshed.access_token !== 'string' || !Number.isFinite(refreshed.expires_in) || refreshed.expires_in < 86400) throw new Error('Invalid token refresh response');
    if (env.GITHUB_ACTIONS === 'true') console.log('::add-mask::'+refreshed.access_token);
    credentials = {accessToken:refreshed.access_token,issuedAt:new Date().toISOString()};
    saveCredentials(credentials,env);accessToken=credentials.accessToken;
  }
  // Verify the token belongs to the requested business before writing public content.
  const identityUrl = new URL('https://graph.instagram.com/v27.0/me');
  identityUrl.searchParams.set('fields','user_id,username');identityUrl.searchParams.set('access_token',accessToken);
  const identityResponse = await jsonRequest(identityUrl);
  const identity = Array.isArray(identityResponse.data) ? identityResponse.data[0] : identityResponse;
  if (identity?.username?.toLowerCase() !== 'arkaremodeling' || String(identity.user_id) !== env.INSTAGRAM_USER_ID) throw new Error('Instagram authorization does not match @arkaremodeling');
  const media = [], seenCursors = new Set();let after;
  do {
    const url = new URL('https://graph.instagram.com/v27.0/'+env.INSTAGRAM_USER_ID+'/media');
    // media_product_type is Facebook Login only. VIDEO + /reel/ permalink identifies reels with Instagram Login.
    url.searchParams.set('fields','id,caption,media_type,permalink,timestamp');url.searchParams.set('limit','100');url.searchParams.set('access_token',accessToken);
    if (after) url.searchParams.set('after',after);
    const page = await jsonRequest(url);
    if (!Array.isArray(page.data)) throw new Error('Invalid media response; previous feed was retained');
    media.push(...page.data);
    const next = page.paging?.next;
    after = next ? page.paging?.cursors?.after : undefined;
    if (next && (!after || seenCursors.has(after))) throw new Error('Instagram pagination did not advance; previous feed was retained');
    if (after) seenCursors.add(after);
  } while (after);
  const reels = latestFiveReels(media);
  // Do not erase a working feed after an unexpectedly empty account read.
  if (media.length && !reels.length) throw new Error('No valid reels returned; previous feed was retained');
  const body = {
    dataCollectionId:'InstagramFeed',
    dataItems:[{id:'latest',data:{title:'Latest ARKA reels',snapshot:{username:'arkaremodeling',syncedAt:new Date().toISOString(),reels}}}],
    returnEntity:true
  };
  const result = await jsonRequest('https://www.wixapis.com/wix-data/v2/bulk/items/save', {
    method:'POST',headers:{Authorization:env.WIX_API_KEY,'wix-site-id':'538a1f6a-682c-4bda-8ff2-985e0b90f8e1','Content-Type':'application/json'},body:JSON.stringify(body)
  });
  if (result.bulkActionMetadata?.totalSuccesses !== 1 || (result.bulkActionMetadata?.totalFailures || 0) !== 0) throw new Error('Wix feed snapshot was not saved successfully');
  console.log('Instagram sync complete: '+reels.length+' reels. Token refreshed: '+refresh+'.');
  return reels;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  syncInstagram().catch(error => {console.error(error.message);process.exitCode=1;});
}
