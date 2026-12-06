import {SIZE,START,GOAL,COLORS,SCALES,LANDMARKS,getLevels,getTargetLevels,createGame,beginReplay,move} from './engine.mjs';
const $=id=>document.getElementById(id),canvas=$('board'),ctx=canvas.getContext('2d'),resetDialog=$('reset-board');let game=createGame(),mode='guided',flash=null,flashTimer,hovered=null,rotationRevealed=false,reorienting=false,onboarding=true,introCount=null,introFrame=0;
const theme=getComputedStyle(canvas);
const tone=(name,fallback)=>theme.getPropertyValue('--trace-'+name).trim()||fallback;
const surface={
 tile:tone('tile','#fff'),wall:tone('wall','#353d38'),wallMark:tone('wall-mark','#b9c2b7'),
 lines:tone('lines','#e4e0d8'),mapPaper:tone('map-paper','#f4f1ea'),mapLines:tone('map-lines','#ded9ce'),
 grain:theme.getPropertyValue('--trace-ink-grain').trim()==='1',
};
const boardArt={};
for(const name of ['paper','pigment']){
 const src=canvas.getAttribute('data-'+name+'-art');
 if(!src)continue;
 const img=new Image();
 img.onload=()=>{boardArt[name]=img;requestAnimationFrame(draw);};
 img.src=src;
}
function paperGrain(context,x,y,w,h){
 const paper=boardArt.paper;
 if(!paper)return;
 const sw=paper.naturalWidth*.58,sh=paper.naturalHeight*.58;
 context.save();
 context.globalCompositeOperation='soft-light';
 context.globalAlpha=.42;
 context.drawImage(paper,paper.naturalWidth*.21,paper.naturalHeight*.21,sw,sh,x,y,w,h);
 context.restore();
}
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const activeIds=levels=>levels.flatMap((level,i)=>level>0?[i+1]:[]);
const isRevealed=(x,y)=>['replay','won'].includes(game.phase)||game.route.some(p=>p.x===x&&p.y===y);
const visibleLevels=(x,y)=>introCount!==null?getLevels(game,x,y).map((v,i)=>i<introCount?v:0):isRevealed(x,y)?getLevels(game,x,y):COLORS.map(()=>0);
$('neurons').innerHTML=COLORS.map((color,i)=>`<div class="neuron" aria-label="Neuron ${i+1}, spacing ${SCALES[i]} squares" title="Neuron ${i+1} · original spacing ${SCALES[i]} squares"><span class="neuron-light" style="background:${color}">${i+1}</span><div class="activity-track"><div class="activity-fill" style="background:${color}"></div><span class="target-marker" style="color:${color}" hidden></span></div><span class="activity-value">0%</span></div>`).join('');
function textColor(hex){const c=hex.replace('#','');return parseInt(c.slice(0,2),16)*.299+parseInt(c.slice(2,4),16)*.587+parseInt(c.slice(4,6),16)*.114>160?'#242438':'#ffffff';}
function paintTile(context,x,y,size,levels,wall=false){if(!boardArt.paper||context!==ctx){context.fillStyle=surface.tile;context.fillRect(x,y,size,size);}
 if(wall){
 const pigment=boardArt.pigment;
 if(pigment){
  context.save();
  context.translate(x+size/2,y+size/2);
  context.rotate(Math.floor((x*13+y*29)%4)*Math.PI/2);
  context.drawImage(pigment,-size/2,-size/2,size,size);
  context.restore();
 }else{context.fillStyle=surface.wall;context.fillRect(x,y,size,size);}
 if(surface.grain&&!pigment){
  context.fillStyle='#ecd2ae18';
  for(let i=0;i<15;i++){
   const u=((x*25+y*7+i*137)%173)/173,v=((x*9+y*27+i*127)%227)/227;
   context.fillRect(x+u*(size-2),y+v*(size-2),size*.035,size*.014);
  }
 }
 context.strokeStyle=surface.wallMark;context.lineWidth=Math.max(2,size*(pigment ? .061 : .044));context.beginPath();context.moveTo(x+size*.36,y+size*.36);context.lineTo(x+size*.64,y+size*.64);context.moveTo(x+size*.64,y+size*.36);context.lineTo(x+size*.36,y+size*.64);context.stroke();return;}
 const ids=activeIds(levels),cols=Math.ceil(Math.sqrt(ids.length)),rows=Math.ceil(ids.length/cols);if(!ids.length)return;
 for(let row=0;row<rows;row++){const count=Math.min(cols,ids.length-row*cols),width=size/count,height=size/rows;for(let col=0;col<count;col++){const id=ids[row*cols+col],left=x+col*width,top=y+row*height;context.fillStyle=COLORS[id-1];context.fillRect(left,top,width,height);paperGrain(context,left,top,width,height);context.strokeStyle='#ffffff55';context.lineWidth=.8;context.strokeRect(left+.4,top+.4,width-.8,height-.8);context.fillStyle=textColor(COLORS[id-1]);context.font=`700 ${Math.max(9,Math.min(width*.55,height*.59,23))}px system-ui`;context.textAlign='center';context.textBaseline='middle';context.fillText(id,left+width/2,top+height/2,width-1.8);}}
}
function landmark(context,mark,cx,cy,r){
 context.save();context.fillStyle='#fff';context.strokeStyle='#25243b';context.lineWidth=Math.max(2,r*.15);context.beginPath();
 if(mark.id==='A'){context.moveTo(cx,cy-r);context.lineTo(cx+r,cy+r*.85);context.lineTo(cx-r,cy+r*.85);context.closePath();}
 else if(mark.id==='B'){context.moveTo(cx,cy-r);context.lineTo(cx+r,cy);context.lineTo(cx,cy+r);context.lineTo(cx-r,cy);context.closePath();}
 else context.arc(cx,cy,r,0,Math.PI*2);
 context.fill();context.stroke();context.fillStyle='#25243b';context.font=`800 ${Math.max(9,r*.9)}px system-ui`;context.textAlign='center';context.textBaseline='middle';context.fillText(mark.id,cx,cy+(mark.id==='A'?r*.25:0));context.restore();
}
function drawCompass(){for(const [id,marks] of [['reference-compass',LANDMARKS],['current-compass',game.landmarks||LANDMARKS]]){const c=$(id),g=c.getContext('2d'),pad=13,span=c.width-pad*2;g.clearRect(0,0,c.width,c.height);g.fillStyle=surface.mapPaper;g.fillRect(pad,pad,span,span);g.strokeStyle=surface.mapLines;g.lineWidth=1;for(let n=0;n<=4;n++){const a=pad+n*span/4;g.beginPath();g.moveTo(a,pad);g.lineTo(a,pad+span);g.moveTo(pad,a);g.lineTo(pad+span,a);g.stroke();}for(const mark of marks)landmark(g,mark,pad+(mark.x+.5)/SIZE*span,pad+(mark.y+.5)/SIZE*span,8);}
 const inReplay=['replay','won'].includes(game.phase);$('reveal-rotation').hidden=!inReplay||rotationRevealed;$('rotation-answer').hidden=!inReplay||!rotationRevealed;$('rotation-answer').textContent=rotationRevealed?`${game.rotation*90}° clockwise.`:'';
}
function draw(){const cell=canvas.width/SIZE;ctx.fillStyle=surface.lines;ctx.fillRect(0,0,canvas.width,canvas.height);
 if(boardArt.paper){
  ctx.drawImage(boardArt.paper,0,0,canvas.width,canvas.height);
  ctx.strokeStyle=surface.lines;ctx.lineWidth=1.25;ctx.beginPath();
  for(let i=1;i<SIZE;i++){const at=i*cell;ctx.moveTo(at,0);ctx.lineTo(at,canvas.height);ctx.moveTo(0,at);ctx.lineTo(canvas.width,at);}
  ctx.stroke();
 }
 const visibleRoute=['replay','won'].includes(game.phase)?(game.visitedReplay||[]):game.route;const route=new Set(visibleRoute.map(p=>`${p.x},${p.y}`));
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const key=`${x},${y}`,left=x*cell,top=y*cell;paintTile(ctx,left+1,top+1,cell-2,visibleLevels(x,y),game.walls.has(key));if(!game.walls.has(key)&&route.has(key)){ctx.strokeStyle='#25243b';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.strokeRect(left+4,top+4,cell-8,cell-8);ctx.setLineDash([]);}}
 for(const mark of game.landmarks||LANDMARKS)landmark(ctx,mark,(mark.x+.5)*cell,(mark.y+.5)*cell,cell*.32);
 for(const [p,label]of [[game.start||START,'S'],[game.goal||GOAL,'G']]){ctx.fillStyle='#25243b';ctx.fillRect(p.x*cell+1,p.y*cell+1,23,21);ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,p.x*cell+12.5,p.y*cell+11.5);}
 if(flash){ctx.fillStyle='#f48372bb';ctx.fillRect(flash.x*cell+1,flash.y*cell+1,cell-2,cell-2);}const p=game.position;ctx.shadowColor='#24243b99';ctx.shadowBlur=9;ctx.fillStyle='#24243b';ctx.beginPath();ctx.arc((p.x+.5)*cell,(p.y+.5)*cell,cell*.18,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke();
 if(hovered){ctx.strokeStyle='#25243b';ctx.lineWidth=3;ctx.strokeRect(hovered.x*cell+1.5,hovered.y*cell+1.5,cell-3,cell-3);}}
function chips(levels){const ids=activeIds(levels);return ids.length?ids.map(id=>`<span class="pattern-chip" style="background:${COLORS[id-1]};color:${textColor(COLORS[id-1])}">${id}</span>`).join(''):'<span class="silent-chip">White tile</span>';}
const boardViewport=$('board-viewport'), zoomButton=$('board-zoom');
const zoomLayout=window.matchMedia('(max-width:759px), (pointer:coarse)');
let zoomRequested=false;
function frameBoard(){
 const zoomed=zoomRequested&&zoomLayout.matches&&!reorienting&&!onboarding;
 boardViewport.classList.toggle('zoomed',zoomed);
 zoomButton.setAttribute('aria-pressed',String(zoomed));
 zoomButton.setAttribute('aria-label',zoomed?'Show whole board':'Enlarge board');
 zoomButton.querySelector('span').textContent=zoomed?'Fit':'Zoom';
 const c=canvas.clientWidth/SIZE,p=game.position;
 boardViewport.scrollTo({left:zoomed?(p.x+.5)*c-boardViewport.clientWidth/2:0,top:zoomed?(p.y+.5)*c-boardViewport.clientHeight/2:0});
}
zoomButton.onclick=()=>{zoomRequested=!zoomRequested;frameBoard();};
zoomLayout.addEventListener('change',()=>{if(!zoomLayout.matches)zoomRequested=false;frameBoard();});
function render(){draw();drawCompass();frameBoard();
 const replay=game.phase==='replay',won=game.phase==='won',ready=game.phase==='ready';
 $('phase-title').textContent=replay?'Retrace your route.':won?'Route complete.':ready?'Ready to rotate.':'Walk from S to G.';
 $('step-count').textContent=replay||won?`${game.step} / ${game.route.length-1}`:game.route.length-1;
 $('step-label').textContent=game.route.length===2?'step':'steps';
 $('mistake-count').hidden=!replay&&!won;
 $('mistakes').textContent=game.mistakes;
 $('mistake-label').textContent=game.mistakes===1?'mistake':'mistakes';
 $('current-map').hidden=!(replay||won);
 $('board-message').hidden=!(ready||won);
 $('message-title').textContent=won?'Route complete.':'You reached G.';
 $('message-copy').textContent=won?`${game.route.length-1} steps · ${game.mistakes} mistake${game.mistakes===1?'':'s'}`:'Retrace the same route after the board turns.';
 $('main-action').textContent=won?'Replay route':'Rotate the world';
 $('replay-again').hidden=game.phase!=='replay';
 $('path-key').lastChild.textContent=replay||won?'Followed route':'Your route';
 const target=mode==='guided'&&replay?getTargetLevels(game):null,current=getLevels(game,game.position.x,game.position.y);
 $('next-pattern').hidden=!target;
 $('target-key').hidden=!target;
 $('next-pattern-chips').innerHTML=target?game.sequence.slice(game.step+1,game.step+4).map((levels,i)=>`<div class="pattern-step"><span class="pattern-step-label">${i===0?'Next':i+1}</span><div class="pattern-step-colors">${chips(levels)}</div></div>`).join(''):'';

 document.querySelectorAll('.neuron').forEach((row,i)=>{const a=current[i];row.querySelector('.activity-fill').style.width=`${a*100}%`;row.querySelector('.activity-value').textContent=`${Math.round(a*100)}%`;const light=row.querySelector('.neuron-light');light.style.opacity=a>0?1:.2;light.style.color=textColor(COLORS[i]);const marker=row.querySelector('.target-marker');marker.hidden=!target;if(target)marker.style.left=`${target[i]*100}%`;});

 if(hovered)updateHover();}
function act(direction){if(onboarding)return 'onboarding';if(resetDialog.open)return 'confirming';if(reorienting)return 'rotating';if(!directions[direction])return;const [dx,dy]=directions[direction],attempted={x:game.position.x+dx,y:game.position.y+dy},result=move(game,dx,dy);if(result==='lava'){flash=attempted;clearTimeout(flashTimer);document.querySelector('.play-panel').classList.remove('lava');void canvas.offsetWidth;document.querySelector('.play-panel').classList.add('lava');flashTimer=setTimeout(()=>{flash=null;draw();},450);$('status').textContent='Off route. Try another direction.';}else if(result==='blocked')$('status').textContent='Blocked.';else if(result==='ready')$('status').textContent='Route saved.';else if(result==='won')$('status').textContent='Route complete.';else if(result==='moved')$('status').textContent='';render();return result;}
async function replay(){
 if(resetDialog.open||reorienting||!['ready','replay','won'].includes(game.phase))return;
 reorienting=true;frameBoard();hideHover();flash=null;clearTimeout(flashTimer);draw();
 const buttons=[...document.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
 $('board-message').hidden=true;
 $('current-map').hidden=false;
 $('landmarks').open=true;
 const angle=game.rotation===0?(1+((game.seed-1)%3))*90:0;
 $('status').textContent=angle?'Rotating…':'Restarting replay…';
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let spin,compassSpin;
 try{
  if(angle&&!reduced){
   spin=canvas.animate([
    {transform:'rotate(0deg) scale(1)',offset:0},
    {transform:'rotate(0deg) scale(.70)',offset:.2},
    {transform:`rotate(${angle}deg) scale(.70)`,offset:.8},
    {transform:`rotate(${angle}deg) scale(1)`,offset:1}
   ],{duration:1500,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'});
   compassSpin=$('current-compass').animate([{transform:'rotate(0deg)'},{transform:`rotate(${angle}deg)`}],{duration:1500,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'});
   await spin.finished;
  }
  if(beginReplay(game)){
   rotationRevealed=false;
   $('status').textContent='';
  }
 }finally{
  spin?.cancel();compassSpin?.cancel();reorienting=false;buttons.forEach(b=>b.disabled=false);render();canvas.focus({preventScroll:true});
 }
}
function newBoard(){
 game=createGame(game.seed+1);rotationRevealed=false;flash=null;clearTimeout(flashTimer);hideHover();
 $('landmarks').open=false;$('status').textContent='New board.';render();canvas.focus({preventScroll:true});
}
$('main-action').onclick=replay;
$('replay-again').onclick=replay;
$('new-board').onclick=()=>{
 if(onboarding||reorienting||resetDialog.open)return;
 if(['explore','replay','ready'].includes(game.phase)&&game.route.length>1){
  if(hovered){hideHover();draw();}
  resetDialog.returnValue='';
  resetDialog.showModal();
 }else newBoard();
};
resetDialog.addEventListener('close',()=>{
 if(resetDialog.returnValue==='new')newBoard();
 else $('new-board').focus({preventScroll:true});
});

for(const name of ['guided','memory'])$(name).onclick=()=>{mode=name;for(const n of ['guided','memory']){$(n).classList.toggle('selected',n===mode);$(n).setAttribute('aria-pressed',String(n===mode));}render();};
$('reveal-rotation').onclick=()=>{rotationRevealed=true;drawCompass();};
const keymap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};document.addEventListener('keydown',e=>{if(onboarding||resetDialog.open||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select,[contenteditable]'))return;const dir=keymap[e.key]||keymap[e.key.toLowerCase()];if(dir){e.preventDefault();act(dir);}});document.querySelectorAll('[data-direction]').forEach(b=>b.onclick=()=>{act(b.dataset.direction);canvas.focus({preventScroll:true});});
function updateHover(){if(!hovered)return;const levels=visibleLevels(hovered.x,hovered.y),wall=game.walls.has(`${hovered.x},${hovered.y}`);const hc=$('hover-canvas').getContext('2d');paintTile(hc,0,0,160,levels,wall);$('hover-title').textContent=`Tile ${hovered.x+1}, ${hovered.y+1}`;$('hover-description').textContent=wall?'Wall · blocked':!isRevealed(hovered.x,hovered.y)?'Unexplored · step here to reveal its neurons':activeIds(levels).length?`Neurons ${activeIds(levels).join(', ')}`:'No active neurons';}
function hideHover(){hovered=null;$('tile-hover').hidden=true;}
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||onboarding||reorienting||['ready','won'].includes(game.phase))return;const rect=canvas.getBoundingClientRect();hovered={x:Math.max(0,Math.min(SIZE-1,Math.floor((e.clientX-rect.left)/rect.width*SIZE))),y:Math.max(0,Math.min(SIZE-1,Math.floor((e.clientY-rect.top)/rect.height*SIZE)))};const hover=$('tile-hover');hover.hidden=false;hover.style.left=`${Math.max(8,Math.min(window.innerWidth-198,e.clientX+20))}px`;hover.style.top=`${Math.max(8,Math.min(window.innerHeight-238,e.clientY-100))}px`;updateHover();draw();});canvas.addEventListener('pointerleave',()=>{hideHover();draw();});window.addEventListener('scroll',hideHover,{passive:true});
const readState=()=>({phase:game.phase,onboarding,reorienting,landmarks:(game.landmarks||LANDMARKS).map(p=>({...p})),rotation:rotationRevealed?game.rotation:null,position:{...game.position},goal:{...(game.goal||GOAL)},routeLength:game.route.length-1,replayedSteps:game.step,mistakes:game.mistakes,mode,activations:getLevels(game,game.position.x,game.position.y),upcomingPatterns:mode==='guided'&&game.phase==='replay'?game.sequence.slice(game.step+1,game.step+4).map(activeIds):null,nextTargetActiveIds:mode==='guided'&&game.phase==='replay'?activeIds(getTargetLevels(game)||[]):null,adjacentTiles:Object.entries(directions).map(([direction,[dx,dy]])=>{const x=game.position.x+dx,y=game.position.y+dy,blocked=x<0||x>=SIZE||y<0||y>=SIZE||game.walls.has(`${x},${y}`);return {direction,x,y,blocked,revealed:!blocked&&isRevealed(x,y),activeIds:blocked?[]:isRevealed(x,y)?activeIds(getLevels(game,x,y)):null};})});Object.defineProperty(window,'traceGame',{get:()=>Object.freeze(readState())});
const modelContext=document.modelContext;if(modelContext?.registerTool){const lifecycle=new AbortController();const register=tool=>{try{Promise.resolve(modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}};register({name:'read_game_state',description:'Read Trace state, visible next-pattern clue, and visible neighboring tile colors.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:async()=>readState()});register({name:'move',description:'Move one tile in Trace using normal game rules.',inputSchema:{type:'object',properties:{direction:{type:'string',enum:['up','down','left','right']}},required:['direction'],additionalProperties:false},annotations:{readOnlyHint:false},execute:async input=>{if(!input||!Object.hasOwn(directions,input.direction))throw new Error('Choose up, down, left, or right.');return {result:act(input.direction),state:readState()};}});window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}
render();

function drawIntroCards(){
 const single=$('intro-single').getContext('2d'),many=$('intro-many').getContext('2d'),turn=$('intro-turn').getContext('2d');
 function lattice(g,color,spacing,ox,oy,radius){g.fillStyle=color;for(let row=-4;row<8;row++)for(let col=-5;col<12;col++){const x=ox+spacing*(col+row/2),y=oy+spacing*Math.sqrt(3)/2*row;if(x<5||x>295||y<5||y>165)continue;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();}}
 single.fillStyle='#fff';single.fillRect(0,0,300,170);lattice(single,COLORS[0],48,150,85,8);single.strokeStyle='#b49ee7';single.lineWidth=1.5;single.setLineDash([4,4]);single.beginPath();for(let k=0;k<=6;k++){let x=150+48*Math.cos(k*Math.PI/3),y=85+48*Math.sin(k*Math.PI/3);k?single.lineTo(x,y):single.moveTo(x,y);}single.stroke();single.setLineDash([]);
 many.fillStyle='#fff';many.fillRect(0,0,300,170);[0,1,2,3].forEach((i)=>{many.globalAlpha=.72;lattice(many,COLORS[i],36+i*11,20+i*16,20+i*9,5.5);});many.globalAlpha=1;
 turn.fillStyle='#fff';turn.fillRect(0,0,300,170);
 for(let side=0;side<2;side++){turn.save();turn.translate(side?226:74,85);if(side)turn.rotate(Math.PI/2);turn.fillStyle='#f1eaff';turn.fillRect(-48,-48,96,96);turn.fillStyle=COLORS[0];for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){turn.beginPath();turn.arc(c*25+r*12.5,r*22,4,0,Math.PI*2);turn.fill();}landmark(turn,{id:'A'},-34,-34,9);landmark(turn,{id:'B'},32,28,9);turn.restore();}
 turn.fillStyle='#7758e8';turn.font='26px system-ui';turn.textAlign='center';turn.fillText('↻',150,93);
}
function finishOnboarding(){
 cancelAnimationFrame(introFrame);introCount=null;onboarding=false;$('activity').open=false;$('intro-progress').hidden=true;
 if($('onboarding').open)$('onboarding').close();
 document.querySelectorAll('button').forEach(b=>b.disabled=false);
 document.querySelectorAll('.neuron').forEach(n=>n.classList.remove('intro-active'));
 render();$('status').textContent='';canvas.focus({preventScroll:true});
}
function launchIntro(){
 $('onboarding').close();hideHover();onboarding=true;introCount=0;$('activity').open=true;render();
 canvas.scrollIntoView({block:'center',behavior:'instant'});
 document.querySelectorAll('button').forEach(b=>b.disabled=true);$('skip-build').disabled=false;$('intro-progress').hidden=false;
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){finishOnboarding();return;}
 const began=performance.now(),perNeuron=300,dropEnd=COLORS.length*perNeuron,holdEnd=dropEnd+500,end=holdEnd+1500;
 function frame(now){
  if(!onboarding)return;
  const elapsed=now-began;
  if(elapsed>=end){finishOnboarding();return;}
  if(elapsed<dropEnd){
   const index=Math.floor(elapsed/perNeuron),fraction=(elapsed%perNeuron)/perNeuron,eased=1-(1-fraction)**3;
   introCount=index;draw();
   ctx.save();ctx.globalAlpha=eased;ctx.translate(0,-70*(1-eased));
   const cell=canvas.width/SIZE;
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(!game.walls.has(`${x},${y}`)){
    const levels=getLevels(game,x,y);if(levels[index]>0)paintTile(ctx,x*cell+1,y*cell+1,cell-2,levels.map((v,i)=>i<=index?v:0));
   }
   ctx.restore();
   $('intro-progress-text').textContent=`Neuron ${index+1} of 16 · spacing ${SCALES[index]} squares`;
   document.querySelectorAll('.neuron').forEach((n,i)=>n.classList.toggle('intro-active',i===index));
  }else if(elapsed<holdEnd){introCount=16;draw();$('intro-progress-text').textContent='All 16 patterns are in place.';}
  else{
   introCount=null;draw();const p=game.start,cell=canvas.width/SIZE,pulse=(elapsed-holdEnd)/1500;
   ctx.save();ctx.strokeStyle='#7758e8';ctx.lineWidth=5;ctx.globalAlpha=.9-.5*pulse;ctx.beginPath();ctx.arc((p.x+.5)*cell,(p.y+.5)*cell,cell*(.55+.5*(Math.sin(pulse*Math.PI*3)**2)),0,Math.PI*2);ctx.stroke();ctx.restore();
   $('intro-progress-text').textContent='Start at S.';
  }
  introFrame=requestAnimationFrame(frame);
 }
 introFrame=requestAnimationFrame(frame);
}
function showOnboardingPage(showGame){
 const dialog=$('onboarding');
 const title=showGame?$('game-intro-title'):$('onboarding-title');
 $('intro-science').hidden=showGame;
 $('intro-game').hidden=!showGame;
 dialog.setAttribute('aria-labelledby',title.id);
 dialog.scrollTop=0;
 title.focus({preventScroll:true});
}
$('next-onboarding').onclick=()=>showOnboardingPage(true);
$('back-onboarding').onclick=()=>showOnboardingPage(false);
$('start-onboarding').onclick=launchIntro;$('skip-onboarding').onclick=finishOnboarding;$('skip-build').onclick=finishOnboarding;
$('onboarding').addEventListener('cancel',event=>{event.preventDefault();finishOnboarding();});
const stacked=window.matchMedia('(max-width: 759px)');
function placeClues(){(stacked.matches?$('touch-clues'):$('desktop-clues')).append($('next-pattern'));}
stacked.addEventListener('change',placeClues);placeClues();
drawIntroCards();$('onboarding').showModal();showOnboardingPage(false);
