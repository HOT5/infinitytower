(() => {
  // A fixed cross-section with a separate coal load that rises as the cart fills.
  function shaft() {
    let seed = 41;
    const random = n => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n);
    let stone = '';
    for (let y = -8; y < 180; y += 14) {
      for (let x = -random(32); x < 400;) {
        const w = 17 + random(30);
        const shade = ['#353440','#292b36','#393844','#30303c','#242632'][random(5)];
        stone += `<path fill="${shade}" d="M${x} ${y+4}l4 -4h${w-9}l4 4v6l-4 3h-${w-9}l-4 -3z"/>`;
        x += w;
      }
    }
    const beam = x => `<g transform="translate(${x} 0)">
      <path fill="#422e27" d="M0 22h19v129H0z"/><path fill="#946041" d="M3 22h12v125H3z"/>
      <path stroke="#633e30" stroke-width="2" d="M7 29v63m4 -19v55"/>
      <path fill="#494954" d="M0 52h19v9H0zM0 130h19v18H0z"/><path fill="#b3a28c" d="M7 54h4v4H7zM7 134h4v4H7z"/></g>`;
    return `<svg viewBox="0 0 400 180" role="img" aria-label="Coal cart on rails beneath timber supports and a hanging lamp">
      <defs><radialGradient id="it-shaft-light"><stop stop-color="#ffbb48" stop-opacity=".63"/><stop offset="1" stop-color="#ff9832" stop-opacity="0"/></radialGradient></defs>
      <rect width="400" height="180" fill="#171822"/>${stone}
      <path fill="#10111b" d="M83 148V69l51-41h129l52 41v79z"/>
      <path fill="#24222a" d="M123 148V84l31-31h92l31 31v64h-13V87l-22-22h-84l-22 22v61z"/>
      <path stroke="#49352d" stroke-width="9" d="M153 144V92l20-15h54l20 15v52"/>
      <path stroke="#855338" stroke-width="12" d="M75 78l53-53m197 53l-53-53"/>
      ${beam(64)}${beam(317)}
      <path stroke="#593729" stroke-width="19" d="M49 21h302"/><path stroke="#ad7448" stroke-width="4" d="M49 14h302"/>
      <path stroke="#090c14" stroke-width="3" fill="none" d="M0 13Q44 48 78 21Q160 48 218 23T327 24L400 8M116 30v22"/>
      <circle cx="116" cy="59" r="77" fill="url(#it-shaft-light)"/>
      <path fill="#452f28" d="M107 48h18v23h-18z"/><path fill="#ffb845" d="M109 52h14v15h-14z"/><path fill="#fff6b8" d="M112 54h8v11h-8z"/>
      <path fill="#191922" d="M0 126l32 12 38-5 46 12h160l49-10 33-27 42-10v82H0z"/>
      ${Array.from({length:42},(_,i) => {
        const x = i%2 ? random(56)-12 : 342+random(58);
        const y = 81+random(66);
        return `<g transform="translate(${x} ${y})"><path fill="#0c0f19" d="M0 6l8-6h10l6 10-6 7H4z"/><path fill="#485063" d="M1 6l7-6h10l-6 4z"/><path fill="#242938" d="M12 5l6-4 5 9-9 3z"/></g>`;
      }).join('')}
      <path stroke="#624333" stroke-width="9" d="M27 180l16-34m31 34 14-34m35 34 10-34m40 34 4-34m50 34-4-34m54 34-10-34m59 34-14-34m61 34-16-34"/>
      <path stroke="#494d5d" stroke-width="7" d="M0 149h400M0 169h400"/><path stroke="#9393a0" stroke-width="2" d="M0 146h400M0 166h400"/>
      <g data-load><path fill="#090b13" stroke="#42485a" stroke-width="2" d="M155 103l9-15 14-3 10-10 12 2 9-9 16 6 6 9 10 2 8 18z"/>
      <path fill="#414961" d="M166 90l12-4 6 7-11-3-7 6zm22-12 11 1-7 4-9 2zm15 0 7-8 12 5-10-1zm18 9 9-3 8 4-10-1-3 6z"/></g>
      <path fill="#474959" stroke="#090c13" stroke-width="3" d="M150 98h102l-12 36h-78z"/>
      <path stroke="#737785" stroke-width="5" d="M151 99h99m-76 2 6 31m48-31-6 31"/>
      <path stroke="#ffb845" stroke-width="4" d="M146 96h110"/>
      ${[177,225].map(x => `<circle cx="${x}" cy="137" r="10" fill="#171a24" stroke="#747786" stroke-width="3"/><circle cx="${x}" cy="137" r="3" fill="#b5ac9f"/>`).join('')}
    </svg>`;
  }

  (window.ITViews ||= {}).mine = ({root, state, update}) => {
    root.innerHTML = `
      <style>
      .itMine{container-type:inline-size;color:#f2eee6;font:500 14px "Space Grotesk",system-ui,sans-serif;font-variant-numeric:tabular-nums}
      .itMine *{box-sizing:border-box}
      .itMine .miLayout{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(290px,1fr);gap:14px}
      .itMine article{min-width:0;background:#181c25;border:1px solid #2c3443;border-radius:11px;padding:clamp(12px,2cqw,20px);display:flex;flex-direction:column;gap:15px}
      .itMine h2,.itMine strong{margin:0;font:400 23px Excalifont,sans-serif}
      .itMine .miLine{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
      .itMine small{display:block;color:#a3afc3;font-size:13px;line-height:1.55}
      .itMine b{font-size:17px;overflow-wrap:anywhere}
      .itMine .miGreen{color:#73d4a0}
      .itMine svg{display:block;width:100%;border-radius:8px;background:#10131a;overflow:hidden}
      .itMine button{font:600 14px "Space Grotesk",system-ui,sans-serif;background:#30291f;border:1px solid #675036;color:#ffb845;border-radius:8px;min-height:44px;padding:8px 13px;cursor:pointer;touch-action:manipulation;overflow-wrap:anywhere}
      .itMine button:focus-visible{outline:2px solid #8ebeff;outline-offset:3px}
      .itMine button:enabled:hover{filter:brightness(1.17)}
      .itMine button:enabled:active{transform:scale(.98)}
      .itMine [data-action=mine]{background:linear-gradient(110deg,#ffbf45,#f3943c);color:#17131a;min-height:60px;border:none;display:flex;align-items:center;justify-content:center;gap:14px}
      .itMine [data-action=transfer]{background:#20352e;color:#73d4a0;border-color:#39634e}
      .itMine button:disabled{background:#1f2530;color:#929db0;border-color:#2c3443;cursor:default}
      .itMine .miRule{border-top:1px solid #2c3443;padding-top:15px}
      .itMine .miCrew{display:flex;gap:12px;align-items:center}
      .itMine .miCrew button{width:44px;font-size:20px;padding:0}
      .itMine .miNote{margin-top:auto;background:#1e242f;border-radius:8px;padding:12px;line-height:1.5}
      @container(max-width:680px){.itMine .miLayout{grid-template-columns:minmax(0,1fr)}}
      @container(max-width:360px){.itMine [data-action=transfer]{width:100%}.itMine article{gap:11px}}
      </style>
      <div class="itMine"><div class="miLayout">
        <article>
          <div class="miLine"><h2>Mine shaft</h2><small>01 · Coal seam</small></div>
          ${shaft()}
          <button type="button" data-action="mine"><strong>⚒ Mine</strong> +1 coal to cart</button>
          <div class="miLine miRule"><div><small>Cart haul</small><b class="miGreen" data-value="haul"></b></div>
          <button type="button" data-action="transfer">Transfer all to stockpile ↑</button></div>
        </article>
        <article>
          <div class="miLine"><h2>Drill crew</h2><b class="miGreen" data-value="rate"></b></div>
          <div class="miRule"><b data-value="drills"></b><small>Each drill needs 1 miner and 1 power/s.</small></div>
          <button type="button" data-action="buy"></button>
          <div class="miLine miRule"><div><b>Miners</b><small data-value="free"></small></div>
            <div class="miCrew"><button type="button" data-action="remove" aria-label="Remove miner">−</button>
            <output data-value="miners" aria-label="Assigned miners"></output>
            <button type="button" data-action="assign" aria-label="Assign miner">+</button></div>
          </div>
          <div class="miLine miRule"><small>Power needed</small><b data-value="power"></b></div>
          <div class="miNote" data-value="hint"></div>
        </article>
      </div></div>`;

    const actions = Object.fromEntries([...root.querySelectorAll('[data-action]')].map(el => [el.dataset.action, el]));
    const values = Object.fromEntries([...root.querySelectorAll('[data-value]')].map(el => [el.dataset.value, el]));
    const load = root.querySelector('[data-load]');
    const price = () => Math.ceil(10 * 1.15 ** state.drills);
    const fmt = new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format;
    function refresh() {
      const {miners, drills, coal, haul, freeWorkers, coalRate} = state;
      const cost = price();
      actions.buy.disabled = coal < cost;
      actions.buy.textContent = `Buy drill · ${fmt(cost)} coal`;
      actions.transfer.disabled = haul <= 0;
      actions.assign.disabled = miners >= drills || freeWorkers < 1;
      actions.remove.disabled = miners <= 0;
      values.haul.textContent = fmt(haul) + ' coal';
      values.rate.textContent = fmt(coalRate) + ' coal/s';
      values.drills.textContent = fmt(drills) + (drills === 1 ? ' drill' : ' drills');
      values.miners.textContent = miners + ' / ' + drills;
      values.free.textContent = fmt(freeWorkers) + ' available';
      values.power.textContent = fmt(miners) + ' /s';
      values.hint.textContent = !drills ? (coal < cost ? 'Mine coal and transfer it to your stockpile to buy a drill.' : 'Buy a drill to automate mining.')
        : !miners ? (freeWorkers ? 'Assign a miner to operate a drill.' : 'Free up a worker to operate a drill.')
        : coalRate <= 0 ? 'Check generator fuel, stokers and the power allocated to labs.'
        : miners < drills && freeWorkers ? 'Assign another miner to run an idle drill.' : 'Your drill crew is mining coal.';
      load.setAttribute('visibility', haul > 0 ? 'visible' : 'hidden');
      load.setAttribute('transform', `translate(0 ${Math.max(0,21-haul*2)})`);
    }
    function click(event) {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const {coal, haul, drills, miners, freeWorkers} = state;
      if (button === actions.mine) update({haul: haul + 1});
      if (button === actions.transfer && haul > 0) update({coal: coal + haul, haul: 0});
      if (button === actions.buy && coal >= price()) update({coal: coal - price(), drills: drills + 1});
      if (button === actions.assign && miners < drills && freeWorkers >= 1) update({miners: miners + 1});
      if (button === actions.remove && miners > 0) update({miners: miners - 1});
    }
    root.addEventListener('click', click);
    refresh();
    return {refresh, destroy() { root.removeEventListener('click', click); root.replaceChildren(); }};
  };
})();
