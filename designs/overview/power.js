(() => {
  (window.ITViews ||= {}).power = ({root, state, update}) => {
    const view = document.createElement('div');
    view.className = 'it-power';
    const loads = ['Labs', 'Drills', 'Houses', 'Unused'];
    view.innerHTML = `
      <style>
        .it-power{container-type:inline-size;color:#f2eee6;font:500 14px/1.4 "Space Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums}
        .it-power *{box-sizing:border-box;min-width:0}
        .it-power .pw-grid{display:grid;grid-template-columns:1fr 1.15fr;gap:14px}
        .it-power .pw-panel{background:#181c25;border:1px solid #2c3443;border-radius:11px;padding:18px;display:flex;flex-direction:column;gap:14px;overflow-wrap:anywhere}
        .it-power h2{margin:0;font:400 23px Excalifont,sans-serif}
        .it-power .pw-line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
        .it-power small{display:block;color:#a3afc3;font-size:12px}
        .it-power .pw-machine{display:flex;align-items:center;gap:12px;background:#10131a;border-radius:8px;padding:12px}
        .it-power svg{width:38%;max-width:145px;color:#596478}
        .it-power[data-live=true] svg,.it-power .pw-hot{color:#ffb845}
        .it-power .pw-machine b{font-size:clamp(18px,3cqw,26px)}
        .it-power .pw-machine small:last-child{margin-top:5px}
        .it-power .pw-steps{display:flex;align-items:center;gap:8px}
        .it-power output{min-width:44px;text-align:center}
        .it-power button{font:600 14px "Space Grotesk",system-ui,sans-serif;color:#ffb845;background:#30291f;border:1px solid #675036;border-radius:7px;min-height:38px;min-width:38px;padding:7px;cursor:pointer}
        .it-power button:disabled{opacity:.5;cursor:default}
        .it-power button:enabled:hover{background:#443624}
        .it-power :focus-visible{outline:2px solid #8ebeff;outline-offset:3px}
        .it-power button[data-buy]{margin-top:auto}
        .it-power .pw-meter{display:flex;overflow:hidden;height:14px;border-radius:4px;background:#10131a}
        .it-power [data-load="0"]{--load:#8ebeff}
        .it-power [data-load="1"]{--load:#ffb845}
        .it-power [data-load="2"]{--load:#73d4a0}
        .it-power [data-load="3"]{--load:#596478}
        .it-power i{display:inline-block;background:var(--load)}
        .it-power b i{width:10px;height:10px;border-radius:2px;margin-right:8px}
        .it-power .pw-loads>div{padding:9px 0;border-bottom:1px solid #2c3443}
        .it-power label{display:block;margin-top:auto;cursor:pointer}
        .it-power input{width:100%;margin:4px 0 0;height:30px;accent-color:#8ebeff;cursor:pointer}
        .it-power [data-share]{color:#8ebeff;font-size:18px}
        @container(max-width:680px){.it-power .pw-grid{grid-template-columns:1fr}.it-power .pw-panel{padding:12px;gap:10px}}
      </style>
      <div class="pw-grid">
        <div class="pw-panel">
          <div class="pw-line"><h2>Powerhouse</h2><b class="pw-hot" data-status></b></div>
          <div class="pw-machine">
            <svg viewBox="0 0 124 90" aria-hidden="true" shape-rendering="crispEdges">
              <path fill="#343f52" d="M4 79h115v6H4zM17 79V17h14v62zm72 0V6h14v73z"/>
              <path fill="#647088" d="M14 15h20v6H14zM86 5h20v6H86zM17 30h14v4H17zm72-8h14v4H89z"/>
              <path fill="#465268" d="M28 79V39h10V29h43v10h10v40z"/>
              <path fill="#8792a4" d="M25 38h69v5H25zm10-11h49v5H35z"/>
              <path fill="#202734" d="M35 79V53h7v-5h35v5h7v26z"/>
              <path fill="currentColor" d="M41 72V57h6v-4h25v4h6v15zM12 48h11v6H12zm84-11h12v6H96z"/>
              <path fill="#202734" d="M48 75V62h4v13zm10 0V60h4v15zm10 0V62h4v13z"/>
              <path fill="#8996ab" d="M96 78V56h15v22z"/><path fill="currentColor" d="M105 58l-7 10h5l-2 8 8-11h-5z"/>
            </svg>
            <div><small>Production</small><b class="pw-hot" data-output></b><small data-burn></small></div>
          </div>
          <div class="pw-line"><b>Generators</b><b data-count></b></div>
          <div class="pw-line">
            <div><b>Stokers</b><small data-free></small></div>
            <div class="pw-steps"><button type="button" data-minus aria-label="Release one stoker">−</button>
              <output data-staff></output><button type="button" data-plus aria-label="Assign one stoker">+</button></div>
          </div>
          <small data-tip></small>
          <button type="button" data-buy></button>
        </div>
        <div class="pw-panel">
          <div class="pw-line"><h2>Power allocation</h2><small data-used></small></div>
          <div class="pw-meter" aria-hidden="true">${loads.map((_,i)=>`<i data-load="${i}"></i>`).join('')}</div>
          <div class="pw-loads">${loads.map((name,i)=>`<div class="pw-line"><b><i data-load="${i}"></i>${name}</b><span data-rate></span></div>`).join('')}</div>
          <label><span class="pw-line"><b>Lab share</b><b data-share></b></span>
            <input aria-label="Lab share" type="range" min="0" max="100" step="5">
            <small>Labs draw up to this share. Drills get the remaining power first, then houses.</small>
          </label>
        </div>
      </div>`;
    root.appendChild(view);
    const el = key => view.querySelector('[data-' + key + ']');
    const set = (key, value) => { el(key).textContent = value; };
    const slider = view.querySelector('input');
    const bars = view.querySelectorAll('.pw-meter i');
    const rates = view.querySelectorAll('[data-rate]');
    const fmt = new Intl.NumberFormat('en', {maximumFractionDigits:2}).format;
    const price = () => Math.ceil(15 * 1.15 ** Math.max(0, state.generators - 1));
    const events = new AbortController();
    const listen = (node, type, fn) => node.addEventListener(type, fn, {signal:events.signal});
    listen(el('buy'), 'click', () => {
      const cost = price();
      if (state.coal >= cost) update({coal:state.coal - cost, generators:state.generators + 1});
    });
    listen(el('plus'), 'click', () => {
      if (state.freeWorkers > 0 && state.stokers < state.generators) update({stokers:state.stokers + 1});
    });
    listen(el('minus'), 'click', () => {
      if (state.stokers > 0) update({stokers:state.stokers - 1});
    });
    listen(slider, 'input', () => update({labShare:Number(slider.value)}));

    function refresh() {
      const {generators, stokers, freeWorkers, coal, powerProduced:p, powerUsed:used, burnRate, labShare} = state;
      view.dataset.live = String(p > 0);
      set('status', !stokers ? 'Idle' : !p ? 'No fuel' : burnRate < stokers ? 'Low fuel' : 'Running');
      set('output', fmt(p) + ' power/s');
      set('burn', 'Burning ' + fmt(burnRate) + ' coal/s');
      set('count', fmt(generators));
      set('staff', stokers + ' / ' + generators);
      set('free', fmt(freeWorkers) + ' idle');
      set('tip', !generators ? 'Buy a generator to start producing power.' :
        stokers && burnRate < stokers ? 'Mine more coal to keep all staffed generators running.' :
        stokers < generators && !freeWorkers ? 'Free a worker to staff another generator.' :
        'Each generator needs one stoker and burns 1 coal per second.');
      el('minus').disabled = stokers <= 0;
      el('plus').disabled = freeWorkers <= 0 || stokers >= generators;
      set('buy', 'Buy generator · ' + fmt(price()) + ' coal');
      el('buy').disabled = coal < price();
      slider.value = labShare;
      slider.setAttribute('aria-valuetext', labShare + '%');
      set('share', labShare + '%');
      set('used', fmt(used) + ' of ' + fmt(p) + ' power/s used');
      const labs = Math.min(used, p * labShare / 100, state.researchers * 2);
      const drills = Math.min(state.miners, used - labs);
      const houses = Math.max(0, used - labs - drills);
      const flow = [labs, drills, houses, Math.max(0, p - used)];
      flow.forEach((value,i) => {
        bars[i].style.width = (p ? value / p * 100 : 0) + '%';
        rates[i].textContent = fmt(value) + ' power/s';
      });
    }
    refresh();
    return {refresh, destroy() { events.abort(); view.remove(); }};
  };
})();
