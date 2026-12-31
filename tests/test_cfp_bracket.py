"""The connected CFP drawing must preserve fixed advancement and settled results."""
import pathlib
import shutil
import subprocess
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent

@unittest.skipUnless(shutil.which('node'), 'Node.js is unavailable')
class CFPBracketTests(unittest.TestCase):
    def test_seed_paths_results_and_missing_identity(self):
        script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('app-4-features.js','utf8');
const context={DATA:{},esc:String};vm.createContext(context);
vm.runInContext(s.slice(s.indexOf('function _v11TeamName'),s.indexOf('function _v11TeamCode'))+s.slice(s.indexOf('function _cfpRoundKey'),s.indexOf('function renderBracket(){')),context);
const first=[[5,12],[6,11],[7,10],[8,9]].map(([h,a])=>({home:'School '+h,away:'School '+a,home_slot:String(h),away_slot:String(a),status:'PROJECTED',score:{}}));
const quarter=[1,2,3,4].map(n=>({home:'School '+n,away:'First-round winner',home_slot:String(n),status:'PROJECTED',score:{}}));
const source=[{round:'CFP First Round (model projection)',matches:first},{round:'CFP Quarter-finals (model projection)',matches:quarter}];
context.DATA.bracket=source;
const original=JSON.stringify(source);
const tree=()=>context._cfpBracketTree();
const get=(id)=>tree().find(n=>n.id===id);
assert.equal(tree().length,11);
// Automatic qualifiers can displace a higher AP-ranked team: do not just take ranks 13–16.
context.MATCHDAY_CFB_AP_POLL={rankings:[...Array.from({length:11},(_,i)=>({name:'School '+(i+1),rank:i+1})),...Array.from({length:4},(_,i)=>({name:'School '+(i+13),rank:i+12})),{name:'School 12',rank:25}]};
assert.equal(context._cfpFirstFourOut(tree()).map(t=>t.name).join(','),'School 13,School 14,School 15,School 16');
assert.equal(context._cfpFirstFourOut(tree().filter(n=>n.id!=='qf1')).length,0);
assert.equal(context._cfpOutRow(tree(),true),'');
const pollBefore=JSON.stringify(context.MATCHDAY_CFB_AP_POLL);
context._cfpFirstFourOut(tree());assert.equal(JSON.stringify(context.MATCHDAY_CFB_AP_POLL),pollBefore);

assert.equal(tree().filter(n=>n.next).length,10);
for(const [seed,pair] of [[1,[8,9]],[4,[5,12]],[2,[7,10]],[3,[6,11]]]){
 assert.equal(get('fr'+seed).teams.map(t=>t.seed).join(','),pair.join(','));
 assert.equal(get('fr'+seed).next,'qf'+seed);
 assert.equal(get('qf'+seed).teams[0].seed,seed);
 assert.equal(get('qf'+seed).next,[1,4].includes(seed)?'sf1':'sf2');
}
assert.equal(get('sf1').teams.map(t=>t.name).join(','),'Winner QF 1,Winner QF 2');
assert.equal(get('sf2').teams.map(t=>t.name).join(','),'Winner QF 3,Winner QF 4');
assert.equal(JSON.stringify(source),original,'Rendering cannot mutate the public record');
// Order is not identity. Both provider arrays can arrive in any order.
source.forEach(r=>r.matches.reverse());
assert.equal(get('fr1').teams[0].seed,8);assert.equal(get('qf4').teams[0].seed,4);
// Null scores and projected matches never advance a named winner.
const m=first.find(m=>m.home_slot==='8');m.status='FINISHED';m.score={home:null,away:7};
assert.equal(get('qf1').teams[1].name,'Winner 8 / 9');
m.score={home:14,away:7};
assert.equal(get('qf1').teams[1].name,'School 8');
// A supplied quarterfinal team takes precedence over an inferred winner.
const q=quarter.find(m=>m.home_slot==='1');q.away='Confirmed opponent';
assert.equal(get('qf1').teams[1].name,'Confirmed opponent');
q.away='School 8';q.away_slot='8';q.status='FINISHED';q.score={home:10,away:20};
assert.equal(get('sf1').teams[0].name,'School 8');
// A real semifinal in reversed home/away order still gets the right connector.
source.push({round:'CFP Semifinals',matches:[{home:'School 4',away:'School 8',home_slot:'4',away_slot:'8',status:'UPCOMING',score:{}}]});
assert.equal(get('sf1').teams[1].name,'School 8');assert.equal(get('qf1').nextRow,1);
// A sole right-hand semifinal must not be borrowed by the left side.
source[source.length-1].matches=[{home:'School 2',away:'School 3',home_slot:'2',away_slot:'3',status:'UPCOMING'}];
assert.equal(get('sf1').m,undefined);assert.equal(get('sf2').teams[0].seed,2);
// A bye team on the away row leaves the home row for the advancing winner.
q.home='Winner 8 / 9';q.home_slot='path';q.away='School 1';q.away_slot='1';q.status='PROJECTED';q.score={};
assert.equal(get('qf1').teams[0].seed,8);assert.equal(get('fr1').nextRow,0);
// Both legacy parenthesized seeds and current slot seeds are accepted.
assert.equal(context._cfpTeam({home:'(12) Texas'},'home').seed,12);
assert.equal(context._cfpTeam({home:{name:'Texas',seed:12}},'home').seed,12);
context.DATA.bracket=[];assert.equal(tree().length,0);
context.DATA.bracket=[{round:'CFP First Round',matches:[{home:'Unknown A',away:'Unknown B'}]}];
assert.equal(tree().length,0,'Unknown seed identity must not silently discard a supplied game');
console.log('CFP path, result, order and empty-state checks passed');
"""
        result = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_title_odds_are_exact_and_fail_closed(self):
        script = r"""
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const s=fs.readFileSync('app-4-features.js','utf8');
const context={DATA:{},esc:String,teamMark:n=>'['+n+']',teamRowColour:n=>'colour of '+n};vm.createContext(context);
const core=fs.readFileSync('app-1-core.js','utf8');
vm.runInContext(core.slice(core.indexOf('function fMenu('),core.indexOf('// A choice can redraw its page')),context);
vm.runInContext(s.slice(s.indexOf('function _v11TeamName'),s.indexOf('function _v11TeamCode'))+s.slice(s.indexOf('function _cfpRoundKey'),s.indexOf('function renderBracket(){')),context);
const near=(a,b,msg)=>assert.ok(Math.abs(a-b)<1e-6,msg+': '+a+' vs '+b);
near(context._cfpNormCdf(0),0.5,'cdf 0');near(context._cfpNormCdf(0.5),0.6914625,'cdf .5');near(context._cfpNormCdf(-1.96),0.0249979,'cdf -1.96');
const first=[[5,12],[6,11],[7,10],[8,9]].map(([h,a])=>({home:'School '+h,away:'School '+a,home_slot:String(h),away_slot:String(a),status:'PROJECTED',score:{}}));
const quarter=[1,2,3,4].map(n=>({home:'School '+n,away:'Winner',home_slot:String(n),status:'PROJECTED',score:{}}));
context.DATA.bracket=[{round:'CFP First Round (model projection)',matches:first},{round:'CFP Quarter-finals (model projection)',matches:quarter}];
const rate=r=>({rankings:Array.from({length:16},(_,i)=>({name:'School '+(i+1),rating:r(i+1)}))});
context.MATCHDAY_CFB_RANKINGS=rate(()=>20);
let odds=context._cfpOdds(context._cfpBracketTree());
for(const [k,total] of [['qf',8],['sf',4],['final',2],['title',1]])near(odds.teams.reduce((s,t)=>s+t[k],0),total,k+' sums to the slots in that round');
const by=n=>odds.teams.find(t=>t.name==='School '+n);
// Equal ratings: only the first-round host edge separates teams.
near(by(1).qf,1,'bye');near(by(8).qf,context._cfpNormCdf(2.97/17),'host edge');near(by(9).qf,1-context._cfpNormCdf(2.97/17),'visitor');
near(by(1).sf,0.5,'quarterfinal is neutral');near(by(1).title,0.125,'byes split the title evenly');
// A better rating wins more; order follows title odds.
context.MATCHDAY_CFB_RANKINGS=rate(n=>40-n);
odds=context._cfpOdds(context._cfpBracketTree());
assert.equal(odds.teams[0].name,'School 1');assert.ok(by(1).title<odds.teams[0].title+1e-12);
// A settled game is certain.
first[3].status='FINISHED';first[3].score={home:3,away:30};
odds=context._cfpOdds(context._cfpBracketTree());
assert.equal(odds.teams.find(t=>t.name==='School 9').qf,1);assert.equal(odds.teams.find(t=>t.name==='School 8').qf,0);
first[3].status='PROJECTED';first[3].score={};
// A team without a rating means no odds at all, never a guessed number.
context.MATCHDAY_CFB_RANKINGS={rankings:context.MATCHDAY_CFB_RANKINGS.rankings.filter(r=>r.name!=='School 12')};
assert.equal(context._cfpOdds(context._cfpBracketTree()),null);
assert.equal(context._cfpOddsBlock(context._cfpBracketTree(),false),'');
assert.equal(context._cfpOdds(context._cfpBracketTree().filter(n=>n.id!=='qf1')),null);
assert.deepEqual([1,0,0.996,0.004,0.5].map(context._cfpPct),['100','0','>99','<1','50']);
// The shared game rule: symmetric, home field moves it, a neutral tie is a coin flip.
near(context.matchupWinProb('ncaaf',7,0,0),context._cfpNormCdf(0.85*7/17),'football rule');
near(context.matchupWinProb('ncaam',0,0,1),context._cfpNormCdf(3.2/11),'home court');
near(context.matchupWinProb('ncaaf',30,24,1)+context.matchupWinProb('ncaaf',24,30,-1),1,'symmetric');
near(context.matchupWinProb('ncaam',12,12,0),0.5,'even');
// The Matchup block reads only the published table, and says nothing without one.
context.DATA.comp_key='NCAAF';
context.MATCHDAY_CFB_RANKINGS={rankings:[{name:'Top',rating:30,rank:1},{name:'Next',rating:20,rank:2},{name:'Unrated',rating:null,rank:3}]};
let html=context.matchupBlockHTML();
assert.ok(html.includes('Top by 8.5'),'neutral by default, top two teams');
assert.ok(html.includes('--c:colour of Top')&&html.includes('--c:colour of Next'),'each side carries its own team colour');
assert.ok(!html.includes('Unrated'),'a team without a rating is not offered');
assert.ok(html.includes('>'+Math.round(100*context._cfpNormCdf(0.5))+'<small>'),'win chance shown');
context.DATA.comp_key='NCAAM';assert.equal(context.matchupBlockHTML(),'');
context.DATA.comp_key='NFL';assert.equal(context.matchupBlockHTML(),'');
console.log('CFP title odds checks passed');
"""
        result = subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


class NoWhatIfTests(unittest.TestCase):
    """The What-if picker was removed in 1204M: it added little to the odds."""
    def test_title_odds_have_no_what_if_picker(self):
        js = (ROOT / "app-4-features.js").read_text(encoding="utf-8")
        css = (ROOT / "styles.css").read_text(encoding="utf-8")
        for gone in ("_cfpWhatIf", "cfpWhatIf", "data-cfp-in", "data-cfp-out", "isSwapped"):
            self.assertNotIn(gone, js + css)
