import { useEffect, useRef } from "react";

type Scene = "crafting" | "power" | "tower" | "inventory";

const palette = {
  floor:['#292e31','#333b3f','#3a4143','#454847','#4b4d48','#53534d']
};

function randomSource(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function rect(g: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = color;
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

function polygon(g: CanvasRenderingContext2D, color: string, points: number[][]) {
  g.fillStyle = color;
  g.beginPath();
  for (const [index,[x,y]] of points.entries()) {
    if (index) g.lineTo(x,y);
    else g.moveTo(x,y);
  }
  g.closePath();
  g.fill();
}

function ellipse(g: CanvasRenderingContext2D, color: string, x: number, y: number, radiusX: number, radiusY: number) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x,y,radiusX,radiusY,0,0,Math.PI*2);
  g.fill();
}

function line(g: CanvasRenderingContext2D, color: string, width: number, points: number[][]) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [index,[x,y]] of points.entries()) {
    if (index) g.lineTo(x,y);
    else g.moveTo(x,y);
  }
  g.stroke();
}

function ground(g: CanvasRenderingContext2D, colors: string[], random: () => number) {
  rect(g,colors[2],0,0,432,172);
  for (let y=0;y<172;y+=11) {
    for (let x=0;x<432;x+=14) {
      rect(g,colors[1+Math.floor(random()*4)],x,y,14,11);
      rect(g,colors[Math.floor(random()*colors.length)],x+2,y+2,5+random()*9,3+random()*5);
    }
  }
  for (let i=0;i<1950;i++) {
    rect(g,colors[Math.floor(random()*colors.length)],random()*432,random()*172,1+random()*5,1+random()*2);
  }
}

function rock(g: CanvasRenderingContext2D, x: number, y: number, size: number, variant=0) {
  const body = ['#56605b','#424c4e','#68746d'][variant%3];
  const top = ['#778476','#5b6866','#849082'][variant%3];
  const shadow = ['#344044','#2a343a','#45514d'][variant%3];
  g.save();
  g.translate(x,y);
  g.scale(size/18,size/18);
  ellipse(g,'#1d292d99',2,1,11,4);
  polygon(g,shadow,[[-10,1],[-8,-5],[-3,-9],[6,-8],[11,-3],[10,2],[4,5],[-6,4]]);
  polygon(g,body,[[-8,-5],[-3,-9],[6,-8],[10,-4],[7,0],[-4,1],[-9,-1]]);
  polygon(g,top,[[-5,-6],[-1,-8],[5,-7],[7,-5],[2,-4],[-5,-4]]);
  rect(g,'#90968a',-3,-7,4,1);
  g.restore();
}

function crate(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ellipse(g,'#1b2428a8',x+w*.48,y+h+1,w*.62,5);
  rect(g,'#362f29',x,y,w,h);
  rect(g,'#745b40',x+2,y+4,w-4,h-6);
  rect(g,'#93734d',x+2,y+2,w-4,4);
  rect(g,'#4e4335',x+3,y+7,w-6,1);
  rect(g,'#4e4335',x+3,y+h-5,w-6,1);
  rect(g,'#b38e61',x+4,y+4,2,h-5);
  rect(g,'#b38e61',x+w-6,y+4,2,h-5);
  line(g,'#a17a51',2,[[x+4,y+h-4],[x+w-5,y+5]]);
}

function furnace(g: CanvasRenderingContext2D, x: number, y: number, size: number, steel=false) {
  const w=size,h=size*.85;
  ellipse(g,'#1c2329bb',x+w*.47,y+h+2,w*.68,7);
  rect(g,steel?'#384d56':'#424542',x,y,w,h);
  polygon(g,steel?'#61777e':'#696661',[[x,y],[x+w*0.2,y-9],[x+w*.83,y-9],[x+w,y],[x+w-3,y+6],[x+4,y+6]]);
  rect(g,steel?'#263c44':'#282c2f',x+6,y+10,w-12,h*.58);
  rect(g,'#1f272c',x+9,y+13,w-18,h*.45);
  rect(g,steel?'#a1a1a3':'#85583c',x+10,y+13,w-20,2);
  rect(g,'#99532f',x+12,y+h*.63,w-24,4);
  rect(g,'#d38445',x+17,y+h*.63+1,w-33,2);
  rect(g,steel?'#748a91':'#6a6760',x+3,y+h-4,w-6,3);
}

function bench(g: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ellipse(g,'#19252bcc',x+w*.5,y+23,w*.6,5);
  rect(g,'#3d332a',x+4,y+4,7,20);
  rect(g,'#3d332a',x+w-11,y+4,7,20);
  rect(g,'#745638',x+5,y+5,3,17);
  rect(g,'#745638',x+w-10,y+5,3,17);
  polygon(g,'#9c7d52',[[x,y],[x+10,y-10],[x+w-4,y-10],[x+w,y],[x+w,y+7],[x,y+7]]);
  rect(g,'#6a5035',x,y+2,w,6);
  rect(g,'#b29469',x+10,y-7,w-18,2);
  rect(g,'#586972',x+20,y-5,12,3);
  rect(g,'#b78d5a',x+34,y-4,7,2);
}

function shopFloor(g: CanvasRenderingContext2D, random: () => number) {
  ground(g,palette.floor,random);
  for (let y=52;y<172;y+=14) line(g,'#2b3437',1,[[0,y],[432,y-3]]);
  for (let x=11;x<432;x+=24) line(g,'#414849',1,[[x,38],[x+5,172]]);
  rect(g,'#20282c',0,0,432,38);
  rect(g,'#465054',0,33,432,8);
  rect(g,'#5d655f',0,35,432,2);
  for (let x=8;x<432;x+=33) rect(g,'#303a3e',x,2,26,28);
  for (let i=0;i<13;i++) rock(g,random()*432,44+random()*120,4+random()*6,i);
}

function shop(g: CanvasRenderingContext2D, kind: Scene, random: () => number) {
  shopFloor(g,random);
  if (kind === 'crafting') {
    furnace(g,54,70,44);
    bench(g,166,83,87);
    bench(g,292,85,58);
    crate(g,120,117,25,22);
    crate(g,347,118,32,28);
    crate(g,373,102,24,16);
    rect(g,'#35484c',309,65,21,12);
    rect(g,'#738e8c',308,63,23,4);
    line(g,'#8aaba8',3,[[306,72],[336,72]]);
  } else if (kind === 'power') {
    line(g,'#26383c',11,[[30,49],[157,49],[157,75],[273,75],[273,47],[400,47]]);
    line(g,'#79543f',7,[[30,47],[157,47],[157,73],[273,73],[273,45],[400,45]]);
    line(g,'#af805b',2,[[31,45],[156,45],[156,71],[272,71],[272,43],[400,43]]);
    furnace(g,167,84,87,true);
    ellipse(g,'#304d54',89,108,27,19);
    ellipse(g,'#506c70',89,105,24,14);
    ellipse(g,'#45808b',89,104,19,9);
    crate(g,301,110,27,24);
    crate(g,334,116,31,20);
  } else if (kind === 'tower') {
    const x=164,y=37,w=104;
    ellipse(g,'#192428cb',219,141,83,16);
    polygon(g,'#394950',[[x,y],[x+w,y],[x+w,y+97],[x+w-11,y+112],[x+9,y+112],[x,y+98]]);
    rect(g,'#65766f',x+2,y+2,w-3,5);
    for (let layer=0;layer<9;layer++) {
      const top=y+9+layer*11;
      for (let column=0;column<6;column++) {
        const offset=(layer%2)*7;
        const left=x+column*16+offset;
        rect(g,['#4a5a58','#566666','#4f5c5b'][(layer+column)%3],left,top,14,8);
      }
    }
    rect(g,'#18262c',205,93,26,52);
    ellipse(g,'#18262c',218,94,13,9);
    rect(g,'#697d7b',203,120,3,26);
    rect(g,'#697d7b',230,120,3,26);
    line(g,'#394c52',5,[[217,63],[217,9]]);
    line(g,'#9a805e',2,[[217,62],[217,9]]);
    crate(g,111,118,25,21);
    crate(g,297,113,35,22);
  } else {
    const stacks = [[49,70,39,29],[90,75,33,24],[155,83,37,35],[200,87,42,30],[247,80,32,27],
      [291,75,43,33],[344,73,30,27],[116,130,38,27],[237,126,37,30],[294,120,33,32]];
    for (const [x,y,w,h] of stacks) crate(g,x,y,w,h);
  }
}

export function StationScene({ kind }: { kind: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context?.createRadialGradient) return;
    const random = randomSource({crafting:16,power:21,tower:32,inventory:69}[kind]);
    shop(context,kind,random);
    const shade = context.createRadialGradient(216,172*.58,80,216,172*.58,252);
    shade.addColorStop(0,"#15212600");
    shade.addColorStop(1,"#11191e8a");
    context.fillStyle = shade;
    context.fillRect(0,0,432,172);
    if (kind === "crafting" || kind === "power") {
      const x = kind === "crafting" ? 77 : 209;
      const y = kind === "crafting" ? 92 : 127;
      for (let i=0;i<5;i++) {
        const heat = Math.round(Math.sin(i)*2);
        rect(context,["#b86435","#c97840","#e5a165"][i%3],x-8+i*3,y+heat,2,4-heat);
      }
    }
  }, [kind]);
  return <canvas className="scene" ref={ref} width={432} height={172} aria-label={kind} />;
}
