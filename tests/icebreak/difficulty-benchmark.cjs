// Repeatable synthetic opponent-pressure study. This is NOT human usability,
 // sportsmanship, retention, win-rate or final competitive-balance evidence.
const {fixture}=require('./fixture.cjs'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const seeds=[1021,3079,7129,11827,16703,23003];
const perLevel={},started=performance.now();
for(const level of ['rookie','standard','veteran']){
 const samples=[];
 for(const seed of seeds){
  const {api,f}=fixture();
  f.setSeed(seed);f.config.difficulty=level;api.setMode('regular');
  // Keep the human seat in goal. An idle human center otherwise hoards the puck
  // and invalidates every AI-offense measurement.
  api.setSeat(0,0,'ai');api.setSeat(0,3,'kb1');api.start();
  let wall=0,simSeconds=0,matchStart=performance.now();
  // Injury whistles and goal replays freeze the 120-second clock. The later
  // stick-check rules cause more of those stoppages, so the step budget has
  // to cover them. A match that never ends still fails.
  while(f.phase!=='finished'&&wall<480){
   api.step(1);wall++;simSeconds++;
  }
  assert.equal(f.phase,'finished','match must naturally complete for '+level+' seed '+seed);
  const m=f.matchStats;
  for(const player of f.players){
   assert.ok(Number.isFinite(player.x)&&Number.isFinite(player.z),'finite positions');
   assert.ok(player.x>=-28.2&&player.x<=28.2,'no teleport to out-of-bounds x');
  }
  samples.push({seed,elapsedSteps:simSeconds,
    score:[...f.score],shots:m.teamShots[1],passes:m.teamPasses[1],
    cleanChecks:m.teamChecks[1],saves:m.teamSaves[1],
    opposingWins:f.score[1]>f.score[0]?1:0,simulatedWallMs:Math.round(performance.now()-matchStart)});
 }
 const average=key=>Number((samples.reduce((sum,s)=>sum+s[key],0)/samples.length).toFixed(2));
 perLevel[level]={averageOpposingShots:average('shots'),averageOpposingPasses:average('passes'),
  averageOpposingChecks:average('cleanChecks'),averageOpposingSaves:average('saves'),
  opposingWins:samples.reduce((s,x)=>s+x.opposingWins,0),samples};
 console.log('COMPLETED '+level+': '+JSON.stringify({shots:perLevel[level].averageOpposingShots,
  passes:perLevel[level].averageOpposingPasses,checks:perLevel[level].averageOpposingChecks,
  wins:perLevel[level].opposingWins}));
}
const report={method:'6 fixed seeds per level, 18 complete 120-game-second solo matches with a stationary human Glaciers goalie (NOT an idle puck-carrying skater); other Glaciers skaters Standard AI; opponent Embers skaters chosen difficulty; same goalie/skater physical constants',seedCount:seeds.length,
wallClockMs:Math.round(performance.now()-started),results:perLevel};
console.log('BENCHMARK_JSON='+JSON.stringify(report));
if(!Number.isFinite(report.wallClockMs))process.exitCode=1;
