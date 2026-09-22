export const SIZE = 16;
export const START = {x:0,y:8};
export const GOAL = {x:15,y:8};
export const COLORS = ['#7758e8','#e94f91','#ef8a23','#169b75','#2478dc','#d23b3b','#9b43b6','#9a691c','#08a6b0','#bc9a08','#5368a8','#df6244','#627e25','#bf4381','#416b62','#695040'];
// Connectivity is checked on the actual walkable graph, not a reserved straight lane.
function walkBoard(walls, blocked=null) {
 const key=p=>`${p.x},${p.y}`, start=key(START), goal=key(GOAL);
 const queue=[START], parents=new Map([[start,null]]);
 for(let head=0;head<queue.length;head++){
  const p=queue[head];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n={x:p.x+dx,y:p.y+dy},k=key(n);
   if(n.x<0||n.y<0||n.x>=SIZE||n.y>=SIZE||walls.has(k)||k===blocked||parents.has(k))continue;
   parents.set(k,key(p));queue.push(n);
  }
 }
 const path=[];
 if(parents.has(goal))for(let k=goal;k!==null;k=parents.get(k))path.unshift(k);
 return {path,reachable:parents.size};
}
function offersChoices(walls) {
 const result=walkBoard(walls);
 if(result.reachable!==SIZE*SIZE-walls.size||result.path.length<20||result.path.length>30)return false;
 // No single intermediate square may be mandatory for reaching the goal.
 return result.path.slice(1,-1).every(k=>walkBoard(walls,k).path.length>0);
}
function shortestRouteCount(walls) {
 const start=`${START.x},${START.y}`,goal=`${GOAL.x},${GOAL.y}`;
 const queue=[START],distance=new Map([[start,0]]),counts=new Map([[start,1]]);
 for(let head=0;head<queue.length;head++){
  const p=queue[head],key=`${p.x},${p.y}`,nextDistance=distance.get(key)+1;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const n={x:p.x+dx,y:p.y+dy},k=`${n.x},${n.y}`;
   if(n.x<0||n.y<0||n.x>=SIZE||n.y>=SIZE||walls.has(k))continue;
   if(!distance.has(k)){distance.set(k,nextDistance);counts.set(k,0);queue.push(n);}
   if(distance.get(k)===nextDistance)counts.set(k,Math.min(100000,counts.get(k)+counts.get(key)));
  }
 }
 return counts.get(goal)||0;
}
function smallIslands(walls) {
 const seen=new Set();
 for(const key of walls){
  if(seen.has(key))continue;
  const queue=[key];seen.add(key);
  for(let h=0;h<queue.length;h++){
   const [x,y]=queue[h].split(',').map(Number);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const k=`${x+dx},${y+dy}`;
    if(walls.has(k)&&!seen.has(k)){seen.add(k);queue.push(k);}
   }
  }
  if(queue.length>5)return false;
 }
 return true;
}
export function makeWalls(seed=1) {
 let walls=new Set(),s=seed*7919+17;
 const random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 // Small central islands interrupt the direct crossing without partitioning the board.
 for(const [x,y] of [[5,7],[10,8]])for(let dx=0;dx<2;dx++)for(let dy=0;dy<2;dy++)walls.add(`${x+dx},${y+dy}`);
 const protectedTile=(x,y)=>Math.abs(x-START.x)+Math.abs(y-START.y)<=2||Math.abs(x-GOAL.x)+Math.abs(y-GOAL.y)<=2;
 function tryIsland(x,y,w,h){
  const candidate=new Set(walls);
  for(let dx=0;dx<w;dx++)for(let dy=0;dy<h;dy++){
   const px=x+dx,py=y+dy;
   if(px>=0&&py>=0&&px<SIZE&&py<SIZE&&!protectedTile(px,py))candidate.add(`${px},${py}`);
  }
  if(smallIslands(candidate)&&offersChoices(candidate)&&shortestRouteCount(candidate)>=40)walls=candidate;
 }
 // Edge islands don't become perimeter walls or corridors.
 for(const x of [0,SIZE-1])for(const y of [2,12])tryIsland(x,y,1,2);
 for(const y of [0,SIZE-1])for(const x of [3,11])tryIsland(x,y,2,1);
 for(let n=0;n<65&&walls.size<52;n++){
  const horizontal=random()<.5;
  tryIsland(1+Math.floor(random()*(SIZE-2)),1+Math.floor(random()*(SIZE-2)),horizontal?2:1,horizontal?1:2);
 }
 return walls;
}
// Each neuron has circular fields centered on an explicit triangular lattice.
// Six equally distant nearest neighbors form the hexagonal arrangement.
export const SCALES = [3,4,5,6,3.5,4.5,5.5,6.5,3.25,4.25,5.25,6.25,3.75,4.75,5.75,6.75];
export const PHASES = [[0,0],[1,1],[2,0],[0,2],[1.5,.5],[2,2],[.5,1.5],[3,1],[.8,2.4],[2.6,.8],[1.2,3.2],[3.1,2.2],[2.3,1.3],[.4,3.4],[3.5,.5],[1.8,2.8]];
export const FIELD_RADIUS = 0.68;
export function activation(x,y,i) {
 const spacing=SCALES[i], [ox,oy]=PHASES[i];
 const rowHeight=spacing*Math.sqrt(3)/2;
 const row=Math.round((y-oy)/rowHeight);
 let distance=Infinity;
 for(let r=row-1;r<=row+1;r++){
  const column=Math.round((x-ox-spacing*r/2)/spacing);
  for(let c=column-1;c<=column+1;c++){
   const cx=ox+spacing*(c+r/2),cy=oy+rowHeight*r;
   distance=Math.min(distance,Math.hypot(x-cx,y-cy));
  }
 }
 if(distance>=FIELD_RADIUS)return 0;
 return 0.4+0.6*(1-(distance/FIELD_RADIUS)**2);
}
const coord=p=>`${p.x},${p.y}`;
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
export function createGame(seed=1) {return {seed,walls:makeWalls(seed),phase:'explore',position:{...START},start:{...START},goal:{...GOAL},route:[{...START}],step:0,mistakes:0,chapter:0,replayRoute:[],visitedReplay:[],boardLevels:null,sequence:null};}
export function getLevels(game,x,y){return game.boardLevels?.get(`${x},${y}`)||COLORS.map((_,i)=>activation(x,y,i));}
export function getTargetLevels(game){return game.phase==='replay'?game.sequence[game.step+1]:null;}
const signature=levels=>levels.map((v,i)=>v>0?i:-1).filter(i=>i>=0).join(',');
export function getTieHint(game){
 const target=getTargetLevels(game);if(!target)return null;
 const expected=game.replayRoute[game.step-game.chapterOffset+1];
 const sig=signature(target);
 const matches=DIRS.filter(([dx,dy])=>{const x=game.position.x+dx,y=game.position.y+dy;return x>=0&&y>=0&&x<SIZE&&y<SIZE&&!game.walls.has(`${x},${y}`)&&signature(getLevels(game,x,y))===sig;});
 return matches.length>1?expected:null;
}
function newRoute(length,seed){
 const random=rng(seed),start={x:0,y:random()<.5?0:15},path=[start],seen=new Set([coord(start)]);let budget=80000;
 function search(){
  if(--budget<=0)return false;
  const remaining=length-path.length+1,p=path[path.length-1];
  if(remaining===0)return length<15||p.x>=12;
  if(length>=15&&12-p.x>remaining)return false;
  const options=DIRS.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy,rank:random()})).filter(n=>n.x>=0&&n.y>=0&&n.x<SIZE&&n.y<SIZE&&!seen.has(coord(n)));
  options.sort((a,b)=>remaining<18?(b.x-a.x)*.6+a.rank-b.rank:a.rank-b.rank);
  for(const n of options){const next={x:n.x,y:n.y},k=coord(next);seen.add(k);path.push(next);if(search())return true;path.pop();seen.delete(k);if(budget<=0)break;}
  return false;
 }
 if(search())return path;
 // Bounded fallback: a connected self-avoiding snake, still distinct from the original start.
 const fallback=[];
 for(let row=0;row<SIZE;row++)for(let c=0;c<SIZE;c++){fallback.push({x:row%2?15-c:c,y:start.y===0?row:15-row});if(fallback.length===length+1)return fallback;}
}
function prepareChapter(game){
 game.chapterOffset=game.step;game.chapter++;
 const length=Math.min(48,game.route.length-1-game.step),seed=game.seed*1237+game.chapter*9011;
 game.replayRoute=newRoute(length,seed);game.start={...game.replayRoute[0]};game.goal={...game.replayRoute.at(-1)};game.position={...game.start};game.visitedReplay=[{...game.start}];
 const reserved=new Set(game.replayRoute.map(coord)),random=rng(seed+111);let walls=new Set();
 function connected(candidate){const seen=new Set([coord(game.start)]),q=[game.start];for(let h=0;h<q.length;h++){const p=q[h];for(const [dx,dy]of DIRS){const n={x:p.x+dx,y:p.y+dy},k=coord(n);if(n.x<0||n.y<0||n.x>=SIZE||n.y>=SIZE||candidate.has(k)||seen.has(k))continue;seen.add(k);q.push(n);}}return seen.size===SIZE*SIZE-candidate.size;}
 for(let n=0;n<180&&walls.size<48;n++){
  const x=Math.floor(random()*SIZE),y=Math.floor(random()*SIZE),candidate=new Set(walls);
  for(let dx=0;dx<2;dx++){const k=`${x+dx},${y}`;if(x+dx<SIZE&&!reserved.has(k))candidate.add(k);}
  if(smallIslands(candidate)&&connected(candidate))walls=candidate;
 }
 game.walls=walls;game.boardLevels=new Map();
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)game.boardLevels.set(`${x},${y}`,COLORS.map((_,i)=>activation(x+game.chapter*2.7,y+game.chapter*1.3,i)));
 game.replayRoute.forEach((p,i)=>game.boardLevels.set(coord(p),[...game.sequence[game.chapterOffset+i]]));
 // Remove accidental matching decoys where possible. Preserved route patterns never change.
 game.replayRoute.slice(0,-1).forEach((p,i)=>{
  const target=game.sequence[game.chapterOffset+i+1],sig=signature(target);
  for(const [dx,dy]of DIRS){const x=p.x+dx,y=p.y+dy,k=`${x},${y}`;if(x<0||y<0||x>=SIZE||y>=SIZE||reserved.has(k)||walls.has(k))continue;
   const levels=game.boardLevels.get(k);
   if(signature(levels)===sig){const copy=[...levels];copy[15]=copy[15]>0?0:1;game.boardLevels.set(k,copy);}
  }
 });
}
export function beginReplay(game){
 if(!['ready','replay','won'].includes(game.phase)||game.route.length<2)return false;
 if(!game.sequence)game.sequence=game.route.map(p=>COLORS.map((_,i)=>activation(p.x,p.y,i)));
 game.phase='replay';game.step=0;game.mistakes=0;game.chapter=0;prepareChapter(game);return true;
}
export function move(game,dx,dy){
 if(Math.abs(dx)+Math.abs(dy)!==1||!['explore','replay'].includes(game.phase))return 'inactive';
 const next={x:game.position.x+dx,y:game.position.y+dy};
 if(next.x<0||next.y<0||next.x>=SIZE||next.y>=SIZE||game.walls.has(coord(next)))return 'blocked';
 if(game.phase==='replay'){
  const expected=game.replayRoute[game.step-game.chapterOffset+1];
  if(next.x!==expected.x||next.y!==expected.y){game.mistakes++;return 'lava';}
  game.position=next;game.step++;game.visitedReplay.push({...next});
  if(game.step===game.route.length-1){game.phase='won';return 'won';}
  if(game.step-game.chapterOffset===game.replayRoute.length-1){prepareChapter(game);return 'new-grid';}
  return 'moved';
 }
 game.position=next;game.route.push(next);
 if(next.x===GOAL.x&&next.y===GOAL.y){game.phase='ready';return 'ready';}return 'moved';
}

// Blank means none of the neurons fires at this square.
export function tileColor(x,y) {
 const active=COLORS.map((_,i)=>activation(x,y,i));
 const total=active.reduce((a,b)=>a+b,0);
 if(total===0)return '#ffffff';
 const rgb=[0,1,2].map(channel=>Math.round(COLORS.reduce((sum,color,i)=>sum+parseInt(color.slice(1+channel*2,3+channel*2),16)*active[i],0)/total));
 return `rgb(${rgb.join(',')})`;
}
