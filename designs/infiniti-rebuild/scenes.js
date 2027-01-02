function paintScene(canvas, screen, state, time) {
  const c = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const mid = Math.floor(w / 2);
  let seed = 12059;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x, y, width, height, ink) {
    c.fillStyle = ink;
    c.fillRect(Math.floor(x), Math.floor(y), width, height);
  }
  function shape(ink, points) {
    c.fillStyle = ink;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(Math.floor(x), Math.floor(y)) : c.moveTo(Math.floor(x), Math.floor(y)));
    c.closePath();
    c.fill();
  }
  function glow(x,y,r,ink) {
    const light = c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,ink);
    light.addColorStop(1,"transparent");
    box(x-r,y-r,r*2,r*2,light);
  }
  function grit(x,y,width,height,inks,count) {
    for (let i=0;i<count;i++) {
      box(x+random()*width,y+random()*height,1+Math.floor(random()*4),1,inks[i%inks.length]);
    }
  }
  function pine(x,y,size,ink) {
    box(x-1,y-size,3,size,ink);
    for (let i=0;i<5;i++) {
      const top = y-size+i*size*.14;
      const half = size*(.08+i*.043);
      shape(ink,[[x,top],[x+half,top+size*.36],[x+half*.7,top+size*.42],[x-half,top+size*.42],[x-half*.67,top+size*.31]]);
    }
  }
  function plank(x,y,width,height) {
    box(x-2,y-2,width+4,height+4,"#151518");
    box(x,y,width,height,"#553a31");
    for(let i=0;i<height;i+=6) box(x,y+i,width,1,"#8c5c40");
    grit(x,y,width,height,["#3a2a27","#704835"],Math.floor(width*height/22));
  }
  function lamp(x,y) {
    box(x-1,0,2,y,"#211e1a");
    box(x-5,y-2,11,3,"#1b1917");
    box(x-4,y+1,9,10,"#987247");
    box(x-2,y+2,5,7,"#ffdf95");
    box(x-5,y+11,11,2,"#29221d");
    glow(x,y+5,35,"#ed9e4f38");
  }
  function rock(x,y,size,ink,low,speck) {
    shape("#171a20",[[x-size,y],[x-size*.8,y-size*.66],[x-size*.4,y-size],[x+size*.48,y-size*.93],[x+size,y-size*.37],[x+size,y]]);
    shape(low,[[x-size+2,y-2],[x-size*.77,y-size*.58],[x-size*.4,y-size+2],[x+size*.42,y-size+2],[x+size-2,y-size*.35],[x+size-2,y-2]]);
    shape("#ffffff12",[[x-size*.77,y-size*.58],[x-size*.4,y-size+2],[x+size*.42,y-size+2],[x+size*.1,y-size*.61]]);
    for(let i=0;i<12;i++){
      const xx=x+(random()-.5)*size*1.35;
      const yy=y-3-random()*size*.57;
      box(xx,yy,2+Math.floor(random()*4),2,i%3 ? ink : speck);
      if(i%3===0) box(xx,yy,2,1,"#ebd4b28c");
    }
  }
  function floor(y, ink, flecks) {
    box(0,y,w,h-y,ink);
    for (let i=y;i<h;i+=9) {
      box(0,i,w,1,"#17171a80");
      for (let x=(i%2)*14;x<w;x+=28) box(x,i,1,8,"#17171a60");
    }
    grit(0,y,w,h-y,flecks,w);
  }
  function wall(mortar="#211f22",stones=["#383031","#342c2c","#3e3433","#302a2d"],edge="#554139",ground="#3b302b") {
    box(0,0,w,h,mortar);
    for (let y=0;y<108;y+=10) {
      for (let x=-14+(y%20?13:0);x<w;x+=28) {
        box(x,y,27,9,stones[Math.floor(random()*4)]);
        box(x,y,27,1,edge);
      }
    }
    floor(103,ground,[edge,mortar]);
  }
  function arch(x,y,width,height,ink){
    const side=width/2;
    shape("#242123",[[x-side-4,y+height],[x-side-4,y+12],[x-side+8,y-4],[x+side-8,y-4],[x+side+4,y+12],[x+side+4,y+height]]);
    shape(ink,[[x-side,y+height],[x-side,y+14],[x-side+10,y],[x+side-10,y],[x+side,y+14],[x+side,y+height]]);
    box(x-side-3,y+height,width+6,3,"#645451");
  }
  function motes(x,y,rise,ink) {
    for(let i=0;i<14;i++){
      const phase=(time/200+i*7)%rise;
      box(x+Math.sin(i*12+phase*.06)*13,y-phase,i%4===0?2:1,1,ink);
    }
  }

  if (screen === "mining") {
    const sky=c.createLinearGradient(0,0,0,112);
    sky.addColorStop(0,"#202a3a");
    sky.addColorStop(.59,"#64535a");
    sky.addColorStop(1,"#c18a61");
    box(0,0,w,h,sky);
    box(mid-66,20,16,14,"#d4b08a");
    box(mid-64,18,12,18,"#d4b08a");
    grit(0,4,w,32,["#948681","#b5a093"],Math.floor(w/11));
    for(let ridge=0;ridge<4;ridge++){
      const y=68+ridge*11;
      const points=[[0,h]];
      for(let x=0;x<w+9;x+=8) points.push([x,y+Math.sin(x*.025+ridge*2)*9+random()*7]);
      points.push([w,h]);
      shape(["#555460","#3d4850","#303f43","#243438"][ridge],points);
      for(let x=0;x<w;x+=8+random()*10) pine(x,y+5+Math.sin(x*.025+ridge*2)*9,8+random()*(9+ridge*5),["#4d515b","#39464d","#2b3d41","#253639"][ridge]);
    }
    shape("#383536",[[0,99],[mid-91,87],[mid-49,98],[mid+49,96],[mid+90,85],[w,98],[w,h],[0,h]]);
    shape("#524438",[[0,h],[mid-86,113],[mid-21,103],[mid+32,103],[mid+90,114],[w,h]]);
    grit(0,106,w,h-106,["#665045","#312e32","#775943","#3d3636"],w*1.5);
    for(let x=4;x<w;x+=14+random()*17) {
      if(Math.abs(x-mid)>66) rock(x,116+random()*26,7+random()*13,"#5b5149","#423d3d","#727064");
    }
    const ore = [["#bd815c","#65493d","#edaf73"],["#9994a0","#4f4b52","#cfc3aa"],["#4d4952","#3e3a40","#8d7773"]];
    ore.forEach(([ink,stone,glint],i)=>{
      const x=mid+(i-1)*41;
      const y=i===1?116:127;
      if(i===state.vein) {
        glow(x,y-12,36,"#ffc37f48");
        box(x-16,y+3,32,2,"#f0b76b");
        box(x-1,y-25,3,5,"#f5cb92");
      }
      rock(x,y,i===1?17:15,ink,stone,glint);
    });
    for(const x of [mid-80,mid+78]){
      box(x,82,3,31,"#241c1c");
      box(x-2,83,7,3,"#4b3830");
      box(x-1,76,5,7,"#eab77b");
      glow(x,80,27,"#f2a04b45");
    }
    if(state.spark>time) motes(mid+(state.vein-1)*41,121,22,"#ffd796");
  }

  if (screen === "crafting") {
    wall();
    for (const x of [mid-166,mid+161]) {
      arch(x,13,74,89,"#29272a");
      plank(x-30,65,58,5);
      plank(x-30,92,58,5);
      for(let i=0;i<5;i++){
        box(x-27+i*10,54+(i%3)*2,7,11-(i%3)*2,["#794c39","#536665","#7d6a53"][i%3]);
        rock(x-24+i*11,91,5,"#916e53","#5e4d44","#a48e75");
      }
    }
    for(const x of [mid-80,mid+78]){
      plank(x,0,7,105);
      plank(x-30,44,31,5);
      for(let i=0;i<3;i++) box(x-26+i*7,33+(i%2)*4,5,11-(i%2)*4,["#7b6250","#4e6663","#8a6758"][i]);
    }
    lamp(mid-63,20);
    const furnace = state.station === "Furnace";
    plank(mid-64,88,104,11);
    plank(mid-61,99,7,26);
    plank(mid+27,98,8,26);
    box(mid-27,76,34,11,"#79614d");
    box(mid-22,72,16,4,"#b8a185");
    box(mid-68,79,20,8,"#565363");
    box(mid-60,75,7,4,"#918c96");
    for(let i=0;i<3;i++) {
      box(mid+15+i*7,61+i*4,4,23-i*4,"#56382c");
      box(mid+13+i*7,61+i*4,9,4,"#a69b83");
    }
    const x=mid+56;
    box(x-15,41,31,80,"#1e1b21");
    box(x-11,28,23,19,"#44383a");
    for(let i=0;i<8;i++) {
      box(x-13,45+i*9,27,8,i%2?"#69524d":"#755b51");
      box(x-12+(i%2)*10,45+i*9,1,8,"#382e30");
    }
    box(x-9,88,19,21,"#2b1d22");
    box(x-8,100,17,7,"#b9593c");
    box(x-6,97,5,7,"#f6ae57");
    box(x+2,96,5,9,"#f5ca76");
    glow(x,99,furnace?57:32,furnace?"#ff8b426b":"#ff8b4240");
    motes(x,26,23,"#8c787175");
    if(furnace) motes(x,105,14,"#f0b161");
  }

  if (screen === "combat") {
    wall("#252231",["#383443","#343341","#3e3848","#302d3b"],"#483d4e","#39323e");
    for(const x of [mid-159,mid,mid+159]){
      arch(x,16,x===mid?83:72,86,"#201e2b");
      for(let i=0;i<5;i++) box(x-25+i*12,32,2,70,"#363140");
    }
    glow(mid,82,100,"#937e9e38");
    for (const x of [mid-66,mid+66]) {
      box(x-4,38,7,64,"#15161b");
      box(x-2,54,4,9,"#b899e0");
      glow(x,58,27,"#a980dc58");
    }
    shape("#18171f",[[mid-31,109],[mid-17,102],[mid+28,102],[mid+39,109],[mid+19,115],[mid-29,113]]);
    if(state.mob>0) {
      const y=68+Math.round(Math.sin(time/460)*3);
      shape("#4e425c",[[mid-27,y+17],[mid-21,y-8],[mid-9,y-14],[mid+9,y-14],[mid+22,y-5],[mid+27,y+17],[mid+10,y+23],[mid-12,y+23]]);
      shape("#796183",[[mid-22,y+3],[mid-15,y-11],[mid+10,y-12],[mid+21,y-2],[mid+14,y+3]]);
      box(mid-17,y+2,34,7,"#211c2c");
      box(mid-13,y+4,6,3,"#e9b9f4");
      box(mid+7,y+4,6,3,"#e9b9f4");
      box(mid-17,y-18,3,10,"#897295");
      box(mid+15,y-19,4,12,"#897295");
      motes(mid,y+22,49,"#d2a6df9e");
    } else {
      rock(mid,106,10,"#bd97d3","#65527b","#e2bfef");
      glow(mid,98,30,"#bb8bdc66");
    }
  }

  if (screen === "questbook") {
    wall("#2c2525",["#4a3831","#42302c","#3d302a","#4a3431"],"#5a4538","#392d28");
    for(const x of [mid-158,mid+158]){
      plank(x-35,3,70,91);
      for(let row=0;row<3;row++){
        box(x-32,6+row*28,64,24,"#231b20");
        for(let i=0;i<9;i++){
          const height=11+Math.floor(random()*10);
          box(x-29+i*6,28+row*28-height,4,height,["#735242","#58615b","#8a6246","#554652"][i%4]);
        }
      }
    }
    plank(0,97,w,53);
    lamp(mid-82,23);
    lamp(mid+81,23);
    shape("#392727",[[mid-67,116],[mid-55,52],[mid-10,46],[mid,51],[mid+14,46],[mid+57,54],[mid+67,116],[mid,127]]);
    shape("#dbc18b",[[mid-61,111],[mid-52,51],[mid-12,48],[mid,53],[mid,121]]);
    shape("#ae9064",[[mid,53],[mid+14,48],[mid+53,53],[mid+62,111],[mid,121]]);
    c.save();
    c.beginPath();
    c.rect(mid-49,56,100,57);
    c.clip();
    grit(mid-50,56,100,57,["#876c5140","#f3d9a855"],420);
    c.restore();
    box(mid-44,60,21,2,"#8d6a48");
    box(mid-44,64,14,1,"#a08459");
    for(let i=0;i<5;i++) box(mid+22,92+i*3,20-i*2,1,"#8d734d");
    let lastX=mid-42;
    let lastY=101;
    for(let i=0;i<13;i++) {
      const x=mid-43+i*7;
      const y=102-i*3+Math.floor(Math.sin(i*2)*6);
      box(lastX,y,x-lastX+1,1,"#68513e");
      box(lastX,Math.min(y,lastY),1,Math.abs(y-lastY),"#68513e");
      box(x-2,y-2,5,5,i===state.chapter?"#704222":i>1?"#8e7757":"#497363");
      if(i===state.chapter) box(x-1,y-1,3,3,"#ffe5a7");
      lastX=x;
      lastY=y;
    }
    shape("#995b42",[[mid+3,115],[mid+12,114],[mid+16,136],[mid+10,131],[mid+6,137]]);
  }

  if (screen === "inventory") {
    wall("#211f1e",["#3a3631","#36342d","#3e392e","#302d28"],"#50483a","#393429");
    for(const x of [mid-152,mid+152]){
      plank(x-29,46,57,38);
      plank(x-33,84,66,34);
      box(x-33,97,66,3,"#302528");
      box(x-8,96,10,9,"#a68459");
      for(let i=0;i<3;i++) box(x+11,54+i*5,10,2,"#bc9c7066");
    }
    lamp(mid-79,24);
    plank(mid-50,19,100,89);
    for(let j=0;j<2;j++) {
      box(mid-46,22+j*38,92,34,"#2a2527");
      for(let i=0;i<6;i++) {
        const x=mid-40+i*15;
        const y=53+j*38;
        if(i%3===0) plank(x-4,y-15,10,14);
        else rock(x,y-2,6+i%3,["#b77b57","#868a89","#818060"][i%3],"#4b4240","#af987e");
      }
    }
    plank(mid-70,92,43,29);
    box(mid-70,102,43,3,"#2d2526");
    box(mid-50,100,7,9,"#ad8b59");
    plank(mid+27,93,42,27);
    box(mid+27,103,42,3,"#2d2526");
    box(mid+46,101,7,9,"#ad8b59");
    glow(mid,89,82,"#eb9c4438");
  }

  if (screen === "settings") {
    wall("#212629",["#363d3e","#33393a","#343e3b","#2c3437"],"#475251","#343935");
    for (const x of [mid-108,mid+108]) {
      box(x-16,38,33,45,"#23292b");
      box(x-14,40,29,41,"#53615a");
      box(x-11,44,23,14,"#2c3638");
      for(let i=0;i<4;i++) box(x-9+i*5,48,3,6,["#c3946b","#819b85","#a4a076","#5e7775"][i]);
      box(x-10,63,20,3,"#31393a");
      box(x-10,70,20,3,"#31393a");
      box(x-1,0,2,38,"#1d2929");
    }
    const x=mid-54;
    plank(x,24,108,88);
    box(x+4,28,100,64,"#20292b");
    for(let i=0;i<7;i++) {
      box(x+8+i*12,32,12,43,["#323a3e","#5c6866","#788f82","#baa074","#dcaa77","#dd8e67","#f6d69d"][i]);
    }
    for(let y=33;y<76;y+=3) box(x+8,y,84,1,"#1b232345");
    for(let i=0;i<12;i++) box(x+8+i*7,80,5,6,(i+Math.floor(time/150))%12===0?"#fbe1a0":"#4d5e59");
    for(let i=0;i<3;i++) {
      box(x+15+i*17,98,9,9,"#242326");
      box(x+16+i*17,99,5,5,"#a68b66");
    }
    box(x+76,100,15,3,"#ccaa68");
    lamp(mid-75,24);
    lamp(mid+77,24);
  }
}
