(() => {
  const scene=document.querySelector('.scene');
  const plot=scene.querySelector('.study-plot');
  const steps=[...document.querySelectorAll('[data-stage]')];
  const count=document.getElementById('scene-count');
  const replay=document.getElementById('replay');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const arrows=[...scene.querySelectorAll('[data-move]')];
  const experiment=document.getElementById('experiment');
  const effect=document.getElementById('effect');
  const description=plot.getAttribute('aria-label');
  const example=experiment.querySelector('input:checked');
  function display(choice) {
    const value=choice.value;
    for (const group of plot.querySelectorAll('[data-example]')) {
      group.setAttribute('visibility',group.dataset.example===value?'visible':'hidden');
    }
    for (const sample of plot.querySelectorAll('[data-fold]')) {
      const validation=sample.dataset.fold===value;
      const point=sample.querySelector('circle');
      point.setAttribute('r',validation?5.1:3.5);
      point.setAttribute('fill',validation?'var(--rust)':'var(--accent)');
    }
    for (const band of plot.querySelectorAll('[data-band]')) {
      band.toggleAttribute('data-active',band.dataset.band===value);
    }
    effect.textContent=choice.dataset.description;
    plot.setAttribute('aria-label',choice===example?description:effect.textContent);
  }
  function reset() {
    example.checked=true;
    display(example);
  }
  experiment.hidden=false;
  experiment.addEventListener('change',e=>{stop();display(e.target);});
  reset();
  let current=0,timer,frame;
  const stacked=()=>getComputedStyle(scene.parentElement).display==='block';
  function set(n) {
    current=Math.max(1,Math.min(steps.length,n));
    if (current<steps.length && !example.checked) reset();
    plot.dataset.step=String(current);
    steps.forEach((step,i)=>step.toggleAttribute('data-current',i+1===current));
    count.textContent=current+' / '+steps.length;
    arrows[0].disabled=current===1;
    arrows[1].disabled=current===steps.length;
  }
  function stop() {
    clearInterval(timer);
    timer=undefined;
    replay.lastChild.nodeValue='重播';
  }
  function go(n) {
    set(n);
    const target=steps[current-1];
    const offset=stacked() ? scene.offsetHeight+76 : Math.max(94,(innerHeight-target.offsetHeight)*.5);
    scrollTo({top:target.getBoundingClientRect().top+scrollY-offset,behavior:'instant'});
  }
  function sync() {
    frame=null;
    if (timer) return;
    const edge=stacked() ? scene.getBoundingClientRect().bottom+110 : innerHeight*.54;
    let n=1;
    for (const [i,step] of steps.entries()) if (step.getBoundingClientRect().top<=edge) n=i+1;
    if (current!==n) set(n);
  }
  // Fragment navigation should align the text below this diagram at its actual rendered height.
  const measure=()=>scene.parentElement.style.setProperty('--scene-height',scene.offsetHeight+'px');
  measure();
  new ResizeObserver(measure).observe(scene);
  arrows.forEach(b=>b.addEventListener('click',()=>{stop();go(current+Number(b.dataset.move));}));
  replay.addEventListener('click',()=>{
    if (timer) {stop();return;}
    reset();
    go(1);
    if (reduced.matches) return;
    replay.lastChild.nodeValue='暂停';
    timer=setInterval(()=>{
      go(current+1);
      if (current===steps.length) stop();
    },3700);
  });
  // A tap or Enter on Pause must reach its click handler with the timer still running.
  for (const event of ['wheel','touchstart','keydown','pagehide']) {
    addEventListener(event,e=>{
      if ((e.type==='touchstart'||e.type==='keydown') && replay.contains(e.target)) return;
      stop();
    },{passive:true});
  }
  addEventListener('scroll',()=>{if(!frame) frame=requestAnimationFrame(sync);},{passive:true});
  addEventListener('resize',sync);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  reduced.addEventListener('change',stop);
  sync();
})();
