// Rebuild public aggregate statistics from the authorized consented export.
// Output contains counts and summary statistics only, never session/account IDs.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: node feedback-cohort.mjs PRIVATE_EXPORT OUTPUT_JSON');
const bytes=await readFile(input),source=JSON.parse(bytes);
assert.equal(source.environment,'production');
const policy='supported-first-b/1';
const records=source.records.filter(r=>r.policy?.id===policy&&r.consent?.accepted&&!r.synthetic&&Boolean(r.initial||r.after));
assert.equal(records.length,7);assert(records.every(r=>r.initial&&r.recommendation_completed&&Number.isFinite(r.duration_ms)));
const times=records.map(r=>r.duration_ms).sort((a,b)=>a-b),games=records.flatMap(r=>r.initial.games??[]);
const fields=['questions_clear','preferences_expressible','too_many_questions','reasons_convincing'];
const summary={source_sha256:createHash('sha256').update(bytes).digest('hex'),criteria:{policy,feedback_submitted:true,consent:true,synthetic:false},sessions:records.length,
 budgets:[12,16,20].map(n=>[n,records.filter(r=>r.question_budget.final===n).length]),
 elapsed:{median:Math.round(times[Math.floor(times.length/2)]/1000),mean:Math.round(times.reduce((a,b)=>a+b,0)/times.length/1000),min:Math.round(times[0]/1000),max:Math.round(times.at(-1)/1000)},
 service:Object.fromEntries(fields.map(key=>[key,Object.fromEntries(['yes','no','unknown'].map(value=>[value,records.filter(r=>r.initial.service[key]===value).length]))])),
 game_ratings:{total:games.length,yes:games.filter(g=>g.interest==='yes').length,maybe:games.filter(g=>g.interest==='maybe').length,known:games.filter(g=>g.interest==='known').length,no:games.filter(g=>g.interest==='no').length},
 discoveries:games.filter(g=>g.familiarity==='new'&&g.interest==='yes').length};
await writeFile(output,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({sessions:summary.sessions,budgets:summary.budgets,elapsed:summary.elapsed,game_ratings:summary.game_ratings,discoveries:summary.discoveries}));
