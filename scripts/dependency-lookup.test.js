const test = require('node:test');
const assert = require('node:assert/strict');
const { dependencyLookup } = require('../services/dependencyLookup');
test('Dependency lookup preserves first-match order with overlapping and duplicate keys', () => {
  const rows = [{requirementId:'r'}, {taskId:'t'}, {taskId:'t',requirementId:'other'}, {requirementId:'r'}];
  const lookup = dependencyLookup(rows);
  for (const task of [{id:'t'}, {id:'t',target:{kind:'requirement',requirementId:'r'}}, {id:'missing',target:{kind:'requirement',requirementId:'r'}}, {id:'missing'}, {id:'t',target:{kind:'device'}}])
    assert.equal(lookup(task), rows.find(row=>row.taskId===task.id||(task.target?.kind==='requirement'&&row.requirementId===task.target.requirementId)));
});
test('Large indexed dependency lookup exactly matches the original predicate', () => {
  const rows=Array.from({length:3000},(_,i)=>i%2?{taskId:'t'+(i%599)}:{requirementId:'r'+(i%293)}),lookup=dependencyLookup(rows);
  for(let i=0;i<1800;i++){
    const task={id:'t'+i,...(i%3?{target:{kind:'requirement',requirementId:'r'+(i%500)}}:{})};
    assert.equal(lookup(task),rows.find(row=>row.taskId===task.id||(task.target?.kind==='requirement'&&row.requirementId===task.target.requirementId)));
  }
});
