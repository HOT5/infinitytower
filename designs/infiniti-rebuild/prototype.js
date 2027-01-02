const screens = {
  mining: ["Mining","Cinder Ridge","Surface quarry","Ore outcrops on a terraced quarry below a pine forest at dusk"],
  crafting: ["Crafting & Furnace","Foundry","Workshop","A timber workbench and an ember-lit masonry furnace"],
  combat: ["Combat","Hollow Gate","Practice chamber","A floating violet quarry wisp in a lantern-lit chamber"],
  questbook: ["Questbook","Archive","Progression atlas","An open field book with thirteen connected tier markers"],
  inventory: ["Inventory","Storehouse","Field supplies","Wooden shelves with sorted ore, crates and supply chests"],
  settings: ["Settings","Signal Room","Display calibration","A workshop monitor showing a seven-color calibration strip"],
};
const icons = {
  mining:["0000011110","0001122221","0012200012","0003100002","0031000000","0310000000","3100000000"],
  crafting:["0011111100","0112222110","0122222210","0111111110","0013333100","0013233100","0011111100"],
  combat:["0110000110","0111001110","0122222210","1121221211","1122222211","0112222110","0011111100"],
  questbook:["1111001111","1222112221","1232112321","1222112221","1232112321","1222112221","1111111111"],
  inventory:["0011111100","0122222210","1122222211","1111111111","1233113321","1222222221","1111111111"],
  settings:["0001111000","0111221110","0122222210","1121001211","1121001211","0122222210","0111111110"],
  ore:["0001110000","0012221100","0123322210","1122332221","1222323221","0122222210","0011111100"],
  ingot:["0001111110","0012222210","0122222110","1123333110","1222222110","1111111100"],
  timber:["0111111100","1122222110","1222222211","1333333321","1222222221","1111111111"],
  coal:["0001110000","0012321000","0122321100","1123232210","1232323221","0122222210","0011111100"],
};
const oreColors = ["#764b41","#c68358","#f2bb7b"];
const metal = ["#55565d","#a5aaab","#e6d9bb"];
const wood = ["#695042","#997351","#cdab77"];
const coal = ["#51535d","#74717d","#b6a2a3"];
const veins = [
  ["Copper vein","Copper ore","Stone pickaxe",248,oreColors],
  ["Iron seam","Iron ore","Stone pickaxe",146,metal],
  ["Coal pocket","Coal","Wooden pickaxe",312,coal],
];
const chapters = [
  ["Stone Age","Flint tools|Worktable|First furnace","Clear the surface camp and build the first set of survival tools."],
  ["Steam Age","Bronze alloy|Small Coal Boiler|Steam Macerator","Smelt the first bronze and connect a steam machine."],
  ["LV · Low Voltage","Rubber sheets|Basic circuits|LV Macerator","Build the first electric production line."],
  ["MV · Medium Voltage","Aluminium|MV circuits|MV Assembler","Use aluminium to expand industrial assembly."],
  ["HV · High Voltage","Stainless steel|HV circuits|Cleanroom","Prepare a new line for precision electronics."],
  ["EV · Extreme Voltage","Titanium|EV circuits|Orbital mission","Unlock new materials for high-voltage machines."],
  ["IV · Insane Voltage","Tungstensteel|IV circuits|Fusion research","Expand processing with advanced alloys."],
  ["LuV · Ludicrous Voltage","Niobium-titanium|LuV circuits|Fusion reactor","Assemble the first fusion system."],
  ["ZPM · Zero Point Module","Naquadah alloy|ZPM circuits|Advanced fusion","Scale the fusion and circuit chains."],
  ["UV · Ultimate Voltage","Neutronium|UV circuits|Particle research","Build higher-throughput production."],
  ["UHV · Ultra High Voltage","Cosmic materials|UHV circuits|Stellar logistics","Open a new branch of late-game industry."],
  ["UEV · Ultra Excessive Voltage","Exotic alloys|UEV circuits|Interstellar systems","Extend the logistics network beyond the outpost."],
  ["UIV · Ultra Immense Voltage","Transcendent materials|UIV circuits|Endgame assembly","Complete the final assembly chain in this roadmap."],
];
const recipes = [
  ["Stone pickaxe","Tools","Workbench",0,["Cobblestone","Cobblestone","Cobblestone",null,"Stick",null,null,"Stick"],"mining"],
  ["Workbench","Stations","Workbench",0,["Oak plank","Oak plank",null,"Oak plank","Oak plank"],"crafting"],
  ["Stone furnace","Stations","Workbench",0,["Cobblestone","Cobblestone","Cobblestone","Cobblestone",null,"Cobblestone","Cobblestone","Cobblestone","Cobblestone"],"crafting"],
  ["Torches","Tools","Workbench",0,[null,"Coal",null,null,"Stick"],"timber"],
  ["Oak planks","Materials","Workbench",0,["Oak log"],"timber"],
  ["Stick","Materials","Workbench",0,["Oak plank",null,null,"Oak plank"],"timber"],
  ["Iron pickaxe","Tools","Workbench",0,["Iron ingot","Iron ingot","Iron ingot",null,"Stick",null,null,"Stick"],"mining"],
  ["Copper ingot","Materials","Furnace",0,["Copper ore"],"ingot"],
  ["Iron ingot","Materials","Furnace",0,["Iron ore"],"ingot"],
  ["Charcoal","Materials","Furnace",0,["Oak log"],"coal"],
  ["Bronze ingot","Materials","Alloy Smelter",1,["Copper ingot","Tin ingot"],"ingot"],
  ["Small Coal Boiler","Machines","Workbench",1,["Bronze plate","Bronze plate","Bronze plate","Bronze plate","Bricks"],"crafting"],
  ["Steam Macerator","Machines","Workbench",1,["Bronze plate","Diamond","Bronze plate","Piston","Bronze pipe"],"crafting"],
  ["Basic circuit","Circuits","Assembler",2,["Coated board","Copper wire","Resistor"],"settings"],
  ["LV Macerator","Machines","Workbench",2,["LV motor","Machine hull","Basic circuit"],"crafting"],
  ["MV Assembler","Machines","Workbench",3,["MV motor","Machine hull","MV circuit"],"crafting"],
];
const items = [
  ["Copper ore",48,"Materials","ore",oreColors],["Iron ore",26,"Materials","ore",metal],["Coal",32,"Materials","coal",coal],
  ["Oak log",16,"Materials","timber",wood],["Cobblestone",64,"Materials","ore",metal],["Stick",24,"Materials","timber",wood],
  ["Bronze ingot",12,"Materials","ingot",oreColors],["Iron ingot",8,"Materials","ingot",metal],["Stone pickaxe",1,"Equipment","mining",metal],
  ["Iron pickaxe",1,"Equipment","mining",metal],["Leather cap",1,"Equipment","combat",wood],["Questbook",1,"Equipment","questbook",wood],
];
const fuels = [["Coal",32,8,"coal",coal],["Charcoal",12,8,"coal",metal],["Oak log",16,1.5,"timber",wood],["Oak planks",28,1.5,"timber",wood]];
const state = {
  screen:"mining", vein:0, tier:1, samples:[0,0,0], spark:0,
  station:"Workbench", category:"All", recipe:0, recipeQuery:"", page:0, smelt:0, fuel:0, progress:0, output:false,
  mob:100, health:100, loot:false, chapter:0, quest:0,
  item:0, itemQuery:"", itemTab:"All", slots:24, equipped:"Stone pickaxe",
  brightness:100, motion:!matchMedia("(prefers-reduced-motion: reduce)").matches, density:"Standard",
  message:"",
};
const root = document.documentElement;
const chrome = document.querySelector("#chrome");
const nav = document.querySelector("#navigation");
const main = document.querySelector("#worksite");
const esc = (s) => String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const pressed = (on) => `aria-pressed="${Boolean(on)}"`;
const pixel = (type, colors) => `<canvas class="pixel" width="10" height="8" aria-hidden="true" data-icon="${type}"${colors?` data-inks="${colors.join(",")}"`:""}></canvas>`;
const tally = (label,value) => `<span><small>${label}</small><b>${value}</b></span>`;
const amount = (name,base) => base+(state.samples[veins.findIndex(vein=>vein[1]===name)]||0);
const action = (id,label,style="primary") => `<button id="${id}" data-act="${id}" class="${style}">${label}</button>`;
const tabs = (key,names,current) => `<div class="tabs" role="group" aria-label="${key}">${names.map(name=>`<button data-set="${key}" data-value="${name}" ${pressed(name===current)}>${name}</button>`).join("")}</div>`;
const options = (values,current) => values.map(value=>`<option${value===current?" selected":""}>${value}</option>`).join("");
const search = (id,label,value) => `<input type="search" id="${id}" aria-label="${label}" placeholder="${label}" value="${esc(value)}">`;
const panel = (title,context,body,kind="") => `<section class="panel ${kind}"><header><h2>${title}</h2>${context?`<small>${context}</small>`:""}</header><div class="panel-body">${body}</div></section>`;
const meter = (label,value,max=100) => `<label class="meter"><span>${label}<b>${value} / ${max}</b></span><progress max="${max}" value="${value}"></progress></label>`;
const slot = (name,kind="ore") => `<span class="slot${name?"":" empty"}" title="${name||"Empty slot"}">${name?pixel(kind):""}<span class="sr">${name||"Empty slot"}</span></span>`;

function chromeView(){
  const [label,room]=screens[state.screen];
  chrome.innerHTML=`<a class="brand" href="index.html">${pixel("crafting")}<span><b>Infiniti Tower</b><small>${variant.name}</small></span></a>
    <div class="where"><b>${room}</b><small>Overworld outpost</small></div>
    <div class="stock" aria-label="Quick stock">${tally("Era","T0 · Stone Age")}${tally("Copper",48+state.samples[0])}${tally("Coal",32+state.samples[2])}</div>`;
  nav.innerHTML=`<span class="nav-caption">${variant.id==="prospector-atlas"?"Districts":variant.id==="boiler-deck"?"Station bank":"Stations"}</span>`+
    Object.entries(screens).map(([id,[name,place]])=>`<button data-screen="${id}" ${id===state.screen?'aria-current="page"':""}>${pixel(id)}<span>${variant.id==="lantern-hall"||variant.id==="prospector-atlas"?place:name}</span>${variant.id==="lantern-hall"||variant.id==="prospector-atlas"?`<small>${name}</small>`:""}</button>`).join("");
  document.title=`${label} · ${variant.name} · Infiniti Tower`;
}

function mining(){
  const [name, material, required, size,colors]=veins[state.vein];
  const tierNames=["Wooden pickaxe","Stone pickaxe","Bronze pickaxe"];
  const ready=state.vein===2||state.tier>=1;
  return panel("Vein survey","3 surface deposits",`<div class="survey-head"><span>Deposit</span><span>Tool required</span><span>Reserve</span></div>
    <div class="veins">${veins.map(([vein,item,pick,count,inks],i)=>`<button class="vein" data-set="vein" data-value="${i}" ${pressed(i===state.vein)}><span class="itemline">${pixel("ore",inks)}<span><strong>${vein}</strong><small>${item}</small></span></span><span class="requirement">${pick}</span><b>${count-state.samples[i]}</b></button>`).join("")}</div>`,"action-panel") +
    panel("Extraction","Surface quarry",`<div class="itemline inspect-item">${pixel("ore",colors)}<div><strong>${name}</strong><small>${material} · ${size-state.samples[state.vein]} in reserve</small></div></div>
    <label class="inline">Mining tier <select id="mining-tier">${options(tierNames,tierNames[state.tier])}</select></label>
    <div class="footerline"><small>${ready?"Yield · 1 "+material:"Requires "+required.toLowerCase()}</small><button class="primary" data-act="mine"${ready&&size>state.samples[state.vein]?"":" disabled"}>Extract sample</button></div>`,"inspection");
}

const pageSize = 5;
const matchingRecipes = () => recipes.map((recipe,i)=>[recipe,i]).filter(([r])=>
  (state.category==="All"||r[1]===state.category) &&
  (recipeTier==="All tiers"||r[3]===Number(recipeTier.slice(5))) &&
  [r[0],r[2],...r[4]].some(value=>value?.toLowerCase().includes(state.recipeQuery.trim().toLowerCase())));
let recipeTier = "All tiers";
function recipeResults(){
  const matches=matchingRecipes();
  const pages=Math.max(1,Math.ceil(matches.length/pageSize));
  state.page=Math.min(state.page,pages-1);
  return `<div class="result-meta"><small>${matches.length} sample ${matches.length===1?"recipe":"recipes"}</small><small>Page ${state.page+1} of ${pages}</small></div>
    <div class="result-list">${matches.slice(state.page*pageSize,(state.page+1)*pageSize).map(([[name,category,machine,tier,,icon],i])=>`<button class="result-row" data-set="recipe" data-value="${i}" ${pressed(i===state.recipe)}><span class="itemline">${pixel(icon)}<span><strong>${name}</strong><small>${machine} · ${category}</small></span></span><b>T${tier}</b></button>`).join("")||"<p>No recipes match. Try an ingredient or clear the filters.</p>"}</div>
    <div class="pager"><button data-act="prev" ${state.page===0?"disabled":""}>Previous</button><button data-act="next" ${state.page+1>=pages?"disabled":""}>Next</button></div>`;
}
function workbench(){
  const [name,,station,tier,pattern,icon]=recipes[state.recipe];
  const enabled=tier===0&&station==="Workbench";
  return panel("Recipe library","Catalog target · ~13,000 recipes",`<div class="toolbar">${search("recipe-search","Search item, ingredient or station",state.recipeQuery)}<label><span class="sr">Recipe category</span><select id="recipe-category">${options(["All","Tools","Stations","Materials","Machines","Circuits"],state.category)}</select></label>
    <label><span class="sr">Recipe tier</span><select id="recipe-tier">${options(["All tiers",...chapters.map((_,i)=>"Tier "+i)],recipeTier)}</select></label></div>
    <div id="recipe-results"></div>`,"action-panel") +
    panel(name,`T${tier} · ${station}`,`<div class="assembly"><div class="craft-grid">${Array.from({length:9},(_,i)=>slot(pattern[i],iconFor(pattern[i]))).join("")}</div><span class="transfer" aria-hidden="true">→</span>${slot(name,icon)}</div>
    <small class="ingredients">${[...new Set(pattern.filter(Boolean))].map(material=>`${pattern.filter(value=>value===material).length} × ${material}`).join(" · ")}</small>
    <div class="footerline"><small>${enabled?"Ready at workbench":tier>0?`Requires Tier ${tier} and ${station}`:"Use the Furnace bay"}</small>${enabled?action("craft","Craft "+name):station==="Furnace"?action("open-furnace","Open furnace",""): ""}</div>`,"inspection");
}
function iconFor(name){
  if(!name) return "ore";
  if(/ingot|plate/i.test(name)) return "ingot";
  if(/charcoal|coal/i.test(name)) return "coal";
  if(/log|stick|plank/i.test(name)) return "timber";
  return "ore";
}
const batches=[["Copper ore","Copper ingot"],["Iron ore","Iron ingot"],["Oak log","Charcoal"]];
function furnace(){
  const [input,output]=batches[state.smelt];
  const [fuel,,rate,icon]=fuels[state.fuel];
  return panel("Stone furnace","Unit 01",`<div class="smelt-line">
    <label>Input ${slot(input,iconFor(input))}<select id="smelt-input"${state.progress?" disabled":""}>${options(batches.map(row=>row[0]),input)}</select></label>
    <div class="smelt-fuel"><small>Fuel</small>${slot(fuel,icon)}<button id="fuel-summary" data-act="toggle-fuel" aria-expanded="false" aria-controls="fuel"${state.progress?" disabled":""}>${fuel} ▾</button></div>
    <div class="smelt-output"><small>Output</small>${slot(state.output?output:null,iconFor(output))}<strong>${output}</strong></div>
    </div><div class="fuel-body" id="fuel" hidden>${search("fuel-search","Search fuel","")}<div id="fuel-results">${fuelRows("")}</div></div>
    ${meter("Batch progress",state.progress)}<div class="footerline"><small>${rate} items per fuel unit</small>${state.progress&&!state.output?'<button class="primary" data-act="smelt" aria-disabled="true">Smelting…</button>':action("smelt",state.output?"Collect output":"Start smelting")}</div>`,"action-panel")+
    panel("Machine tiers","Production bays",`<div class="bay-row"><b>Tier 0</b><span>Stone furnace</span><small>Installed</small></div><div class="bay-row"><b>Tier 1</b><span>Steam Alloy Smelter</span><small>Locked</small></div><div class="bay-row"><b>Tier 2</b><span>Basic Electric Furnace</span><small>Locked</small></div>`,"inspection");
}
function fuelRows(query){
  return fuels.map((fuel,i)=>[fuel,i]).filter(([[name]])=>name.toLowerCase().includes(query.trim().toLowerCase())).map(([[name,count,rate,icon,inks],i])=>`<button class="result-row" data-set="fuel" data-value="${i}" ${pressed(i===state.fuel)}><span class="itemline">${pixel(icon,inks)}<span><strong>${name}</strong><small>${rate} items / unit</small></span></span><b>${amount(name,count)} held</b></button>`).join("")||"<p>No matching fuel.</p>";
}
function combat(){
  const over=state.mob===0||state.health===0;
  return panel("Quarry wisp","Practice encounter",`<div class="encounter"><span class="itemline">${pixel("combat",["#795887","#b38cc4","#e0b6ed"])}<span><strong>Quarry wisp</strong><small>${state.mob?"Hovering over the gate":"Encounter cleared"}</small></span></span>
    ${meter("Wisp health",state.mob)}${meter("Your health",state.health)}</div>
    <div class="footerline"><small>${over?"Practice round ended":"Choose an action"}</small><div class="tabs">${over?action("reset-encounter","Restart encounter"):action("strike","Strike")+action("guard","Guard","")}</div></div>`,"action-panel") +
    panel("Loot","Practice rewards",`<div class="itemline inspect-item">${slot(state.mob===0?"Wisp dust":null,"combat")}<div><strong>Wisp dust</strong><small>${state.loot?"Collected":state.mob===0?"1 available":"Clear the encounter to reveal loot"}</small></div></div>${state.mob===0&&!state.loot?action("loot","Collect loot"):""}`,"inspection");
}
function questbook(){
  const [name,list,description]=chapters[state.chapter];
  const quests=list.split("|");
  return panel("Progression","Tier 0 through Tier 12",`<div class="chapters">${chapters.map(([chapter],i)=>`<button data-set="chapter" data-value="${i}" ${pressed(state.chapter===i)}><span class="tier">T${i}</span><b>${chapter}</b><small>${i===0?"Active":i===1?"Next":"Locked"}</small></button>`).join("")}</div>`,"action-panel")+
    panel(name,state.chapter===0?"Active chapter":`Requires Tier ${state.chapter-1}`,`<p>${description}</p><div class="quest-chain">${quests.map((quest,i)=>`<button data-set="quest" data-value="${i}" ${pressed(i===state.quest)}><b>${quest}</b><small>${state.chapter===0&&i===0?"Complete":i>0?`After ${quests[i-1]}`:state.chapter>0?`After ${chapters[state.chapter-1][0]}`:"Available"}</small></button>`).join("")}</div><p class="quest-detail"><strong>${quests[state.quest]}</strong><br>${state.chapter===0&&state.quest===0?"Reward · Flint tool recipes":state.quest>0?`Prerequisite · ${quests[state.quest-1]}`:`Prerequisite · ${chapters[state.chapter-1][0]}`}</p>`,"inspection");
}
function inventorySlots(){
  const found=items.map((item,i)=>[item,i]).filter(([[name,,group]])=>(state.itemTab==="All"||group===state.itemTab)&&name.toLowerCase().includes(state.itemQuery.trim().toLowerCase()));
  const fill=state.itemQuery||state.itemTab!=="All"?0:state.slots-found.length;
  return found.length?`<div class="slot-grid">${found.map(([[name,n,,icon,inks],i])=>`<button class="slot" data-set="item" data-value="${i}" aria-label="${name}, ${amount(name,n)}" title="${name}" ${pressed(state.item===i)}>${pixel(icon,inks)}<b>${amount(name,n)}</b></button>`).join("")}${Array.from({length:fill},()=>slot(null)).join("")}</div>`:"<p>No matching items.</p>";
}
function inventory(){
  const [name,count,group,icon,inks]=items[state.item];
  return panel("Pack",`${items.length} / ${state.slots} slots used`,`<div class="toolbar">${tabs("itemTab",["All","Materials","Equipment"],state.itemTab)}${search("item-search","Search pack",state.itemQuery)}</div>
    <div id="inventory-slots">${inventorySlots()}</div><div class="footerline"><small>Field pack · ${state.slots} slots</small>${state.slots<48?action("expand","Expand pack +8",""):""}</div>`,"action-panel")+
    panel("Item & equipment","Loadout",`<div class="itemline inspect-item">${pixel(icon,inks)}<div><strong>${name}</strong><small>${group} · ${amount(name,count)} held</small></div></div>
    <div class="bay-row"><b>Hand</b><span>${state.equipped}</span><small>Equipped</small></div>
    ${group==="Equipment"&&icon==="mining"&&name!==state.equipped?action("equip","Equip "+name):""}`,"inspection");
}
function settings(){
  return panel("Display","Interface preferences",`<div class="preferences">
    <label>Scene brightness <output for="brightness" id="brightness-value">${state.brightness}%</output><input type="range" id="brightness" min="65" max="130" value="${state.brightness}"></label>
    <label>Interface density <select id="density">${options(["Standard","Compact"],state.density)}</select></label>
    <label>Animate scenes <input type="checkbox" id="motion"${state.motion?" checked":""}></label></div>`,"action-panel")+
    panel("Preview preferences","This session",`<p>Brightness and motion apply to every station. Compact mode reduces spacing in work panels.</p>${action("reset-settings","Restore defaults","")}`,"inspection");
}

const renderers={ mining, crafting:()=>state.station==="Workbench"?workbench():furnace(), combat, questbook, inventory, settings };
function drawIcons(within=document){
  within.querySelectorAll("canvas[data-icon]").forEach(canvas=>{
    const c=canvas.getContext("2d");
    const inks=canvas.dataset.inks?.split(",")||["#765c47","#b79872","#ebcf9c"];
    c.clearRect(0,0,10,8);
    icons[canvas.dataset.icon].forEach((row,y)=>Array.from(row).forEach((value,x)=>{
      if(value!=="0"){c.fillStyle=inks[Number(value)-1];c.fillRect(x,y,1,1);}
    }));
  });
}
function fillResults(){
  const results=document.querySelector("#recipe-results");
  if(!results) return;
  results.innerHTML=recipeResults();
  drawIcons(results);
}
function renderContent(){
  const content=document.querySelector("#screen-content");
  const stations=state.screen==="crafting"?`<div class="station-tabs"><small>Equipment bay</small>${tabs("station",["Workbench","Furnace"],state.station)}</div>`:"";
  const districts=variant.id==="prospector-atlas"?`<div class="district-key"><b>${screens[state.screen][1]}</b><span>${screens[state.screen][2]}</span></div>`:"";
  content.innerHTML=districts+stations+`<div class="work-panels">${renderers[state.screen]()}</div><p class="status" role="status">${state.message}</p>`;
  workflow?.decorate(content);
  fillResults();
  drawIcons(content);
}
function renderScreen(){
  chromeView();
  const [label,room,caption,description]=screens[state.screen];
  const coordinate={mining:"X 128 · Z −64",crafting:"X 136 · Z −60",combat:"Y −24",questbook:"T0–T12",inventory:"Pack & equipment",settings:"Color & motion"}[state.screen];
  main.innerHTML=`<div class="screen-heading"><h1 id="screen-title" tabindex="-1">${label}</h1><p>${room} <span> / </span> ${caption}</p></div>
    <figure class="scene"><div class="scene-window"><canvas id="scene-art" role="img" aria-label="${description}"></canvas></div><figcaption><span>${room}</span><span>${coordinate}</span></figcaption></figure>
    <div id="screen-content"></div>`;
  if(variant.id==="prospector-atlas") main.querySelector(".scene").after(nav);
  renderContent();
  drawIcons();
  draw();
}
function draw(time=performance.now()){
  const art=document.querySelector("#scene-art");
  if(!art) return;
  const width=Math.max(184,Math.round(150*art.clientWidth/Math.max(1,art.clientHeight)));
  if(art.width!==width||art.height!==150){art.width=width;art.height=150;}
  art.style.filter=`brightness(${state.brightness}%)`;
  paintScene(art,state.screen,state,state.motion?time:0);
}
function announce(message,kind="Action"){
  state.message=message;
  const status=document.querySelector(".status");
  if(status) status.textContent=message;
  if(message) workflow?.record(kind,message);
}
function focusControl(selector){
  document.querySelector(selector)?.focus({preventScroll:true});
}
function updateContent(selector){
  renderContent();
  if(selector) focusControl(selector);
  draw();
}
function activateScreen(screen){
  if(!Object.hasOwn(screens,screen)) return;
  state.screen=screen;
  state.message="";
  workflow?.enter(screen);
  renderScreen();
  window.scrollTo(0,0);
  main.scrollTo(0,0);
  focusControl("#screen-title");
}
const operations={
  mine(){
    state.samples[state.vein]++;
    state.spark=performance.now()+800;
    announce("Collected 1 "+veins[state.vein][1]+".");
    const stock=chrome.querySelectorAll(".stock b");
    stock[1].textContent=48+state.samples[0];
    stock[2].textContent=32+state.samples[2];
    updateContent('[data-act="mine"]:enabled');
  },
  prev(){state.page--;fillResults();focusControl(".result-row");},
  next(){state.page++;fillResults();focusControl(".result-row");},
  craft(){announce("Crafted "+recipes[state.recipe][0]+".");},
  "open-furnace"(){
    state.station="Furnace";
    if(!state.progress) state.smelt=batches.findIndex(([,output])=>output===recipes[state.recipe][0]);
    workflow?.select("station");
    updateContent(state.progress?'[data-act="smelt"]':"#smelt-input");
  },
  "toggle-fuel"(){
    const drawer=document.querySelector("#fuel");
    drawer.hidden=!drawer.hidden;
    document.querySelector("#fuel-summary").setAttribute("aria-expanded",String(!drawer.hidden));
    if(!drawer.hidden) drawer.querySelector("input").focus();
  },
  smelt(){
    if(state.output){
      announce("Collected 1 "+batches[state.smelt][1]+".");
      state.progress=0;
      state.output=false;
      updateContent('[data-act="smelt"]');
      return;
    }
    if(state.progress) return;
    state.progress=1;
    announce("Smelting "+batches[state.smelt][0]+".");
    updateContent('[data-act="smelt"]');
    const tick=setInterval(()=>{
      state.progress=Math.min(100,state.progress+25);
      if(state.progress===100){
        clearInterval(tick);
        state.output=true;
        const message=batches[state.smelt][1]+" ready.";
        if(state.screen==="crafting"&&state.station==="Furnace"){
          announce(message);
          updateContent(document.activeElement?.dataset.act==="smelt"?'[data-act="smelt"]':null);
        }else workflow?.record("Action",message,"crafting");
      }else if(state.screen==="crafting"&&state.station==="Furnace"){
        const progress=document.querySelector("progress");
        progress.value=state.progress;
        progress.previousElementSibling.querySelector("b").textContent=state.progress+" / 100";
      }
    },320);
  },
  strike(){
    state.mob=Math.max(0,state.mob-34);
    if(state.mob) state.health=Math.max(0,state.health-12);
    announce(state.mob?"The wisp took 34 damage.":"Encounter cleared. Wisp dust is ready.");
    updateContent(state.mob&&state.health?'[data-act="strike"]':'[data-act="reset-encounter"]');
  },
  guard(){
    state.health=Math.min(100,state.health+6);
    announce("Guard held. Recovered up to 6 health.");
    updateContent('[data-act="guard"]');
  },
  "reset-encounter"(){state.mob=100;state.health=100;state.loot=false;announce("Encounter restarted.");updateContent('[data-act="strike"]');},
  loot(){state.loot=true;announce("Collected 1 Wisp dust.");updateContent('[data-act="reset-encounter"]');},
  expand(){state.slots+=8;announce("Pack expanded to "+state.slots+" slots.");updateContent(state.slots<48?'[data-act="expand"]':'#item-search');},
  equip(){state.equipped=items[state.item][0];announce("Equipped "+state.equipped+".");updateContent(`[data-set="item"][data-value="${state.item}"]`);},
  "reset-settings"(){
    state.brightness=100;
    state.motion=!matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.density="Standard";
    root.dataset.density=state.density;
    announce("Restored display defaults.");
    updateContent('[data-act="reset-settings"]');
  },
};

document.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button) return;
  const {screen,set,value,act}=button.dataset;
  if(screen){
    if(location.hash.slice(1)===screen) activateScreen(screen);
    else location.hash=screen;
    return;
  }
  if(act){operations[act]();return;}
  if(!set) return;
  if(set==="fuel"&&state.progress) return;
  state[set]=["vein","recipe","fuel","chapter","quest","item"].includes(set)?Number(value):value;
  if(set==="chapter") state.quest=0;
  if(set==="fuel") announce("Fuel set to "+fuels[state.fuel][0]+".","Selection");
  else state.message="";
  workflow?.select(set);
  updateContent(set==="fuel"?"#fuel-summary":`[data-set="${set}"][data-value="${value}"]`);
});
document.addEventListener("input",event=>{
  const { id,value }=event.target;
  if(id==="recipe-search"){state.recipeQuery=value;state.page=0;fillResults();}
  if(id==="item-search"){
    state.itemQuery=value;
    const slots=document.querySelector("#inventory-slots");
    slots.innerHTML=inventorySlots();
    drawIcons(slots);
  }
  if(id==="fuel-search"){
    const results=document.querySelector("#fuel-results");
    results.innerHTML=fuelRows(value);
    drawIcons(results);
  }
  if(id==="brightness"){
    state.brightness=Number(value);
    document.querySelector("#brightness-value").textContent=value+"%";
    workflow?.refresh();
    draw();
  }
});
document.addEventListener("change",event=>{
  const {id,value,checked,selectedIndex}=event.target;
  if(id==="mining-tier"){state.tier=selectedIndex;announce("");updateContent("#mining-tier");}
  if(id==="recipe-category"){state.category=value;state.page=0;fillResults();}
  if(id==="recipe-tier"){recipeTier=value;state.page=0;fillResults();}
  if(id==="smelt-input"){
    if(!state.progress) state.smelt=selectedIndex;
    workflow?.select("smelt");
    updateContent("#smelt-input");
  }
  if(id==="density"){state.density=value;root.dataset.density=value;announce("Density set to "+value.toLowerCase()+".");workflow?.refresh();}
  if(id==="motion"){state.motion=checked;draw();announce(checked?"Scene motion on.":"Scene motion off.");}
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&event.target.closest("#fuel")){
    document.querySelector("#fuel").hidden=true;
    document.querySelector("#fuel-summary").setAttribute("aria-expanded","false");
    focusControl("#fuel-summary");
  }
});
window.addEventListener("hashchange",()=>activateScreen(location.hash.slice(1)||"mining"));
window.addEventListener("resize",()=>draw());
if(Object.hasOwn(screens,location.hash.slice(1))) state.screen=location.hash.slice(1);
if(variant.id==="field-kit") main.after(nav);
const workflow=typeof createWorkflow==="function"?createWorkflow():null;
renderScreen();
setInterval(()=>{if(state.motion&&!document.hidden) draw();},140);
