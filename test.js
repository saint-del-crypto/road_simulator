const assert=require("node:assert/strict");
const T=require("./engine.js");
let demand;
for(const mode of Object.keys(T.modes)){
  const e=new T.Engine({...T.defaults,mode,south:2000,north:1700,motor:40,incident:true,incidentKm:2,seed:19});
  for(let i=0;i<1200;i++){
    e.step();
    assert.equal(e.collisionCount(),0,mode+" step "+i);
    assert.ok(e.active.every(v=>e.allowed(v.r,v.type,v.l)&&v.y-T.widths[v.type]/2>=0&&v.y+T.widths[v.type]/2<=e.lanes(v.r).length*3.5+1e-6));
  }
  const m=e.metrics();
  assert.equal(m.arrivals,m.active+m.queue+m.finished);
  assert.ok(Number.isFinite(m.speed));
  if(demand===undefined)demand=m.arrivals;
  assert.equal(m.arrivals,demand);
  console.log(mode,"overlap=0",m.arrivals,"filter starts",m.filterPasses);
}
const off=new T.Engine({...T.defaults,mode:"B",motor:40,filtering:false,incident:true,incidentKm:1});
for(let i=0;i<1200;i++)off.step();
assert.equal(off.filterPasses,0);
const e=new T.Engine(T.defaults);
const speeds=e.curves[1][0][0].map(x=>Math.min(40,x*3.6));
assert.ok(Math.min(...speeds)<35&&Math.max(...speeds)>=39);
console.log("All tests passed");
