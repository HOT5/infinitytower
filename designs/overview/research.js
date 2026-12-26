(() => {
  const projects = [
    ['engine', 'Better engine', 'Each generator produces 3 power/s.', 200, 'M4 10h4l3-4h9v4h4v11H10l-4-4H4z M14 6V3m-4 0h8M1 10v8m26-7v9'],
    ['bit', 'Better drill bit', 'Each drill produces 5 coal/s.', 2000, 'M5 3h18v5H5z M8 8v12l6 6 6-6V8M8 15l12-5M8 21l12-5'],
    ['steelworks', 'Steelworks', 'Complete the Coal era research tree.', 40000, 'M2 25V12l8-5v7l8-5v6h2l1-12h4l1 22z M7 20h2m4 0h2m4 0h2']
  ];
  const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
  (window.ITViews ||= {}).research = ({root, state:s, update}) => {
    root.innerHTML = `
      <style>
      .itr{container-type:inline-size;color:#f2eee6;font:500 14px "Space Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums;min-width:0}
      .itr *{box-sizing:border-box;min-width:0}
      .itr .layout{display:grid;grid-template-columns:minmax(290px,1fr) 2fr;gap:14px;align-items:start}
      .itr section{padding:18px;border:1px solid #2c3443;background:#181c25;border-radius:11px}
      .itr h2,.itr h3{margin:0;font:400 23px Excalifont,sans-serif}
      .itr h3{font-size:20px}
      .itr .line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .itr small,.itr p{font-size:13px;color:#a3afc3;line-height:1.45;margin:0}
      .itr b,.itr output{font-weight:600}
      .itr .blue,.itr svg{color:#8ebeff}
      .itr button{background:#30291f;border:1px solid #675036;color:#ffb845;min-height:38px;border-radius:7px;padding:6px 10px;font:inherit;font-weight:600;cursor:pointer;overflow-wrap:anywhere}
      .itr button:enabled:hover{background:#443624}
      .itr button:disabled{background:#191e27;border-color:#343e50;color:#a3afc3;cursor:default;opacity:1}
      .itr :focus-visible{outline:2px solid #8ebeff;outline-offset:3px}
      .itr .block{display:grid;gap:10px;padding-top:16px;margin-top:16px;border-top:1px solid #2c3443}
      .itr .step{display:flex;align-items:center;gap:10px}
      .itr .step button{width:38px;font-size:19px}
      .itr input{width:100%;margin:2px 0;accent-color:#ffb845;cursor:pointer}
      .itr .tree{display:grid;grid-template-columns:1fr 40px 1fr;gap:12px 0;margin-top:18px;position:relative}
      .itr article{background:#1e242f;border:1px solid #343e50;padding:15px;border-radius:9px;display:grid;gap:9px;align-content:center;position:relative;grid-column:1}
      .itr article:last-child{grid-column:3;grid-row:1/3;align-self:center;border-color:#675036;background:linear-gradient(145deg,#2c2823,#1e242f 70%)}
      .itr article:last-child svg{color:#ffb845;width:46px;height:46px}
      .itr .title{display:flex;align-items:center;gap:10px}
      .itr svg{width:28px;height:28px;flex:none}
      .itr article:before,.itr article:after{content:"";position:absolute;left:100%;width:21px;top:50%;border-top:2px solid #45516a}
      .itr article:after{height:calc(50% + 9px);border-right:2px solid #45516a;border-top:none}
      .itr article:nth-child(2):after{top:auto;bottom:50%}
      .itr article:last-child:before{left:-21px}
      .itr article:last-child:after{display:none}
      .itr article.linked:before,.itr article.linked:after{border-color:#73d4a0}
      .itr .done button,.itr .done svg{color:#73d4a0}
      .itr .meter{height:5px;border-radius:5px;overflow:hidden;background:#10131a}
      .itr .meter i{height:100%;display:block;background:#8ebeff}
      .itr .done .meter i{background:#73d4a0}
      .itr .note{color:#ffb845;font-size:13px}
      @container(max-width:900px){.itr .layout{grid-template-columns:1fr}.itr .controls{display:grid;grid-template-columns:1fr 1fr;gap:18px}}
      @container(max-width:560px){.itr .controls{display:block}.itr section{padding:12px}.itr .tree{grid-template-columns:1fr;padding-left:17px}.itr article:last-child{grid-area:auto}.itr article:before,.itr article:last-child:before{left:-18px;width:17px}.itr article:after{left:-18px;width:0;height:calc(100% + 16px)}.itr article:nth-child(2):after{top:50%;bottom:auto;height:calc(100% + 54px)}.itr article{padding:12px}}
      </style>
      <div class="itr"><div class="layout">
        <section>
          <div class="line"><h2>Laboratory</h2><b class="blue" data-v="rate"></b></div>
          <div class="controls"><div class="block">
            <div class="line"><b data-v="labs"></b><small data-v="free"></small></div>
            <button data-act="build"></button>
            <div class="line">Researchers<div class="step">
              <button data-act="remove" aria-label="Remove researcher">−</button>
              <output data-v="staff"></output>
              <button data-act="assign" aria-label="Assign researcher">+</button>
            </div></div>
          </div><div class="block">
            <label class="line">Lab power <output data-v="share"></output>
              <input type="range" min="0" max="100" step="5" aria-label="Lab power share">
            </label>
            <small data-v="power"></small>
            <p>Each staffed lab converts 2 power/s into 1 science/s. Drills use the remaining power.</p>
            <div class="note" data-v="hint"></div>
          </div></div>
        </section>
        <section>
          <div class="line"><h2>Research</h2><small class="blue" data-v="bank"></small></div>
          <div class="tree">${projects.map(([id,name,desc,,path]) => `
            <article>
              <div class="title"><svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${path}"/></svg><h3>${name}</h3></div>
              <p>${desc}</p>
              ${id==='steelworks'?'<div class="note" data-v="needs"></div>':''}
              <div class="meter"><i></i></div>
              <small data-v="${id}"></small>
              <button data-act="${id}"></button>
            </article>`).join('')}
          </div>
        </section>
      </div></div>`;
    const fields = {}, buttons = {};
    root.querySelectorAll('[data-v]').forEach(el => fields[el.dataset.v] = el);
    root.querySelectorAll('[data-act]').forEach(el => buttons[el.dataset.act] = el);
    const slider = root.querySelector('input');
    const price = () => Math.ceil(50 * 1.15 ** s.labs);
    const owned = id => s.upgrades.includes(id);
    const missing = () => projects.slice(0,2).filter(([id]) => !owned(id));
    const set = (key, value) => {
      if (fields[key].textContent !== value) fields[key].textContent = value;
    };
    function refresh() {
      set('rate', '+' + fmt(s.scienceRate) + ' science/s');
      set('bank', fmt(s.science) + ' science available');
      set('labs', fmt(s.labs) + (s.labs===1?' lab':' labs'));
      set('free', fmt(s.freeWorkers) + ' free workers');
      set('staff', s.researchers + '/' + s.labs);
      set('share', s.labShare + '%');
      slider.value = s.labShare;
      set('power', fmt(s.scienceRate*2) + ' / ' + fmt(s.researchers*2) + ' power/s supplied');
      buttons.build.textContent = 'Build lab · ' + fmt(price()) + ' coal';
      buttons.build.disabled = s.coal < price();
      buttons.remove.disabled = !s.researchers;
      buttons.assign.disabled = s.freeWorkers <= 0 || s.researchers >= s.labs;
      set('hint', !s.labs ? 'Build a lab to start research.' :
        !s.researchers ? (s.freeWorkers ? 'Assign a researcher.' : 'Free a worker to staff a lab.') :
        !s.powerProduced ? 'Fuel a generator and assign a stoker.' :
        !s.labShare ? 'Move the slider to supply lab power.' :
        s.scienceRate < s.researchers ? 'Labs need more power to run at full speed.' : '');
      const needed = missing();
      set('needs', owned('steelworks') ? 'Goal complete' : needed.length ? 'Requires ' + needed.map(p=>p[1]).join(' and ') : 'Both prerequisites complete');
      projects.forEach(([id,name,,cost]) => {
        const done = owned(id), locked = id==='steelworks' && needed.length>0;
        const btn = buttons[id], card = btn.parentElement;
        card.classList.toggle('done',done);
        card.classList.toggle('linked',done || (id==='steelworks' && !locked));
        card.querySelector('i').style.width = (done ? 100 : Math.min(100,s.science/cost*100)) + '%';
        set(id, done ? 'Research complete' : s.science >= cost ? 'Science ready' : fmt(Math.ceil(cost-s.science)) + ' more science needed');
        btn.disabled = done || locked || s.science < cost;
        btn.textContent = done ? '✓ Researched' : (locked ? 'Locked' : 'Research') + ' · ' + fmt(cost) + ' science';
        btn.setAttribute('aria-label', name + ' · ' + btn.textContent);
      });
    }
    function click(event) {
      const btn = event.target.closest('button[data-act]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.act;
      if (id==='build') return update({labs:s.labs+1,coal:s.coal-price()});
      if (id==='assign' || id==='remove') return update({researchers:s.researchers+(id==='assign'?1:-1)});
      const project = projects.find(p=>p[0]===id);
      if (project) update({science:s.science-project[3], upgrades:[...s.upgrades,id]});
    }
    const change = () => update({labShare:Number(slider.value)});
    slider.addEventListener('input',change);
    root.addEventListener('click',click);
    refresh();
    return {refresh,destroy(){
      slider.removeEventListener('input',change);
      root.removeEventListener('click',click);
      root.replaceChildren();
    }};
  };
})();

