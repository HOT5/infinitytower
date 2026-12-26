// Timberfall hero. Shared by the browser and the Pixelorama cel exporter.
// The (0,0,0) vertex belongs to the cut face. Each sprig has its own 3D plane.
function paintCedar(t, p, paint, {part='all', feet=true}={}) {
 const {box,poly,oval,segment}=paint;
 const bark=p.bark, green=['#112926','#1d3d34','#2f6350','#528c60','#84ad68','#c1cc7d'];
 const x=t.x,y=t.y,r=t.r,h=t.h, a=t.angle, s=Math.sin(a), c=Math.cos(a);
 const project=(u,v,z)=>{
  const along=u*c+z*s, up=z*c-u*s;
  return [x+t.ux*along-t.uy*v,y+.59*(t.uy*along+t.ux*v)-up-3];
 };
 const bend=z=>Math.sin(z/h*3.9)*4-z/h*3;
 const stem=z=>project(bend(z),-4*Math.sin(z/h*3.4),z);
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const numeric=rng(21927), sprigs=[];
 for(let tier=0;tier<10;tier++){
  const z=h*(.39+tier*.060), radius=h*(.219-tier*.0200);
  for(let branch=0;branch<4;branch++){
   const az=branch*1.5708+tier*2.39+numeric()*.75;
   const length=radius*(.68+numeric()*.43);
   const u=Math.cos(az),v=Math.sin(az);
   sprigs.push({u,v,z,l:length,j:numeric(),depth:project(u*length,v*length,z)[1]});
  }
 }
 sprigs.sort((a,b)=>a.depth-b.depth);
 if(part==='shadow'){
  const ground=(u,v,z)=>{
   const along=u*c+z*s, up=Math.max(0,z*c-u*s);
   return [x+t.ux*along-t.uy*v+.26*up,y+.59*(t.uy*along+t.ux*v)+.12*up];
  };
  const top=ground(0,0,h);
  segment([x,y],top,r*.93,'#18262ba5');
  for(const limb of sprigs){
   const q=ground(limb.u*limb.l,limb.v*limb.l,limb.z);
   oval(q[0],q[1],1+limb.l*.48,1+limb.l*.14,'#1522304c');
  }
  oval(x,y+3,r*1.85,r*.57,'#15262ab4');
  return;
 }
 if(feet&&(part==='all'||part==='stump')){
  oval(x,y+3,r*2.15,r*.65,'#20352f');
  for(const [dx,dy] of [[-17,8],[-15,-4],[14,7],[12,-5],[-5,10]]){
   segment([x,y-2],[x+dx*r/7,y+dy*r/7],2.7,bark[0]);
   segment([x,y-3],[x+dx*r/8,y+dy*r/8],.85,bark[2]);
  }
  if(t.state!=='ready'){
   poly([[x-r,y-6],[x+r,y-7],[x+r*.86,y+2],[x+r*.42,y+4],[x-r*.66,y+3]],bark[1]);
   box(x-r*.77,y-3,2,6,bark[2]);box(x+r*.51,y-3,2,5,bark[0]);
   oval(x,y-6,r,3.8,'#e1ba7d');oval(x-.5,y-6,r*.78,2.7,'#ad754e');
   oval(x-.3,y-6,r*.56,1.9,'#e9c990');oval(x+.3,y-6,r*.32,1,'#b48655');
   box(x+1,y-6,1,1,'#fff0ae');box(x-r+1,y-7,2,1,'#fae3a9');
   segment([x+1,y-5],[x+r-1,y-4],.5,'#694735');
   poly([[x-r,y-5],[x-r-2,y-9],[x-r+3,y-7]],'#d79a5e');
  }
 }
 if(part==='stump')return;
 if(part==='all'||part==='wood'){
  for(let i=0;i<13;i++){
   const f=i/13,next=(i+1)/13;
   const q=stem(h*f),v=stem(h*next),width=r*(1-f*.87);
   segment(q,v,width,bark[0]);
   segment([q[0]-width*.22,q[1]-1],[v[0]-width*.18,v[1]-1],width*.76,bark[1]);
   segment([q[0]-width*.46,q[1]-1],[v[0]-width*.42,v[1]-1],width*.24,bark[2]);
  }
  for(const branch of sprigs){
   const q=stem(branch.z),v=project(branch.u*branch.l*.95,branch.v*branch.l*.95,branch.z+branch.l*.11);
   segment(q,v,Math.max(.7,r*(1-branch.z/h)*.51),bark[0]);
   segment([q[0]-1,q[1]-1],[v[0],v[1]-1],.6,bark[2]);
  }
  for(let i=0;i<25;i++){
   const z=numeric()*h*.61,off=(numeric()-.42)*r*(1-z/h),q=stem(z),v=stem(z+2+numeric()*9);
   segment([q[0]+off,q[1]-1],[v[0]+off,v[1]-1],.5,i%6===0?bark[3]:bark[0]);
  }
  if(t.state!=='ready'){
   const q=stem(0);
   oval(q[0],q[1]-1,r*.82,2.6,'#a9744c');
   oval(q[0]-1,q[1]-1,r*.53,1.6,'#e3bf85');
  }
 }
 if(part!=='all'&&part!=='crown')return;
 for(const {u,v,z,l,j} of sprigs){
  const at=(f,k,lift=0)=>project(bend(z)*.4+l*(u*f-v*k),l*(v*f+u*k),z+l*(.24*Math.sin(f*2.8)-.10*f+lift));
  const leaf=(coords,col)=>poly(coords.map(q=>at(...q)),green[col]);
  leaf([[.12,0],[.47,-.20],[.29,-.23],[.76,-.34],[.61,-.39],[1.06,-.32],[.93,-.42],[1.25,-.24],[1.18,-.34],[1.49,-.10],[1.60,.04],[1.27,.14],[1.43,.21],[1.04,.23],[1.16,.33],[.68,.24],[.76,.36],[.46,.21],[.21,.12]],0);
  leaf([[.19,0],[.54,-.17],[.75,-.29],[1.04,-.26],[1.21,-.19],[1.51,.02],[1.19,.06],[1.09,.18],[.79,.16],[.73,.27],[.45,.12]],1);
  leaf([[.29,-.02,.04],[.58,-.16,.06],[.77,-.27,.03],[.96,-.24],[.91,-.16],[1.17,-.18],[1.34,-.03],[1.08,-.06],[.88,.03],[.73,.15],[.59,.08]],2);
  leaf([[.63,-.161,.057],[.79,-.245,.04],[.94,-.223,.01],[.81,-.167],[1.02,-.149],[1.10,-.087],[.88,-.093],[.71,-.113]],3);
  for(const sign of [-1,1]){
   const f=.76+j*.22;
   leaf([[f-.26,0],[f-.15,sign*.15,.03],[f-.07,sign*.38,.015],[f+.16,sign*.48],[f+.10,sign*.30],[f+.26,sign*.27],[f+.21,sign*.16],[f+.37,sign*.12],[f+.17,0]],1);
   leaf([[f-.18,sign*.083],[f-.04,sign*.30,.024],[f+.12,sign*.40],[f+.064,sign*.26],[f+.23,sign*.215],[f+.12,sign*.14]],2);
   if(l>15)leaf([[f-.037,sign*.26,.02],[f+.10,sign*.37],[f+.058,sign*.26],[f+.14,sign*.2]],3);
  }
  const q=at(.65+j*.33,-.20,.04),v1=at(1.11+j*.18,-.11,.03);
  if(l>6) {
   segment(q,v1,.55,green[j>.72?5:4]);
   for(let i=0;i<4;i++){const m=at(.45+i*.19,-.12+(i%2)*.24,.04);box(m[0],m[1],1+(i%2),1,green[i===0?4:3]);}
  }
 }
 const tip=stem(h),m=stem(h*.91);
 segment(m,tip,2.5,green[1]);segment([m[0]-1,m[1]-2],[tip[0]-1,tip[1]-1],1,green[4]);
}
