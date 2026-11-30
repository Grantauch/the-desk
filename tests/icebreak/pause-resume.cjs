const {test}=require('node:test');
const assert=require('node:assert/strict');
const {fixture}=require('./fixture.cjs');

function playing(){
 const result=fixture();
 const {f,api}=result;
 api.start();
 f.clear();
 const home=f.players.find(p=>p.device==='kb1');
 const away=f.players.find(p=>p.team===1&&!p.goalie);
 away.device='kb2';
 for(const p of [home,away])Object.assign(p,{vx:0,vz:0,stun:0,energy:1,check:0,checkWindow:0,fallTime:0});
 return {...result,home,away};
}
function pad(start){
 return {axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===9&&start}))};
}

test('pressing Pause twice leaves the game paused',()=>{
 const {f,api,elements,pads,home}=playing();
 const x=home.x,clock=api.getState().timeLeft;
 api.input('escape',true);
 api.input('escape',true);
 api.input(' ',true);
 assert.equal(api.getState().paused,true);
 elements.get('pauseBtn').events.click();
 elements.get('pauseBtn').events.click();
 assert.equal(api.getState().paused,true);
 const seated=f.players.find(p=>p.device==='ai'&&!p.goalie);
 seated.device='pad0';
 pads[0]=pad(false);f.pollGamepads();
 pads[0]=pad(true);f.pollGamepads();
 pads[0]=pad(false);f.pollGamepads();
 pads[0]=pad(true);f.pollGamepads();
 assert.equal(api.getState().paused,true);
 api.input('r',true);
 assert.equal(api.getState().paused,false);
 pads[0]=pad(false);f.pollGamepads();
 pads[0]=pad(true);f.pollGamepads();
 assert.equal(api.getState().paused,true,'gamepad Start pauses a running game');
 pads[0]=pad(false);f.pollGamepads();
 pads[0]=pad(true);f.pollGamepads();
 assert.equal(api.getState().paused,true,'a second gamepad Start stays paused');
 api.step(.5);
 assert.equal(api.getState().paused,true);
 assert.equal(api.getState().timeLeft,clock);
 assert.equal(home.x,x);
});

test('Resume unpauses and player input moves the skater',()=>{
 const {f,api,elements,home,away}=playing();
 const start={hx:home.x,hz:home.z,ax:away.x,az:away.z};
 api.input('escape',true);
 api.input('w',true);
 api.input('arrowright',true);
 assert.equal(api.getState().paused,true);
 assert.equal(f.inputFor('kb1').up,true);
 api.input('r',true);
 assert.equal(api.getState().paused,false);
 assert.equal(f.inputFor('kb1').up,false,'resume clears a key held while paused');
 assert.equal(f.inputFor('kb2').right,false,'resume clears every active player');
 api.step(.35);
 assert.ok(Math.abs(home.x-start.hx)<.05,'a cleared key must not skate after resume');
 assert.ok(Math.abs(away.z-start.az)<.05,'a cleared key must not skate the second player');
 api.input('w',true);
 api.input('arrowright',true);
 api.step(.35);
 assert.ok(home.x>start.hx+.4,'resumed keyboard 1 skates north');
 assert.ok(away.z>start.az+.2,'resumed keyboard 2 skates to screen right');
 api.input('w',false);
 api.input('arrowright',false);
 home.vx=home.vz=away.vx=away.vz=0;
 const again=home.x;
 elements.get('pauseBtn').events.click();
 elements.get('pauseBtn').events.click();
 assert.equal(api.getState().paused,true);
 api.input('w',true);
 elements.get('playBtn').events.click();
 assert.equal(api.getState().paused,false);
 assert.equal(f.inputFor('kb1').up,false);
 api.step(.25);
 assert.ok(Math.abs(home.x-again)<.05);
 api.input('w',true);
 api.step(.35);
 assert.ok(home.x>again+.4,'the Resume button returns skating control');
});
