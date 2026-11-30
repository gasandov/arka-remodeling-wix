import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryPhotos,previewPhotos,mediaIdentity} from '../assets/project-media.mjs';
import {latestFiveReels,needsRefresh} from '../scripts/sync-instagram.mjs';
const photo = i => 'https://static.wixstatic.com/media/photo'+i+'.jpg';
for (const size of [0,3,5,9]) test('gallery preview with '+size+' photos',()=>{
  const p={t:'Project',gallery:Array.from({length:size},(_,i)=>photo(i))};
  assert.equal(previewPhotos(p).length,Math.min(5,size));
  assert.equal(galleryPhotos(p).length,size);
});
test('preview excludes both comparison sides; gallery retains them in CMS order',()=>{
 const p={t:'Project',gallery:[photo(0),photo(1),photo(2),photo(3)]};
 assert.deepEqual(previewPhotos(p,[{after:photo(0),before:photo(1)}]).map(p=>p.url),[photo(2),photo(3)]);
 assert.equal(galleryPhotos(p).length,4);
});
test('Wix image variants deduplicate by original identity',()=>{
 assert.equal(mediaIdentity(photo(1)+'/v1/fill/w_400,h_300/a.jpg'),mediaIdentity(photo(1)));
 assert.equal(galleryPhotos({t:'Project',gallery:[photo(1),photo(1)+'?x=1',photo(2)]}).length,2);
});
const reel = (id,date) => ({id:String(id),media_type:'VIDEO',timestamp:date,permalink:'https://www.instagram.com/reel/code'+id+'/',caption:'Reel '+id});
test('selects newest five unique reels, not photos, videos or offsite links',()=>{
 const media=Array.from({length:8},(_,i)=>reel(i,'2026-11-'+String(i+10).padStart(2,'0')));
 media.push(media[0],{...reel('photo','2026-12-01'),media_type:'IMAGE'},{...reel('video','2026-12-01'),permalink:'https://www.instagram.com/p/video/'},{...reel('evil','2026-12-01'),permalink:'https://example.com/reel/evil/'});
 assert.deepEqual(latestFiveReels(media).map(r=>r.id),['7','6','5','4','3']);
 assert.equal(latestFiveReels(media.slice(0,2)).length,2);
 assert.deepEqual(latestFiveReels([]),[]);
 assert.deepEqual(Object.keys(latestFiveReels(media)[0]),['id','permalink','caption','publishedAt']);
});
test('invalid publication dates and credentials are rejected',()=>{
 assert.deepEqual(latestFiveReels([reel('bad','bad date')]),[]);
 assert.throws(()=>needsRefresh({accessToken:'x',issuedAt:'bad'}));
});
test('refresh only after seven days and fail on expired authorization',()=>{
 const now=Date.parse('2026-11-30T14:37:00Z');
 assert.equal(needsRefresh({accessToken:'x',issuedAt:new Date(now-86400000).toISOString()},now),false);
 assert.equal(needsRefresh({accessToken:'x',issuedAt:new Date(now-7*86400000).toISOString()},now),true);
 assert.throws(()=>needsRefresh({accessToken:'x',issuedAt:new Date(now-60*86400000).toISOString()},now));
 assert.throws(()=>needsRefresh({accessToken:'x',issuedAt:new Date(now+86400000).toISOString()},now));
});
