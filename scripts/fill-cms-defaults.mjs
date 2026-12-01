// Wix request contracts: https://www.wix.com/skills/wix-manage/references/cms/cms-data-items-crud.md
import {pathToFileURL} from 'node:url';

export const COLLECTIONS = ['Projects', 'Services', 'Team', 'ProjectHighlights'];
export const isBlank = value => value == null || typeof value === 'string' && value.trim() === '';
const dataOf = row => row.data || {};
const idOf = row => row.id || dataOf(row)._id;
const dateOf = value => typeof value === 'object' && value ? value.$date : value;
const versionOf = row => JSON.stringify(dataOf(row)._updatedDate ?? null);
export function slugify(value) {
  return String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// Fill blanks only. Callers must pass every item, including hidden items and all pages.
export function planDefaults(collections) {
  const changes = [], warnings = [];
  for (const collection of COLLECTIONS) {
    const rows = [...(collections[collection] || [])].sort((a,b) => {
      const x = Date.parse(dateOf(dataOf(a)._createdDate)) || 0;
      const y = Date.parse(dateOf(dataOf(b)._createdDate)) || 0;
      return x-y || String(idOf(a)).localeCompare(String(idOf(b)));
    });
    const slugs = new Set(rows.filter(row => !isBlank(dataOf(row).slug)).map(row => String(dataOf(row).slug).trim().toLowerCase()));
    const maximums = new Map();
    function groupFor(data) {
      if (collection !== 'ProjectHighlights') return collection;
      return typeof data.project === 'string' && data.project.trim() ? data.project : null;
    }
    for (const row of rows) {
      const data = dataOf(row), group = groupFor(data);
      if (group && typeof data.order === 'number' && Number.isFinite(data.order)) {
        maximums.set(group, Math.max(maximums.get(group) || 0, Math.floor(data.order)));
      }
    }
    for (const row of rows) {
      const data = dataOf(row), id = idOf(row), fields = {};
      if (!id) throw new Error('CMS item has no ID');
      if (collection === 'Projects' && isBlank(data.slug)) {
        const base = slugify(data.title);
        if (!base) warnings.push({collection,id,reason:'Project needs a title before a slug can be generated'});
        else {
          let value = base, suffix = 2;
          while (slugs.has(value)) value = base+'-'+suffix++;
          fields.slug = value;slugs.add(value);
        }
      }
      if (isBlank(data.order)) {
        const group = groupFor(data);
        if (!group) warnings.push({collection,id,reason:'Highlight needs a project before order can be assigned'});
        else {
          const next = (maximums.get(group) || 0)+1;
          if (!Number.isSafeInteger(next)) throw new Error('Display order is outside the safe integer range');
          fields.order = next;maximums.set(group,next);
        }
      }
      if (Object.keys(fields).length) changes.push({collection,id,fields,version:versionOf(row),
        before:Object.fromEntries(Object.keys(fields).map(key => [key, data[key] ?? null]))});
    }
  }
  return {changes,warnings};
}

async function request(method, path, body, env) {
  let response;
  try {
    response = await fetch('https://www.wixapis.com'+path, {
      method,headers:{Authorization:env.WIX_API_KEY,'wix-site-id':'538a1f6a-682c-4bda-8ff2-985e0b90f8e1','Content-Type':'application/json'},
      body:body ? JSON.stringify(body) : undefined,signal:AbortSignal.timeout(30000)
    });
  } catch { throw new Error('Wix request could not complete'); }
  if (!response.ok) throw new Error('Wix '+method+' request failed (HTTP '+response.status+')');
  return response.json();
}

async function readCollection(collection,env) {
  const rows = [];
  for (let offset=0; ; offset+=100) {
    const result = await request('POST','/wix-data/v2/items/query', {dataCollectionId:collection,query:{paging:{limit:100,offset}}},env);
    if (!Array.isArray(result.dataItems)) throw new Error('Unexpected Wix query response');
    rows.push(...result.dataItems);
    if (result.dataItems.length<100) return rows;
  }
}

export async function fillDefaults({dryRun=false,env=process.env}={}) {
  if (!env.WIX_API_KEY) throw new Error('WIX_API_KEY is not configured');
  const collections = {};
  for (const name of COLLECTIONS) collections[name] = await readCollection(name,env);
  const plan = planDefaults(collections);
  if (dryRun) {console.log(JSON.stringify({dryRun:true,...plan},null,2));return plan;}
  const saved = [], skipped = [];
  for (const collection of COLLECTIONS) {
    const planned = plan.changes.filter(change => change.collection === collection);
    if (!planned.length) continue;
    // Recheck all rows: a new or edited sibling could reserve a slug or order planned above.
    const current = await readCollection(collection,env);
    const versions = new Map(current.map(row => [idOf(row),versionOf(row)]));
    const original = collections[collection];
    if (current.length !== original.length || original.some(row => versions.get(idOf(row)) !== versionOf(row))) {
      skipped.push({collection,reason:'Collection changed during the run; retry on the next schedule'});continue;
    }
    for (let offset=0;offset<planned.length;offset+=100) {
      const batch = planned.slice(offset,offset+100);
      const result = await request('POST','/wix-data/v2/bulk/items/patch', {
        dataCollectionId:collection,patches:batch.map(change => ({dataItemId:change.id,
          fieldModifications:Object.entries(change.fields).map(([fieldPath,value]) => ({fieldPath,action:'SET_FIELD',setFieldOptions:{value}}))}))
      },env);
      if (result.bulkActionMetadata?.totalSuccesses !== batch.length || (result.bulkActionMetadata?.totalFailures || 0) !== 0) {
        throw new Error('CMS defaults patch had failures; inspect saved values before retrying');
      }
      for (const change of batch) {
        const result = await request('GET','/wix-data/v2/items/'+encodeURIComponent(change.id)+'?dataCollectionId='+collection,undefined,env);
        for (const [key,value] of Object.entries(change.fields)) {
          if (result.dataItem?.data?.[key] !== value) throw new Error('CMS defaults read-back failed: '+collection+'/'+change.id+'/'+key);
        }
        saved.push({collection,id:change.id,fields:change.fields,before:change.before});
      }
    }
  }
  console.log(JSON.stringify({dryRun:false,saved,skipped,warnings:plan.warnings},null,2));
  return {saved,skipped,warnings:plan.warnings};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--dry-run')) {console.error('Usage: node scripts/fill-cms-defaults.mjs [--dry-run]');process.exitCode=1;}
  else fillDefaults({dryRun:args.includes('--dry-run')}).catch(error => {console.error(error.message);process.exitCode=1;});
}
