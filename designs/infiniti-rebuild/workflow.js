function createWorkflow(){
  const mode={
    "alloy-console":"alloy",
    "station-switchboard":"switchboard",
    "operations-desk":"operations",
    "inspection-lens":"lens",
  }[variant.id];
  root.dataset.workflow=mode;
  const historyRows=[];
  const expanded={mining:true,crafting:false,combat:true,questbook:false,inventory:false,settings:false};
  const visited=new Set([state.screen]);
  const changed=new Set();
  let activityOpen=false;
  let scope="All stations";
  let type="All events";
  let lastNumber=0;
  let resumed=false;

  function context(screen){
    if(screen==="mining") return {
      label:veins[state.vein][0], detail:`${veins[state.vein][3]-state.samples[state.vein]} in reserve`,
      values:{vein:state.vein}, focus:`[data-set="vein"][data-value="${state.vein}"]`,
    };
    if(screen==="crafting"&&state.station==="Furnace") return {
      label:batches[state.smelt][0], detail:state.output?"Output ready":state.progress?"Smelting":"Furnace input",
      values:{station:"Furnace",smelt:state.smelt}, focus:state.progress?'[data-act="smelt"]':"#smelt-input",
    };
    if(screen==="crafting") return {
      label:recipes[state.recipe][0], detail:"Workbench recipe",
      values:{station:"Workbench",recipe:state.recipe}, focus:`[data-set="recipe"][data-value="${state.recipe}"]`,
    };
    if(screen==="questbook") return {
      label:chapters[state.chapter][0], detail:chapters[state.chapter][1].split("|")[state.quest],
      values:{chapter:state.chapter,quest:state.quest}, focus:`[data-set="chapter"][data-value="${state.chapter}"]`,
    };
    if(screen==="inventory") return {
      label:items[state.item][0], detail:`${state.slots} slots · ${state.equipped} equipped`,
      values:{item:state.item}, focus:`[data-set="item"][data-value="${state.item}"]`,
    };
    if(screen==="combat") return {
      label:"Quarry wisp", detail:state.mob?`${state.mob} health remaining`:state.loot?"Loot collected":"Wisp dust ready",
      values:{}, focus:state.mob?'[data-act="strike"]':'[data-act="reset-encounter"]',
    };
    return {
      label:"Display preferences", detail:`${state.brightness}% brightness · ${state.density.toLowerCase()} density`,
      values:{}, focus:"#brightness",
    };
  }

  function row(kind,text,screen){
    const snapshot=context(screen);
    if(screen==="crafting"&&state.progress&&/ready\.$/.test(text)){
      snapshot.label=batches[state.smelt][1];
      snapshot.detail="Output ready";
      snapshot.values={station:"Furnace",smelt:state.smelt};
      snapshot.focus='[data-act="smelt"]';
    }
    return {number:++lastNumber,kind,text,screen,...snapshot};
  }

  function record(kind,text,screen=state.screen){
    if(mode!=="lens"){
      const previous=historyRows[0];
      if(kind==="Action"||previous?.screen!==screen||previous.kind!==kind||previous.text!==text){
        historyRows.unshift(row(kind,text,screen));
        if(historyRows.length>60) historyRows.pop();
      }
    }
    refresh();
  }

  function select(key){
    if(!["vein","recipe","station","chapter","quest","item","fuel","smelt"].includes(key)) return;
    changed.add(state.screen);
    if(mode==="lens"&&["recipe","quest","item"].includes(key)) expanded[state.screen]=true;
    if(key==="fuel") return;
    const {label,detail}=context(state.screen);
    const message={station:`${state.station} bay opened`,quest:`Selected ${detail}`,smelt:`Loaded ${label}`}[key]||`Selected ${label}`;
    record("Selection",message);
  }

  function enter(screen){
    resumed=visited.has(screen);
    visited.add(screen);
  }

  function summary(){
    const {label,detail}=context(state.screen);
    const prefix=mode==="switchboard"&&resumed?"Resumed selection":changed.has(state.screen)?"Selection updated":"Current selection";
    return `<span><small>${prefix}</small><strong>${label}</strong></span><span class="workflow-context">${detail}</span>`;
  }

  function readerMarkup(){
    if(mode==="alloy") return `<section class="workflow-log" aria-label="Operation log">
      <header><h2>Operation log</h2><small>This station</small></header><div class="workflow-feed"></div></section>`;
    if(mode==="switchboard") return `<section class="activity-summary" aria-label="Station activity">
      <button class="activity-toggle" id="activity-toggle" data-workflow-action="activity" aria-expanded="${activityOpen}" aria-controls="activity-feed">
      <span><strong>Station activity</strong><small id="activity-note"></small></span><span id="activity-label">${activityOpen?"Hide activity":"Show activity"}</span></button>
      <div id="activity-feed" class="workflow-feed"${activityOpen?"":" hidden"}></div></section>`;
    if(mode==="operations") return `<section class="workflow-log operations-log" aria-label="Work record">
      <header><div><h2>Work record</h2><small>Open a record to return to its station</small></div>
      <div class="record-filters">
        <label>Station<select id="record-scope">${options(["All stations",...Object.values(screens).map(([name])=>name)],scope)}</select></label>
        <label>Event<select id="record-type">${options(["All events","Actions","Selections"],type)}</select></label>
        <a href="#work-controls" data-workflow-action="work">Go to controls</a>
      </div></header><div class="workflow-feed"></div></section>`;
    return "";
  }

  function currentRows(){
    if(mode!=="operations") return historyRows.filter(entry=>entry.screen===state.screen);
    return historyRows.filter(entry=>(scope==="All stations"||screens[entry.screen][0]===scope) &&
      (type==="All events"||entry.kind+"s"===type));
  }

  function refresh(){
    const cue=document.querySelector(".workflow-selection");
    if(cue) cue.innerHTML=summary();
    const feed=document.querySelector(".workflow-feed");
    if(!feed) return;
    const rows=currentRows();
    const note=document.querySelector("#activity-note");
    if(note) note.textContent=rows.length?`${rows.length} · ${rows[0].text}`:"No events at this station yet";
    const focusedRecord=document.activeElement?.dataset.record;
    feed.innerHTML=rows.length?`<ol>${rows.slice(0,mode==="operations"?60:8).map(entry=>{
      const number=`<span class="record-number">${String(entry.number).padStart(2,"0")}</span>`;
      const detail=`<span class="record-text"><strong>${esc(entry.text)}</strong><small>${mode==="operations"?screens[entry.screen][0]+" · ":""}${entry.kind}</small></span>`;
      return mode==="operations"?`<li><button data-record="${entry.number}">${number}${detail}<span class="record-open">Open</span></button></li>`:
        `<li>${number}${detail}</li>`;
    }).join("")}</ol>`:`<p>${mode==="operations"?"No records match these filters.":"Actions at this station will appear here."}</p>`;
    if(focusedRecord) focusControl(`[data-record="${focusedRecord}"]`);
  }

  function decorate(content){
    const panels=content.querySelector(".work-panels");
    panels.id="work-controls";
    panels.tabIndex=-1;
    if(mode!=="operations"){
      const cue=document.createElement("div");
      cue.className="workflow-selection";
      content.prepend(cue);
    }
    if(mode==="alloy"){
      const dock=document.createElement("div");
      dock.className="console-dock";
      panels.before(dock);
      dock.append(panels);
      dock.insertAdjacentHTML("beforeend",readerMarkup());
    }
    if(mode==="switchboard") panels.after(document.createRange().createContextualFragment(readerMarkup()));
    if(mode==="operations") content.insertAdjacentHTML("afterbegin",readerMarkup());
    if(mode==="lens"){
      const inspector=panels.querySelector(".inspection");
      const open=expanded[state.screen];
      inspector.id="selection-inspector";
      inspector.hidden=!open;
      const label=inspector.querySelector("h2").textContent;
      panels.dataset.inspecting=String(open);
      panels.insertAdjacentHTML("beforeend",`<button id="inspect-toggle" data-workflow-action="inspect" aria-expanded="${open}" aria-controls="selection-inspector"><span>${open?"Hide":"Inspect"} <strong>${esc(label)}</strong></span><span aria-hidden="true">${open?"−":"+"}</span></button>`);
      inspector.before(panels.querySelector("#inspect-toggle"));
    }
    refresh();
  }

  function openRecord(number){
    const entry=historyRows.find(record=>record.number===number);
    if(!entry) return;
    if(entry.values.station==="Furnace"&&state.progress) state.station="Furnace";
    else Object.assign(state,entry.values);
    if(entry.values.station==="Workbench"){
      state.recipeQuery="";
      state.category="All";
      recipeTier="All tiers";
      state.page=Math.floor(entry.values.recipe/pageSize);
    }
    if(entry.screen==="inventory"){
      state.itemTab="All";
      state.itemQuery="";
    }
    if(location.hash!=="#"+entry.screen) window.history.pushState(null,"","#"+entry.screen);
    activateScreen(entry.screen);
    state.message=`Opened record ${String(entry.number).padStart(2,"0")} · ${entry.label}`;
    document.querySelector(".status").textContent=state.message;
    const target=document.querySelector(entry.focus+":enabled")||document.querySelector("#work-controls");
    target.focus();
  }

  document.addEventListener("click",event=>{
    const element=event.target.closest("[data-workflow-action],[data-record]");
    if(!element) return;
    if(element.dataset.record){openRecord(Number(element.dataset.record));return;}
    const action=element.dataset.workflowAction;
    if(action==="work"){
      event.preventDefault();
      document.querySelector("#work-controls").focus();
    }
    if(action==="inspect"){
      expanded[state.screen]=!expanded[state.screen];
      updateContent();
      document.querySelector("#inspect-toggle").focus();
    }
    if(action==="activity"){
      activityOpen=!activityOpen;
      document.querySelector("#activity-feed").hidden=!activityOpen;
      element.setAttribute("aria-expanded",String(activityOpen));
      document.querySelector("#activity-label").textContent=activityOpen?"Hide activity":"Show activity";
    }
  });
  document.addEventListener("change",event=>{
    if(event.target.id==="record-scope"){scope=event.target.value;refresh();}
    if(event.target.id==="record-type"){type=event.target.value;refresh();}
  });

  if(mode==="operations"){
    record("Selection","Stone Age chapter available","questbook");
    record("Selection","Workbench recipe selected","crafting");
  }
  if(mode!=="lens") record("Selection",`Ready · ${context(state.screen).label}`);
  return {decorate,record,select,enter,refresh};
}
