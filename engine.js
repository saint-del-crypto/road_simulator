const Traffic = (function core(){
const types=[["小客車","#4295ef",4.5,1.8,2.5,1],["小貨車","#a3aab9",6,1.4,2.3,.94],["大型貨車","#ae815a",12,.8,1.8,.85],["大客車","#20b58a",11,1,2,.9],["大型重機","#e76488",2.3,2.5,3,1],["普通機車","#efb535",1.9,2,2.5,.95]];
const modes={A:["car","car"],B:["mix","mix"],C:["car","bike"],D:["car","car","bike"],E:["car","mix"]};
const lengths=[11000,16000],defaults={mode:"A",south:1200,north:900,motor:2,heavy:12,bigBike:3,share:85,oldShare:0,newSpeed:70,oldSpeed:40,bikeSpeed:50,weather:"clear",seed:42,closed:false,incident:false,incidentDir:0,incidentLane:0,incidentKm:7,signal:false,green:40,red:20,meter:0,choice:"fixed",filtering:true};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function normalize(c={}){let o={...defaults,...c};if(!modes[o.mode])o.mode="A";for(let [k,a,b] of [["south",0,4000],["north",0,4000],["motor",0,60],["heavy",0,30],["bigBike",0,10],["share",0,100],["oldShare",0,100],["newSpeed",40,100],["oldSpeed",20,60],["bikeSpeed",20,70],["seed",0,4294967295],["incidentDir",0,1],["incidentLane",0,2],["incidentKm",.1,10.9],["green",5,180],["red",5,180],["meter",0,10]])o[k]=clamp(Number.isFinite(+o[k])?+o[k]:defaults[k],a,b);for(let k of ["seed","incidentDir","incidentLane"])o[k]=Math.floor(o[k]);return o}
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}

const paths=["M780 112 L734 112 Q690 111 657 126 Q619 138 608 161 L596 203 Q587 233 556 246 Q530 257 501 261 Q483 266 470 290 L439 321 L410 365 L350 427 L309 484 Q286 517 256 543 Q229 565 185 578 L137 597 Q99 611 83 645","M780 112 Q771 130 754 140 L727 149 L704 151 L693 181 L685 190 L687 213 Q704 239 679 225 L663 236 L665 246 L650 251 Q664 262 650 267 L644 278 L629 265 L615 272 L605 264 Q590 264 603 285 Q615 300 603 305 L598 314 L606 340 L589 355 Q574 367 566 353 L560 343 Q551 342 558 357 Q562 375 550 361 L535 357 Q528 357 531 344 Q525 330 516 343 Q499 318 502 346 L504 359 L493 367 L492 383 L496 405 Q497 420 477 420 Q452 414 451 435 L427 440 L419 456 L415 484 L416 509 L396 521 L381 547 L366 570 L350 590 L337 595 L324 584 L310 599 L299 583 L288 601 L274 587 L266 598 L247 582 L225 586 L210 594 L190 592 L173 600 L151 602 L134 608 L132 617 L118 620 L113 638 L102 647 L83 645"];
const widths=[1.8,2.05,2.5,2.5,.82,.72];
function samplePath(d){
 const tokens=d.match(/[MLQ]|-?\d+(?:\.\d+)?/g),pts=[];let i=0,x=0,y=0;
 while(i<tokens.length){let cmd=tokens[i++],a=+tokens[i++],b=+tokens[i++];if(cmd==="M"){x=a;y=b;pts.push([x,y]);continue}let u=a,v=b;if(cmd==="Q"){u=+tokens[i++];v=+tokens[i++]}let n=Math.max(4,Math.ceil((Math.hypot(a-x,b-y)+(cmd==="Q"?Math.hypot(u-a,v-b):0))/1.5));for(let j=1;j<=n;j++){let t=j/n;pts.push(cmd==="Q"?[(1-t)**2*x+2*(1-t)*t*a+t*t*u,(1-t)**2*y+2*(1-t)*t*b+t*t*v]:[x+(u-x)*t,y+(v-y)*t])}x=u;y=v}
 let dist=[0];for(let j=1;j<pts.length;j++)dist.push(dist[j-1]+Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));let total=dist.at(-1);
 function at(f){let s=clamp(f,0,1)*total,lo=0,hi=dist.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(dist[m]<=s)lo=m;else hi=m}let t=(s-dist[lo])/Math.max(1e-9,dist[hi]-dist[lo]);return [pts[lo][0]+(pts[hi][0]-pts[lo][0])*t,pts[lo][1]+(pts[hi][1]-pts[lo][1])*t]}return {at,total}
}
const geometry=paths.map(samplePath),STEP=20;
function curveProfile(r,d,weather,type){
 let L=lengths[r],n=Math.ceil(L/STEP),g=geometry[r],scale=L/g.total,lat=(weather==="rain"?1.25:weather==="wind"?1.6:2.0)*(type===2||type===3?.74:type>=4?.85:1),v=[];
 for(let i=0;i<=n;i++){let s=Math.min(L,i*STEP),f=(d===0?s:L-s)/L,delta=35/L,a=g.at(f-delta),b=g.at(f),c=g.at(f+delta),u=[b[0]-a[0],b[1]-a[1]],w=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lw=Math.hypot(...w),angle=lu*lw>1e-8?Math.acos(clamp((u[0]*w[0]+u[1]*w[1])/(lu*lw),-1,1)):0;let radius=(lu+lw)*scale/Math.max(.00001,2*angle);v.push(Math.max(12/3.6,Math.sqrt(lat*radius)))}
 let brake=weather==="rain"?1.1:1.6;for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*brake*STEP));return v
}

const bucket=()=>({n:0,time:0,delay:0,dist:0});
class Engine{
constructor(c){this.c=normalize(c);this.t=0;this.id=0;this.active=[];this.queues=Array.from({length:4},()=>[]);this.random=[rng(this.c.seed+11),rng(this.c.seed+97)];this.next=[0,0];this.lastEntry=Array(4).fill(-Infinity);this.arrivals=0;this.finished=0;this.routes=Array.from({length:2},bucket);this.types=Array.from({length:6},bucket);this.dirs=Array.from({length:2},bucket);this.crossings=[];this.conflicts=0;this.maxQueue=0;this.history=[];this.lastSample=0;this.curves=Array.from({length:2},(_,r)=>Array.from({length:2},(_,d)=>types.map((_,t)=>curveProfile(r,d,this.c.weather,t))));this.filterPasses=0;}
lanes(r){return r===0?modes[this.c.mode]:["mix"]}
allowed(r,t,l){let k=this.lanes(r)[l];if(!k)return false;if(r===1)return true;if(t===5)return k!=="car"&&this.c.mode!=="A";if(k==="bike")return false;if(t===2||t===3)return l===this.lanes(r).map(x=>x!=="bike").lastIndexOf(true);return true}
tunnel(v,s=v.s){let p=v.d===0?s:lengths[v.r]-s;return v.r===0&&p>=6300&&p<=10950}
target(v,s=v.s){let c=this.c,lim=v.r===0?c.newSpeed:c.oldSpeed;if(v.r===0&&this.lanes(0)[v.l]==="bike")lim=Math.min(lim,c.bikeSpeed);let speed=lim/3.6*Math.min(1,types[v.type][5]*v.factor)*(c.weather==="rain"?.82:c.weather==="wind"?.9:1);let p=this.curves[v.r][v.d][v.type],i=clamp(Math.floor(s/STEP),0,p.length-1);return Math.max(2,Math.min(speed,p[i],v.filtering?25/3.6:Infinity))}
gap(v){return this.tunnel(v)?(v.type===2||v.type===3?100:v.type===5?30:50):(v.type>=4?1.2:v.type===2||v.type===3?4:2)}
make(d){const u=this.random[d],p=u()*100,heavy=u(),light=u(),choice=u()*100,factor=.88+u()*.18,reaction=1.1+u()*.7,c=this.c;let type=p<c.motor?5:p<c.motor+c.bigBike?4:p<c.motor+c.bigBike+c.heavy?(heavy<.8?2:3):light<.15?1:0;let r=type===5?(c.mode!=="A"&&choice<c.share?0:1):choice<c.oldShare?1:0;if(c.choice==="time"&&type!==5){r=11000/(c.newSpeed/3.6)+this.queues[d].length*2.5<=16000/(c.oldSpeed/3.6*.85)+this.queues[2+d].length*2.5?0:1}if(c.closed)r=1;this.queues[r*2+d].push({id:++this.id,r,d,type,l:0,s:0,v:0,y:null,goal:null,goalLane:null,filtering:false,factor,reaction,born:this.t,change:-100,conflict:-100});this.arrivals++}
obstacle(r,d,l){let c=this.c;return r===0&&c.incident&&d===c.incidentDir&&l===Math.min(c.incidentLane,this.lanes(0).length-1)?{s:c.incidentKm*1000,v:0,type:0,length:8}:null}

center(v,l=v.l){let k=this.lanes(v.r)[l];return (l+.5)*3.5+(k==="mix"&&v.type<2?-.25:0)}
lateral(v){return v.y??this.center(v)}
body(v){return {s:v.s,y:this.lateral(v),length:v.length||types[v.type][2],width:v.width||widths[v.type],v:v.v,id:v.id}}
overlapY(a,b,margin=.12){return Math.abs(a.y-b.y)<(a.width+b.width)/2+margin}
space(a,b){return b.s-a.s-(a.length+b.length)/2}
index(){let g=Array.from({length:4},()=>new Map());for(let v of this.active){let k=v.r*2+v.d,b=Math.floor(v.s/30),m=g[k];if(!m.has(b))m.set(b,[]);m.get(b).push(v)}return g}
near(g,v,back=40,front=240){let m=g[v.r*2+v.d],a=[];for(let i=Math.floor((v.s-back)/30);i<=Math.floor((v.s+front)/30);i++){for(let w of m.get(i)||[])if(w!==v)a.push(w)}let o=this.obstacle(v.r,v.d,Math.min(this.c.incidentLane,this.lanes(v.r).length-1));if(o&&o.s>=v.s-back&&o.s<=v.s+front)a.push({...o,y:(Math.min(this.c.incidentLane,this.lanes(v.r).length-1)+.5)*3.5,width:3.4,id:-1});return a}
leader(v,near){let a=this.body(v),best=null,gap=Infinity;for(let w of near){let b=this.body(w);if(b.s>=a.s&&this.overlapY(a,b)){let d=this.space(a,b);if(d<gap){gap=d;best=w}}}return [best,gap]}
safeMove(v,goal,near,front=2,back=2){let a=this.body(v),lo=Math.min(a.y,goal)-a.width/2-.12,hi=Math.max(a.y,goal)+a.width/2+.12;for(let w of near){let b=this.body(w);if(b.y+b.width/2<=lo||b.y-b.width/2>=hi)continue;let ds=b.s-a.s,body=(a.length+b.length)/2;if(ds>=0&&ds<body+front||ds<0&&-ds<body+back)return false}return true}
filterSlots(v){let ls=this.lanes(v.r);if(!this.c.filtering||v.type!==5||ls[v.l]!=="mix"||this.tunnel(v)||this.tunnel(v,v.s+100))return [];let a=[];if(ls[v.l+1]==="mix"&&this.allowed(v.r,v.type,v.l+1))a.push((v.l+1)*3.5);if(ls[v.l-1]==="mix"&&this.allowed(v.r,v.type,v.l-1))a.push(v.l*3.5);if(v.l===ls.length-1)a.push((v.l+1)*3.5-widths[v.type]/2-.10);return a}
collisionCount(){let g=this.index(),n=0;for(let v of this.active){let a=this.body(v);for(let w of this.near(g,v,15,15)){if(w.id<=v.id&&w.id!==-1)continue;let b=this.body(w);if(this.overlapY(a,b,0)&&Math.abs(a.s-b.s)<(a.length+b.length)/2-1e-6)n++}}return n}
step(dt=.5){this.t+=dt;let c=this.c;for(let v of this.active){v.ps=v.s;v.py=this.lateral(v)}for(let d=0;d<2;d++){let rate=(d===0?c.south:c.north)/3600;if(rate<=0){this.next[d]=this.t;continue}while(this.next[d]<=this.t){this.make(d);this.next[d]+=Math.max(.05,-Math.log(Math.max(1e-9,1-this.random[d]()))/rate)}}
let g=this.index(),decision=Math.floor(this.t/2)!==Math.floor((this.t-dt)/2);
for(let v of this.active){let near=this.near(g,v,45,240);if(v.goal==null&&decision&&!this.tunnel(v)){
 let [lead,gap]=this.leader(v,near),center=this.center(v),returnSoon=this.tunnel(v,v.s+100),filter=v.filtering;
 if(filter&&(returnSoon||(!lead&&v.v>5.8)||!this.filterSlots(v).length)){if(this.safeMove(v,center,near,Math.max(2,v.v*.6),3)){v.goal=center;v.goalLane=v.l}}
 else if(!filter&&this.t-v.change>4){
  if(v.type===5&&lead&&lead.v<20/3.6&&gap<25&&v.v<25/3.6){for(let y of this.filterSlots(v)){if(this.safeMove(v,y,near,2,2)){v.goal=y;v.goalLane=v.l;v.filtering=true;this.filterPasses++;break}}}
  if(v.goal==null&&!returnSoon&&gap<Math.max(25,v.v*3.5)&&this.t-v.change>8){let best=null,score=gap;for(let l of [v.l-1,v.l+1]){if(!this.allowed(v.r,v.type,l))continue;let y=this.center(v,l);if(!this.safeMove(v,y,near,Math.max(8,v.v*1.2),Math.max(8,v.v)))continue;let test={...v,y,l},[,front]=this.leader(test,near);if(front>score+15){best=l;score=front}}if(best!==null){v.goal=this.center(v,best);v.goalLane=best}}
  if(v.goal==null&&!returnSoon&&this.t-v.change>8&&this.allowed(v.r,v.type,v.l+1)&&gap>Math.max(40,v.v*4)){let l=v.l+1,y=this.center(v,l),[,front]=this.leader({...v,y,l},near);if(front>Math.max(40,v.v*4)&&this.safeMove(v,y,near,Math.max(8,v.v*1.2),Math.max(8,v.v))){v.goal=y;v.goalLane=l}}
 }
}
if(v.goal!=null){let y=this.lateral(v),next=y+clamp(v.goal-y,-dt*.8,dt*.8);if(this.safeMove(v,next,near,.25,.25)){v.y=next;if(Math.abs(next-v.goal)<1e-6){v.l=v.goalLane;v.goal=null;v.goalLane=null;v.change=this.t;if(Math.abs(v.y-this.center(v))<.01)v.filtering=false}}}
}
for(let k=0;k<4;k++){let q=this.queues[k],r=k>>1;if(!q.length||r===0&&c.signal&&this.t%(c.green+c.red)>=c.green||r===0&&this.t-this.lastEntry[k]<c.meter)continue;for(let i=0;i<Math.min(q.length,12);){let v=q[i],best=-1,space=0;let near=this.near(g,v,0,80);for(let l=this.lanes(r).length-1;l>=0;l--){if(!this.allowed(r,v.type,l))continue;let y=this.center(v,l),test={...v,l,y},[,gap]=this.leader(test,near);if(gap>Math.max(9,Math.min(this.target(test),15)*1.25)&&gap>space&&this.safeMove(test,y,near,8,1)){best=l;space=gap}}if(best<0){i++;continue}v.l=best;v.y=this.center(v);v.v=Math.min(this.target(v),space/2,16);v.ps=0;v.py=v.y;v.acc=0;q.splice(i,1);this.active.push(v);let m=g[k];if(!m.has(0))m.set(0,[]);m.get(0).push(v);this.lastEntry[k]=this.t;if(r===0&&c.meter>0)break}}
let ordered=[...this.active].sort((a,b)=>b.s-a.s);
for(let v of ordered){let near=this.near(g,v,40,240),[a,gap]=this.leader(v,near),ty=types[v.type],dv=v.v-(a?.v||0),want=this.gap(v)+Math.max(0,v.v*v.reaction+v.v*dv/(2*Math.sqrt(ty[3]*ty[4]))),target=this.target(v);
 if(v.filtering){let close=near.filter(w=>w.id!==-1&&w.type<4&&Math.abs(w.s-v.s)<18&&Math.abs(this.lateral(w)-v.y)<3);if(close.length)target=Math.min(target,Math.min(...close.map(w=>w.v))+10/3.6)}
 let acc=clamp(ty[3]*(1-(v.v/Math.max(.5,target))**4-(a?(want/Math.max(.2,gap))**2:0)),-7,ty[3]);if(acc>0)acc=Math.min(acc,Math.max(0,v.acc||0)+2.5*dt);v.acc=acc;if(a&&dv>1&&gap/dv<2&&this.t-v.conflict>5){this.conflicts++;v.conflict=this.t}let nv=Math.max(0,v.v+acc*dt),move=(v.v+nv)*.5*dt;if(a)move=Math.min(move,Math.max(0,gap-.3));if((v.filtering||v.goal!=null)&&!this.tunnel(v)&&this.tunnel(v,v.s+move+1))move=0;
 v.s+=move;v.v=Math.min(nv,move/dt);
}
let remain=[];for(let v of this.active){if(v.s>=lengths[v.r]){let time=this.t-v.born,free=lengths[v.r]/this.target(v,lengths[v.r]/2);for(let b of [this.routes[v.r],this.types[v.type],this.dirs[v.d]]){b.n++;b.time+=time;b.delay+=Math.max(0,time-free);b.dist+=lengths[v.r]}this.finished++;this.crossings.push(this.t)}else remain.push(v)}this.active=remain;while(this.crossings.length&&this.crossings[0]<this.t-300)this.crossings.shift();this.maxQueue=Math.max(this.maxQueue,this.queues.reduce((a,b)=>a+b.length,0));if(this.t-this.lastSample>=60){this.lastSample=this.t;let m=this.metrics();this.history.push({t:this.t,speed:m.speed,flow:m.flow,queue:m.queue});if(this.history.length>240)this.history.shift()}}
metrics(){let n=this.active.length,q=this.queues.reduce((a,b)=>a+b.length,0),sum=this.routes.reduce((a,b)=>a+b.time,0),delay=this.routes.reduce((a,b)=>a+b.delay,0);const stat=b=>({n:b.n,travel:b.n?b.time/b.n/60:null,delay:b.n?b.delay/b.n:null});return{t:this.t,active:n,queue:q,arrivals:this.arrivals,finished:this.finished,speed:n?this.active.reduce((a,b)=>a+b.v,0)/n*3.6:0,flow:this.crossings.length*3600/Math.max(1,Math.min(300,this.t)),travel:this.finished?sum/this.finished/60:null,delay:this.finished?delay/this.finished:null,maxQueue:this.maxQueue,conflicts:this.conflicts,filterPasses:this.filterPasses,density:n/(2*(11*this.lanes(0).length+16)),routes:this.routes.map(stat),types:this.types.map(stat),dirs:this.dirs.map(stat)}}
}
return {Engine,types,modes,lengths,defaults,normalize,widths,paths,geometry};
})();
if(typeof module !== 'undefined') module.exports=Traffic;
