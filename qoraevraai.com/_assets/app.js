const $ = id => document.getElementById(id);
$('menu').onclick = () => $('menu').setAttribute('aria-expanded', $('links').classList.toggle('show'));
$('links').onclick = () => { if ($('links').classList.contains('show')) $('menu').click(); };

// Each route lists source, reflection points and receiver, followed by flipped mirrors and blocks.
const layouts = [
  [[[1,6],[5,6],[5,2],[11,2],[11,5],[15,5]], [3], [[2,3],[8,5],[8,6],[14,2]]],
  [[[1,2],[4,2],[4,5],[9,5],[9,3],[15,3]], [1,3], [[6,2],[12,6],[2,6]]],
  [[[1,5],[3,5],[3,2],[12,2],[12,6],[7,6],[7,4],[15,4]], [2,4], [[5,4],[9,3],[14,6]]],
  [[[1,3],[5,3],[5,6],[12,6],[12,2],[8,2],[8,4],[15,4]], [1,3,5], [[3,5],[10,3],[14,2]]],
  [[[1,6],[8,6],[8,2],[3,2],[3,4],[13,4],[13,1],[15,1]], [0,2,4], [[6,3],[11,5],[15,6]]],
  [[[1,2],[6,2],[6,5],[3,5],[3,7],[11,7],[11,3],[15,3]], [1,2,4,5], [[2,4],[8,3],[13,6]]],
  [[[1,4],[4,4],[4,1],[10,1],[10,6],[6,6],[6,3],[13,3],[13,5],[15,5]], [0,2,4,7], [[2,2],[8,5],[12,7]]],
  [[[1,1],[8,1],[8,5],[3,5],[3,3],[12,3],[12,7],[6,7],[6,4],[15,4]], [1,3,4,6,7], [[4,2],[10,6],[14,1]]],
  [[[1,6],[5,6],[5,2],[13,2],[13,5],[9,5],[9,1],[3,1],[3,4],[11,4],[11,7],[15,7]], [0,2,3,5,7,9], [[7,3],[7,6],[15,3]]]
];
const equal = (a,b) => a[0]===b[0] && a[1]===b[1];
function trace(route, flipped, blocks) {
  let [x,y]=route[0], dx=1,dy=0;
  const path=[[x,y]], seen=new Set(), hits=[];
  while(x>0 && x<16 && y>0 && y<8){
    const key=[x,y,dx,dy].join();
    if(seen.has(key)) break;
    seen.add(key);
    x+=dx; y+=dy;
    const point=[x,y];
    if(equal(point,route.at(-1))) return {path:[...path,point],won:true,hits};
    if(blocks.some(b=>equal(point,b))) break;
    const m=route.findIndex(p=>equal(p,point));
    if(m>0){
      hits.push(m-1);
      path.push(point);
      const sign=slope(route,m,flipped);
      [dx,dy]=[dy*sign,dx*sign];
    }
  }
  return {path:[...path,[x,y]],won:false,hits};
}
function slope(route,m,flipped){
  const [a,b]=route[m-1], [c,d]=route[m+1];
  return Math.sign((c-a)*(d-b))*(flipped.has(m-1)?-1:1);
}

if($('game')){
  const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
  const cards=[...document.querySelectorAll('.card')], filters=[...document.querySelectorAll('.filters button')];
  const format=n=>String(n).padStart(2,'0');
  const initial=$('message').innerHTML;
  let level,route,blocks,flipped,history,beam,buttons;
  function load(n){
    level=n;
    route=layouts[n][0]; blocks=layouts[n][2];
    flipped=new Set(layouts[n][1]); history=[];
    $('level').textContent=format(n+1);
    filters.forEach((f,j)=>f.setAttribute('aria-pressed',j===Math.floor(n/3)));
    cards.forEach((card,j)=>{
      card.hidden=Math.floor(j/3)!==Math.floor(n/3);
      card.setAttribute('aria-current',j===n);
    });
    buttons=route.slice(1,-1).map((_,j)=>{
      const b=document.createElement('button');
      b.onclick=()=>{history.push(j);turn(j)};
      return b;
    });
    $('mirrors').replaceChildren(...buttons);
    update();
  }
  function turn(j){
    if(!flipped.delete(j)) flipped.add(j);
    update();
  }
  function update(){
    beam=trace(route,flipped,blocks);
    $('moves').textContent=format(history.length);
    $('undo').disabled=!history.length;
    $('hint').disabled=beam.won;
    $('mirrors').inert=beam.won;
    $('win').hidden=!beam.won;
    $('message').innerHTML=initial;
    buttons.forEach(b=>b.classList.remove('lit'));
    if(beam.won){
      const result='Level '+format(level+1)+' solved in '+history.length+(history.length===1?' move':' moves');
      $('win').querySelector('p').textContent=result;
      $('message').textContent=result;
      $('next').textContent=level===8?'Play again ↻':'Next level →';
      $('next').focus({preventScroll:true});
    }
    draw();
  }
  $('next').onclick=()=>load((level+1)%9);
  $('reset').onclick=()=>load(level);
  $('undo').onclick=()=>turn(history.pop());
  $('hint').onclick=()=>{
    const j=beam.hits.find(k=>flipped.has(k));
    buttons[j].classList.add('lit');
    $('message').textContent='Turn the highlighted mirror to redirect the beam.';
    buttons[j].focus({preventScroll:true});
  };
  filters.forEach((f,j)=>f.onclick=()=>select(j*3));
  cards.forEach((card,j)=>card.onclick=()=>select(j));
  function select(n){load(n);$('game').scrollIntoView()}
  $('help').onclick=()=>$('game').querySelector('dialog').showModal();
  $('close').onclick=()=>$('game').querySelector('dialog').close();
  $('full').onclick=()=>{
    const expanded=$('game').classList.toggle('expanded');
    document.body.style.overflow=expanded?'hidden':'';
    $('full').setAttribute('aria-pressed',expanded);
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !$('close').closest('dialog').open && $('game').classList.contains('expanded')) $('full').click();
  });

  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,3);
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
    const vertical=h>w, sx=w/(vertical?7:15),sy=h/(vertical?15:7);
    const pos=([x,y])=>vertical?[(7.5-y)*sx,(x-.5)*sy]:[(x-.5)*sx,(y-.5)*sy];
    const r=Math.min(sx,sy)*.36;
    const cyan='#53ecff', gold='#ffc24a';
    function line(points,color,width,glow=0){
      ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor=color;ctx.shadowBlur=glow*dpr;ctx.stroke();ctx.shadowBlur=0;
    }
    function circle(radius,fill,stroke,width=1){
      ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
    }
    function box(x,y,a,b,corner,fill){
      ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,a,b,corner);ctx.fill();
    }
    for(let x=0;x<=w+.1;x+=sx)line([[x,0],[x,h]],'#26385388',1);
    for(let y=0;y<=h+.1;y+=sy)line([[0,y],[w,y]],'#26385388',1);
    for(let x=sx;x<w;x+=sx)for(let y=sy;y<h;y+=sy){
      ctx.fillStyle='#455a75';ctx.fillRect(x-1.3,y-1.3,2.6,2.6);
    }
    ctx.lineJoin='round';ctx.lineCap='round';
    const points=beam.path.map(pos);
    line(points,'#00cfff55',r*.48,22);
    line(points,'#00dcff',r*.21,11);
    line(points,'#d7ffff',r*.085);
    blocks.forEach(p=>{
      ctx.save();ctx.translate(...pos(p));
      box(-r,-r,r*2,r*2,r*.23,'#46546a');
      box(-r+1,-r+2,2*r-2,2*r-3,r*.2,'#243146');
      for(let j=-1;j<2;j++)line([[(-.35+j*.25)*r,(.35+j*.25)*r],[(.35+j*.25)*r,(-.35+j*.25)*r]],'#3c4b60',2);
      ctx.restore();
    });
    buttons.forEach((button,j)=>{
      const [x,y]=pos(route[j+1]), sign=slope(route,j+1,flipped)*(vertical?-1:1);
      const size=Math.max(32,r*2.35);
      Object.assign(button.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
      button.setAttribute('aria-label','Rotate mirror '+(j+1)+', '+(sign>0?'descending':'ascending')+', '+(beam.hits.includes(j)?'lit':'unlit'));
      ctx.save();ctx.translate(x,y);
      circle(r*1.1,'#192c46aa','#54718c',1);
      circle(r*.86,'#101c3077','#38516c');
      ctx.rotate(sign*Math.PI/4);
      box(-r*1.17,-r*.19,r*2.34,r*.43,r*.13,'#738eae');
      box(-r*1.17,-r*.19,r*2.34,r*.29,r*.13,'#f1f8ff');
      line([[-r,0],[r,0]],'#bbebff',2,9);
      ctx.restore();
    });
    [route[0],route.at(-1)].forEach((p,j)=>{
      ctx.save();ctx.translate(...pos(p));if(vertical)ctx.rotate(Math.PI/2);
      const color=j?gold:cyan;
      const halo=ctx.createRadialGradient(0,0,0,0,0,r*2.3);
      halo.addColorStop(0,color+'70');halo.addColorStop(1,color+'00');
      circle(r*2.3,halo);
      circle(r,'#101a2b',color,2);
      if(j){
        circle(r*.68,beam.won?gold:'#463627',gold,2);
        circle(r*.31,gold);
      }else{
        box(r*.6,-r*.25,r*.65,r*.5,r*.1,cyan);
        circle(r*.71,'#16475e',cyan);
        ctx.beginPath();ctx.moveTo(-r*.21,-r*.39);ctx.lineTo(r*.41,0);ctx.lineTo(-r*.21,r*.39);ctx.fillStyle=cyan;ctx.fill();
      }
      ctx.restore();
    });
  }
  const now=new Date();
  load(new URLSearchParams(location.search).has('daily')?Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000%9:0);
  new ResizeObserver(draw).observe(canvas);
}
