import test from 'node:test';
import assert from 'node:assert/strict';
import {planDefaults,slugify} from '../scripts/fill-cms-defaults.mjs';
import {projectQuery,resolveProject} from '../assets/project-media.mjs';
const row=(id,data={})=>({id,data:{_createdDate:{$date:'2026-12-01T10:00:00Z'},...data}});

test('next service is 8; existing numbers and hidden items remain reserved',()=>{
 const services=Array.from({length:7},(_,i)=>row(String(i),{order:i+1}));
 assert.deepEqual(planDefaults({Services:[...services,row('new')]}).changes[0].fields,{order:8});
 assert.equal(planDefaults({Services:[...services,row('hidden',{order:9,show:false}),row('new')]}).changes[0].fields.order,10);
});
test('multiple missing values use creation date then ID regardless of query order',()=>{
 const result=planDefaults({Services:[row('b'),row('a'),row('old',{_createdDate:{$date:'2026-11-30T10:00:00Z'}})]});
 assert.deepEqual(result.changes.map(c=>[c.id,c.fields.order]),[['old',1],['a',2],['b',3]]);
});
test('highlight numbering is independent per project',()=>{
 const result=planDefaults({ProjectHighlights:[row('one',{project:'A',order:1}),row('two',{project:'A',order:2}),row('newA',{project:'A'}),row('newB',{project:'B'})]});
 assert.deepEqual(result.changes.map(c=>[c.id,c.fields.order]),[['newA',3],['newB',1]]);
});
test('project and team numbering use their own collections',()=>{
 const result=planDefaults({Projects:[row('old',{title:'Existing',slug:'old',order:3}),row('new',{title:'New Project'})],Team:[row('old',{order:2}),row('new')]});
 assert.deepEqual(result.changes.map(c=>[c.collection,c.fields.order]),[['Projects',4],['Team',3]]);
});
test('slugs normalize accents and punctuation and reserve existing numeric suffixes',()=>{
 assert.equal(slugify('  Baño — Kitchen & Bath!! '),'bano-kitchen-bath');
 const result=planDefaults({Projects:[row('old',{slug:'bathroom',order:1}),row('old2',{slug:'bathroom-2',order:2}),row('new',{title:'Bathroom',order:3}),row('new2',{title:'Bathroom',order:4})]});
 assert.deepEqual(result.changes.map(c=>c.fields.slug),['bathroom-3','bathroom-4']);
});
test('manual values and existing slugs survive title changes',()=>{
 assert.deepEqual(planDefaults({Projects:[row('p',{title:'Renamed project',slug:'original-link',order:7})],Services:[row('s',{order:0})]}).changes,[]);
});
test('blanks include null and whitespace; repeat runs do not change assigned values',()=>{
 const collections={Projects:[row('p',{title:'Test Karen',slug:' ',order:null})]};
 const result=planDefaults(collections);
 assert.deepEqual(result.changes[0].fields,{slug:'test-karen',order:1});
 Object.assign(collections.Projects[0].data,result.changes[0].fields);
 assert.deepEqual(planDefaults(collections).changes,[]);
});
test('incomplete items are reported without invented titles or references',()=>{
 const result=planDefaults({Projects:[row('p',{title:'!!!',order:1})],ProjectHighlights:[row('h')]});
 assert.deepEqual(result.changes,[]);assert.equal(result.warnings.length,2);
});
test('project ID URLs work before and after a stored slug exists',()=>{
 const p={id:'project-1',s:'',legacySlug:'test-project'};
 assert.equal(projectQuery(p),'id=project-1');
 assert.equal(resolveProject([p],'?id=project-1'),p);
 assert.equal(resolveProject([p],'?p=test-project'),p);
 p.s='test-project';
 assert.equal(projectQuery(p),'p=test-project');assert.equal(resolveProject([p],'?id=project-1'),p);
 assert.equal(resolveProject([p],'?id=missing&p=test-project'),null);
});
test('duplicate pending titles use distinct ID links instead of an ambiguous title URL',()=>{
 const projects=[{id:'a',s:'',legacySlug:'bathroom'},{id:'b',s:'',legacySlug:'bathroom'}];
 assert.notEqual(projectQuery(projects[0]),projectQuery(projects[1]));assert.equal(resolveProject(projects,'?p=bathroom'),null);
});
