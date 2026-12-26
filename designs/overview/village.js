(() => {
  (window.ITViews ||= {}).village = ({root,state,update,PIXI}) => {
    const jobs = [['miners','Miners','Mine','#ffb845'],['stokers','Stokers','Powerhouse','#ee9268'],['researchers','Researchers','Laboratory','#8ebeff']];
    // Residential cells run left to right across the two streets.
    const cells = Array.from({length:12},(_,i)=>[[42,60,78,114,132,150][i%6],i<6?144:177]);
    root.innerHTML = `<style>
    .itv{container-type:inline-size;color:#f2eee6;font:500 14px "Space Grotesk",system-ui,sans-serif}
    .itv *{box-sizing:border-box}
    .itv .layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(310px,36%);gap:18px;align-items:start;max-width:1120px;margin:auto}
    .itv article,.itv section{background:#181c25;border:1px solid #2c3443;border-radius:12px;padding:clamp(12px,2cqw,20px);min-width:0}
    .itv aside{display:grid;gap:14px;min-width:0}
    .itv header,.itv .line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .itv header{margin-bottom:14px}
    .itv h2{margin:0;font:400 22px Excalifont,sans-serif;color:inherit}
    .itv small,.itv label,.itv .hint{color:#a3afc3;font-size:13px}
    .itv small{display:block}
    .itv input{accent-color:#ffb845;vertical-align:middle}
    .itv .mapbox{position:relative;aspect-ratio:1;background:#414930;border-radius:8px;overflow:hidden}
    .itv canvas{width:100%;height:100%;display:block;image-rendering:pixelated}
    .itv button{cursor:pointer;background:#252d3b;border:1px solid #394355;color:inherit;border-radius:7px;min-width:34px;height:36px;font:700 18px system-ui}
    .itv button:hover:enabled{filter:brightness(1.2)}
    .itv button:focus-visible{outline:2px solid #8ebeff;outline-offset:2px}
    .itv button:disabled{cursor:default;opacity:.46}
    .itv .cell{position:absolute;transform:translate(-50%,-50%);width:9%;height:10%;min-width:0;padding:0;background:transparent;color:#f9edc3;border:1px dashed #efe6bc90;border-radius:3px;font-size:clamp(12px,2cqw,22px)}
    .itv .cell:disabled{opacity:1;border:0}
    .itv .cell:hover:enabled,.itv .cell[aria-pressed=true]{background:#ffb84538;color:#ffcf79;border:2px solid #ffb845}
    .itv .hint{margin-top:10px}
    .itv .meter{height:8px;background:#303948;border-radius:6px;overflow:hidden;margin:12px 0}
    .itv .meter div{background:#73d4a0;height:100%}
    .itv .buy{width:100%;margin-top:14px;font-weight:700;font-family:inherit;font-size:14px;color:#271c0c;background:#ffb845;height:44px;border:0}
    .itv .job{display:flex;align-items:center;gap:6px;padding:12px 0;border-top:1px solid #2c3443}
    .itv .job:last-child{padding-bottom:0}
    .itv .job span{margin-right:auto;border-left:3px solid var(--job);padding-left:9px}
    .itv .job b{text-align:center;width:26px}
    .itv strong{color:#73d4a0}
    @container(max-width:740px){.itv .layout{grid-template-columns:1fr;gap:12px}.itv aside{gap:12px}}
    </style>
    <div class="itv"><div class="layout"><article>
      <header><h2>Village</h2><label><input type="checkbox"> Show grid</label></header>
      <div class="mapbox"><small>Loading village…</small>
      ${cells.map(([x,y],i)=>`<button class="cell" style="left:${x/1.92}%;top:${y/1.92}%" data-cell="${i}">+</button>`).join('')}</div>
      <div class="hint">Select a + on either street to choose a housing plot.</div>
    </article><aside>
      <section><header><h2>Population</h2><b class="people"></b></header>
      <div class="meter"><div></div></div><div class="line"><small class="beds"></small><strong class="free"></strong></div></section>
      <section><header><h2>Housing</h2><small class="count"></small></header>
      <div class="line"><b class="selection"></b><small>4 beds per house</small></div>
      <button class="buy"></button><small class="hint cost" aria-live="polite"></small></section>
      <section><header><h2>Jobs</h2><small class="working"></small></header>
      ${jobs.map(([key,name,place,color])=>`<div class="job" style="--job:${color}"><span>${name}<small>${place}</small></span><button aria-label="Remove one ${name.toLowerCase().slice(0,-1)}">−</button><b></b><button aria-label="Assign one ${name.toLowerCase().slice(0,-1)}">+</button></div>`).join('')}
      </section>
    </aside></div></div>`;
    const view=root.querySelector('.itv'), q=s=>view.querySelector(s);
    const plots=[...view.querySelectorAll('.cell')], rows=[...view.querySelectorAll('.job')];
    const slots=i=>state[['drills','generators','labs'][i]];
    const price=()=>Math.ceil(30*1.3**state.houses);
    let selected=0,dead=false,dispose,paint=()=>{};
    function occupied(){
      const used=new Set((state.plots||[]).filter(i=>Number.isInteger(i)&&i>=0&&i<12));
      for(let i=0;i<12&&used.size<state.houses;i++) used.add(i);
      return used;
    }
    function refresh(){
      if(dead)return;
      const used=occupied(),full=used.size===12;
      if(selected<0||used.has(selected))selected=cells.findIndex((_,i)=>!used.has(i));
      plots.forEach((el,i)=>{
        el.disabled=used.has(i);
        el.textContent=el.disabled?'':'+';
        el.setAttribute('aria-label',(el.disabled?'House ':'Select plot ')+(i+1));
        el.setAttribute('aria-pressed',String(i===selected));
      });
      q('.people').textContent=state.population+' / '+state.capacity;
      q('.meter div').style.width=Math.min(100,state.population/Math.max(1,state.capacity)*100)+'%';
      q('.beds').textContent=Math.max(0,state.capacity-state.population)+' vacant beds';
      q('.free').textContent=state.freeWorkers+' available';
      q('.working').textContent=(state.population-state.freeWorkers)+' working';
      q('.count').textContent=used.size+' / 12 houses';
      q('.selection').textContent=full?'All plots occupied':'Plot '+(selected+1);
      q('.buy').disabled=full||state.coal<price();
      q('.buy').textContent=full?'Village complete':'Build house · '+price()+' coal';
      q('.cost').textContent=!full&&state.coal<price()?Math.ceil(price()-state.coal)+' more coal needed':'';
      q('.cost').hidden=!q('.cost').textContent;
      rows.forEach((row,i)=>{
        const n=state[jobs[i][0]];
        row.querySelector('b').textContent=n;
        row.querySelector('button').disabled=n<=0;
        row.querySelector('small').textContent=jobs[i][2]+' · '+slots(i)+' slots';
        row.lastElementChild.disabled=state.freeWorkers<=0||n>=slots(i);
      });
      paint(used);
    }
    view.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn||btn.disabled)return;
      if(btn.hasAttribute('data-cell')){selected=Number(btn.dataset.cell);refresh();return;}
      if(btn===q('.buy')){
        const used=occupied();
        if(selected>=0&&!used.has(selected)&&state.coal>=price())
          update({coal:state.coal-price(),houses:state.houses+1,plots:[...used,selected]});
        return;
      }
      const row=btn.closest('.job'),key=jobs[rows.indexOf(row)][0];
      const delta=btn===row.lastElementChild?1:-1;
      if(delta>0?state.freeWorkers>0&&state[key]<slots(rows.indexOf(row)):state[key]>0)update({[key]:state[key]+delta});
    };
    async function init(){
    const { Application, Graphics } = PIXI;
    const size = 192, tile = 12;
    const app = new Application();
    await app.init({width:size,height:size,antialias:false,resolution:2,background:'#414930',preference:'webgl'});
    dispose=()=>app.destroy({removeView:true},{children:true});
  if(dead){dispose();return;}
  q('.mapbox small').hidden=true;
  q('.mapbox').prepend(app.canvas);
    app.canvas.setAttribute('aria-label','Tile map of the mining village with animated workers');
    app.canvas.setAttribute('role','img');
    const terrain = new Graphics(), grid = new Graphics(), buildings = new Graphics(), villagers = new Graphics();
    app.stage.addChild(terrain,grid,buildings,villagers);
    const px = (layer,x,y,w,h,color) => layer.rect(Math.round(x),Math.round(y),w,h).fill(color);
    const fill = (layer,color,...coords) => layer.poly(coords).fill(color);
    const random = (x,y) => ((x*32531 + y*214743 + x*y*89) % 1619) / 1619;
    const roads = new Set();
    const road = (x,y) => roads.add(y*16+x);
    for (let x=2;x<=13;x++) {road(x,5);road(x,10);road(x,13);}
    for (let y=5;y<=13;y++) {road(2,y);road(8,y);road(13,y);}
    for (let y=3;y<=5;y++) {road(3,y);road(8,y);road(12,y);}
    [[7,8],[6,8],[8,8],[9,8],[10,8],[7,7],[9,7],[7,9],[9,9]].forEach(([x,y])=>road(x,y));
    const hasRoad = (x,y) => x >= 0 && x < 16 && y >= 0 && y < 16 && roads.has(y*16+x);
    function trail(x,y,w,h,vertical=false) {
      px(terrain,x,y,w,h,'#7f7150');
      if(vertical) px(terrain,x+1,y,w-2,h,'#b19b73');
      else px(terrain,x,y+1,w,h-2,'#b19b73');
    }
    for (let y=0;y<16;y++) for(let x=0;x<16;x++) {
      const X=x*tile,Y=y*tile,r=random(x,y);
      const edge = x<2 || x>13 || y===0 || y===15;
      const grasses = edge ? ['#374a3b','#3a4d3e','#3d5040'] : ['#526046','#556349','#576649'];
      px(terrain,X,Y,tile,tile,grasses[Math.floor(r*grasses.length)]);
      if(r>.27){
        px(terrain,X+3,Y+7,1,2,'#6d7954');
        px(terrain,X+4,Y+8,2,1,'#6d7954');
        if(r>.63)px(terrain,X+9,Y+3,1,1,'#929265');
        if(edge && r>.74){px(terrain,X+7,Y+8,2,2,'#b49350');px(terrain,X+8,Y+8,1,1,'#dbad65');}
      }
      px(grid,X,Y,12,1,'#161c281a');px(grid,X,Y,1,12,'#161c281a');
    }
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      if(!hasRoad(x,y))continue;
      const X=x*tile,Y=y*tile,r=random(x,y);
      if(hasRoad(x-1,y))trail(X,Y+2,7,8);
      if(hasRoad(x+1,y))trail(X+5,Y+2,7,8);
      if(hasRoad(x,y-1))trail(X+2,Y,8,7,true);
      if(hasRoad(x,y+1))trail(X+2,Y+5,8,7,true);
      px(terrain,X+2,Y+2,8,8,'#b19b73');
      if(r>.33)px(terrain,X+3+Math.floor(r*3),Y+5,2,1,'#c7ae83');
      if(r>.71)px(terrain,X+4,Y+8,1,1,'#8f7a58');
    }
    q('input').onchange=e=>{grid.visible=e.target.checked;};
  grid.visible=q('input').checked;
    function tree(x,y,warm=false){
      px(terrain,x-5,y+7,15,4,'#314234');
      px(terrain,x-1,y+1,3,9,'#674b37');
      px(terrain,x-1,y+2,1,6,'#a77a4f');
      if(warm){
        fill(terrain,'#6f503a',x-11,y-3,x-9,y-10,x-3,y-14,x+4,y-15,x+11,y-9,x+13,y-1,x+8,y+5,x-6,y+5);
        fill(terrain,'#a56b3d',x-10,y-4,x-8,y-10,x-3,y-13,x+4,y-14,x+10,y-8,x+9,y-2,x+4,y+2,x-6,y+1);
        fill(terrain,'#c78945',x-8,y-7,x-5,y-12,x+1,y-14,x+6,y-11,x+7,y-7,x+2,y-5,x-1,y-2,x-7,y-3);
        px(terrain,x-4,y-10,4,2,'#e1ad5f');px(terrain,x+4,y-8,3,2,'#d39b55');px(terrain,x+6,y+7,2,1,'#a47446');
      }else{
        for(const [top,half] of [[-11,9],[-15,7],[-19,5]]){
          fill(terrain,'#273b35',x, y+top,x-half,y+top+12,x-2,y+top+11,x+1,y+top+13,x+half,y+top+11);
          fill(terrain,'#496950',x,y+top,x-half+2,y+top+10,x,y+top+9,x+3,y+top+10);
          fill(terrain,'#64825c',x,y+top+1,x-3,y+top+8,x,y+top+7);
        }
      }
    }
    [[7,24],[19,16,1],[61,18],[66,38],[113,14],[169,17,1],[183,32],[10,75,1],[8,109],[179,79],[180,111,1],[9,159],[181,164],[157,185],[22,177,1]].forEach(point=>tree(...point));
    function fence(x,y,sections) {
      px(terrain,x,y+3,sections*6+2,2,'#344234');
      px(terrain,x,y,sections*6+1,2,'#826445');
      px(terrain,x,y,sections*6+1,1,'#ad8b59');
      for(let i=0;i<=sections;i++){
        px(terrain,x+i*6,y-2,2,6,'#5b4938');
        px(terrain,x+i*6,y-2,2,1,'#bf9d65');
      }
    }
    fence(2,48,3);fence(171,51,3);fence(5,134,3);fence(166,135,3);
    fence(33,187,6);fence(108,187,6);
    // A stone apron keeps the camp identifiable at phone size.
    fill(terrain,'#716c5c',82,94,91,89,109,89,121,96,121,108,113,113,91,113,81,106);
    fill(terrain,'#8b8068',83,94,92,90,110,90,120,96,120,105,110,110,92,110,83,105);
    for(const [x,y,w] of [[85,97,5],[91,92,8],[110,94,6],[113,101,5],[87,105,6],[100,107,9],[104,96,5]]){
      px(terrain,x,y,w,1,'#aa9a7c');
      px(terrain,x+w-1,y+1,1,2,'#6b6456');
    }
    function build(layer,type,x,y,lit=false) {
      const b = (X,Y,W,H,c) => px(layer,x+X,y+Y,W,H,c);
      const p = (c,...coords) => fill(layer,c,...coords.map((v,i)=>v+(i%2?y:x)));
      if (type==='mine') {
        p('#2b3542',-19,9,-14,-8,-7,-13,7,-14,16,-7,19,10);
        p('#536175',-15,-4,-7,-13,7,-14,11,-8,2,-4,-5,-6);
        b(-11,-5,22,15,'#866043'); b(-8,-3,16,13,'#161d27'); b(-11,-5,22,2,'#c38d51');
        b(-7,1,2,3,'#ffc666'); b(5,1,2,3,'#ffc666');
        for(let i=10;i<23;i+=4)b(-5,i,10,2,'#765139');
        b(-4,10,1,13,'#a5a9a2');b(3,10,1,13,'#a5a9a2');
      } else if(type==='power') {
        b(-17,9,37,4,'#323a45');
        b(-15,-6,25,16,'#232a36'); b(-14,-4,23,12,'#58616c');
        p('#75849a',-16,-5,-11,-13,5,-13,10,-5);
        p('#a0a9b5',-15,-5,-11,-13,-6,-13,-10,-5);
        b(-16,-5,27,2,'#303a4d');
        b(-11,-1,12,10,'#292d35'); b(-9,0,8,7,'#704940');
        b(-8,1,6,5,lit?'#ff9b47':'#3e3639'); b(-6,3,3,3,lit?'#ffd577':'#574240');
        b(8,-18,6,26,'#69473c'); b(8,-17,2,25,'#a16b52'); b(7,-20,8,3,'#b8846b');
        b(8,-12,6,1,'#563c39'); b(8,-7,6,1,'#563c39');
        b(15,0,5,9,'#354152'); b(15,0,4,2,'#7c93a4'); b(15,4,2,4,'#596c7f');
        b(4,3,3,4,'#d7aa69'); b(-13,10,31,1,'#74808a');
      } else if(type==='lab') {
        b(-15,8,30,4,'#303e44');
        b(-13,-3,26,12,'#415765'); b(-11,-2,22,10,'#667d8c');
        p('#486b87',-14,-3,-9,-11,-2,-15,6,-14,11,-10,14,-3);
        p('#8eb6d0',-12,-4,-8,-10,-2,-14,3,-13,0,-4);
        p('#648fab',1,-4,4,-13,8,-11,12,-4);
        b(-14,-4,28,2,'#344e64');
        b(-9,1,5,4,'#2e4657'); b(-8,2,3,2,lit?'#b3efed':'#699daa');
        b(5,1,5,4,'#2e4657'); b(6,2,3,2,lit?'#b3efed':'#699daa');
        b(-2,1,5,8,'#2b424d'); b(-1,3,2,5,'#4e7685');
        b(-3,9,7,2,'#869599'); b(9,-15,1,8,'#8e9ba8'); b(8,-16,3,1,'#b5d5de');
      } else if(type==='foundation') {
        b(-14,-6,28,15,'#343c39'); b(-13,-7,26,14,'#5d655b');
        for (let i=0;i<4;i++) b(-10+i*6,-5,4,10,'#6d7566');
        b(-12,5,24,1,'#909482'); b(-3,8,7,2,'#8b7e67');
        b(-10,1,7,5,'#7a593f'); b(-10,1,7,1,'#c18a57');
        b(-7,1,1,5,'#c18a57'); b(4,-4,6,6,'#7a593f');
        b(4,-4,6,1,'#c18a57'); b(5,-3,1,4,'#a7784d');
        b(-15,-8,3,7,'#543f32'); b(-15,-8,3,2,'#e1ac55');
        b(12,1,3,7,'#543f32'); b(12,1,3,2,'#e1ac55');
        b(-10,-8,8,2,'#a9834c'); b(-9,-8,2,2,'#3b3730'); b(-5,-8,2,2,'#3b3730');
      } else if(type==='house') {
        b(-7,0,15,8,'#ac8a65');b(-2,3,4,5,'#594536');
        p('#865644',-9,1,0,-8,9,1);p('#bb7852',-8,0,0,-7,5,-2,3,0);
        b(4,3,3,2,lit?'#ffcd70':'#4c5359');b(-8,8,17,1,'#3b4637');
      } else {
        b(-16,-1,7,4,'#5d4434');b(-16,-2,7,2,'#aa8054');
        b(9,-1,7,4,'#5d4434');b(9,-2,7,2,'#aa8054');
        b(-6,6,12,3,'#5d4434');b(-6,5,12,2,'#aa8054');
        b(-5,-1,11,4,'#494741');b(-4,1,9,1,'#a49a85');
        b(-5,-1,10,3,'#5a5345');p('#e38b3b',-4,0,-2,-4,0,-3,2,-8,4,0);
        b(0,-2,2,2,'#ffcb64');
      }
    }
    const routes = [
      [[3,4],[3,5],[2,5],[2,10],[8,10],[8,5],[3,5],[3,4]],
      [[8,4],[8,5],[13,5],[13,10],[13,13],[8,13],[8,10],[8,4]],
      [[12,4],[12,5],[13,5],[13,10],[8,10],[2,10],[2,5],[12,5],[12,4]],
    ].map(route=>{
      let length=0;
      return route.slice(1).map(([x,y],i)=>{
        const [a,b]=route[i], distance=Math.abs(x-a)+Math.abs(y-b);
        const start=length;
        length+=distance;
        return {x:a,y:b,dx:(x-a)/distance,dy:(y-b)/distance,distance,start,end:length};
      });
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let ticks = 0;
    const walkers=[];
  let previous='';
  paint=used=>{
    const signature=[...used,state.powerProduced>0,state.labs>0,state.scienceRate>0].join(',');
    if(signature!==previous){
      previous=signature;
      buildings.clear();
      build(buildings,'mine',42,29);
      build(buildings,'power',102,29,state.powerProduced>0);
      build(buildings,state.labs?'lab':'foundation',150,30,state.scienceRate>0);
      build(buildings,'camp',102,101);
      cells.forEach(([x,y],i)=>{
        if(used.has(i))build(buildings,'house',x,y,true);
        else px(buildings,x-8,y-8,16,16,'#424d39');
      });
    }
    while(walkers.length<state.population){
      const person=new Graphics();
      villagers.addChild(person);
      walkers.push(person);
      const worker=(x,y,w,h,c)=>px(person,x,y,w,h,c);
        worker(-3,1,7,2,'#65563f');
        worker(-2,-4,5,6,'#26323f');
        worker(-1,-3,3,2,'#e7b784');
        worker(-2,-6,5,2,'#ffba43');worker(-3,-4,7,1,'#ce883c');
        worker(1,-5,1,1,'#fff0af');
        worker(-1,1,1,2,'#212b38');worker(2,2,1,2,'#212b38');
    }
    walkers.forEach((person,i)=>{person.visible=i<state.population;});
  };
  paint(occupied());
  app.ticker.maxFPS=30;
  app.ticker.add(({deltaMS})=>{
    if(!reduced.matches)ticks+=deltaMS/1000;
    for(let i=0;i<state.population;i++){
        const route=routes[i%routes.length], end=route.at(-1).end;
        const distance=(ticks*(.85+i%3*.08)+3+i*8.3)%end;
        const segment=route.find(step=>distance<step.end);
        const x=(segment.x+(distance-segment.start)*segment.dx)*12+6;
        const y=(segment.y+(distance-segment.start)*segment.dy)*12+6;
        const stride=Math.floor(ticks*7+i)%2;
        walkers[i].position.set(Math.round(x),Math.round(y)+stride);
    }
  });
    }
    refresh();
    init().catch(()=>{
      if(dead)return;
      dispose?.();dispose=null;
      q('.mapbox small').hidden=false; q('.mapbox small').textContent='Map unavailable. Housing plots remain selectable.';
    });
    return {refresh,destroy(){dead=true;view.onclick=null;view.querySelector('input').onchange=null;dispose?.();}};
  };
})();


