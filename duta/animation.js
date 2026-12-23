// A time-addressable SVG, shared by the page and the offline video render.
const DutaMotion = (() => {
  const duration = 20;
  const chapters = [
    { label: 'Discover', start: 0, still: 4 },
    { label: 'Transfer', start: 4.6, still: 7.8 },
    { label: 'Reuse', start: 8.4, still: 13.6 },
    { label: 'Results', start: 14.4, still: 18 }
  ];
  const ink = '#162e48', soft = '#49617a', blue = '#2d61a4', pale = '#e2edfb';
  const teal = '#00776d', mint = '#d5f1e9', paper = '#f7fafc', rule = '#c9d8e2';
  const sans = "IBM Plex Sans, Helvetica Neue, Helvetica, sans-serif";
  const serif = "Georgia, Times New Roman, serif";
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, x) => a + (b - a) * x;
  const ease = x => x * x * (3 - 2 * x);
  const tween = (t, start, length) => ease(clamp((t - start) / length));
  const join = parts => parts.join('');
  const group = (svg, opacity = 1, transform = '') => opacity <= 0 ? '' :
    '<g opacity="' + opacity + '" transform="' + transform + '">' + svg + '</g>';
  const at = (x, y, scale = 1) => 'translate(' + x + ' ' + y + ') scale(' + scale + ')';
  const circle = (x,y,r,fill,stroke = 'none',w = 0) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const box = (x,y,w,h,r,fill,stroke = 'none',sw = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const path = (d,stroke,w = 3,extra = '') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const line = (x,y,a,b,color,w = 3,p = 1) =>
    path(`M${x} ${y}L${mix(x,a,p)} ${mix(y,b,p)}`,color,w);
  const text = (x,y,s,size,color = ink,weight = 400,anchor = 'middle',italic = false) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${italic ? serif : sans}" font-size="${size}" font-weight="${weight}" fill="${color}" font-style="${italic ? 'italic' : 'normal'}">${s}</text>`;
  const arrow = (x,y,angle,color) => group(path('M-12 -10L0 0L-12 10',color,4),1,at(x,y)+' rotate('+angle+')');
  const token = (x,y,r) => group(circle(0,0,32,teal,'white',2.5) +
    text(-1,14,'T',41,'white',600,'middle',true),1,at(x,y,r/32));
  const pulse = (x,y,r,f) => group(circle(x,y,r*(1+0.8*f),'none',teal,3),0.48*(1-f));

  // RPN from Table 6, row 12, and the checked Astra proof for Extreme Hard Q063.
  // A T is an invocation of L01, not an extra proof step after an inference.
  const discovery = '1 2 1 M 2 M M';
  const example = '1 1 2 M M 1 M 2 2 M M 1 1 M 2 2 M M T M M 2 T M M 1 1 M T 2 M M T M M 1 T M T M T M M 1 1 T M M T M M';
  function parseProof(rpn) {
    const stack = [], nodes = [];
    let leaf = 0;
    for (const kind of rpn.split(' ')) {
      const n = { kind, inputs: [], id: nodes.length };
      if (kind === 'M') {
        n.inputs = stack.splice(-2);
        n.column = (n.inputs[0].column + n.inputs[1].column) / 2;
      } else {
        n.column = leaf++;
      }
      stack.push(n);
      nodes.push(n);
    }
    if (stack.length !== 1) throw Error('Incomplete proof');
    function place(n, depth) {
      n.x = 69 + n.column * 39.4;
      n.y = 544 - depth * 41;
      n.inputs.forEach(child => place(child, depth + 1));
    }
    place(stack[0], 0);
    return nodes;
  }
  const seven = parseProof(discovery);
  const points = [[112,339],[222,206],[365,206],[294,303],[449,303],[372,394],[270,478]];
  seven.forEach((node,i) => { [node.x, node.y] = points[i]; });
  const proof = parseProof(example);
  const repeated = proof.filter(n => n.kind === 'T');

  function tree(t) {
    const collapse = tween(t,4.7,0.93);
    const starts = [-1,-1,0.06,0.69,0.93,1.39,2.1];
    const shapes = seven.map((node,i) => {
      if (i === 6) return '';
      const p = tween(t,starts[i],0.38);
      const axiom = node.kind !== 'M';
      const shape = axiom ?
        box(-45,-28,90,56,14,pale,blue,2.6) + text(0,9,'Ax' + node.kind,27,blue,600) :
        circle(0,0,28,'white',blue,2.7) + text(0,7,'MP',20,blue,600);
      return group(shape, p, at(node.x,node.y,0.72 + 0.28*p));
    });
    const edges = seven.map((node,i) => {
      const p = tween(t,starts[i] - 0.26,0.42);
      if (!p) return '';
      return join(node.inputs.map(from => line(from.x,from.y,node.x,node.y,blue,3.4,p)));
    });
    return group(join(edges)+join(shapes), 1-collapse,
      at(270,478 - 123*collapse,1-collapse)+' translate(-270 -478)');
  }

  function transitivity(t) {
    const step = (a,b,x) => {
      const p = tween(t,x,0.48);
      const end = mix(a,b,p);
      return group(line(a,287,end,287,blue,4)+arrow(end,287,0,blue),p);
    };
    const p = tween(t,2.15,0.8);
    const arc = path('M656 336C712 466 948 466 1004 336',teal,5,
      'stroke-dasharray="440" stroke-dashoffset="'+(440*(1-p))+'"');
    return group(
      line(560,192,560,502,rule,2) +
      text(644,310,'A',75,ink,400,'middle',true) +
      group(text(830,310,'B',75,ink,400,'middle',true),tween(t,0.46,0.36)) +
      group(text(1016,310,'C',75,ink,400,'middle',true),tween(t,1.26,0.36)) +
      step(692,776,0.24) + step(884,962,1.04) +
      arc + group(arrow(1004,336,-65,teal),tween(t,2.76,0.19)) +
      group(token(830,434,32),tween(t,2.58,0.36)) +
      text(270,569,'A seven-step proof',31,ink,600) +
      text(830,569,'Transitivity',31,teal,600), 1-tween(t,4.25,0.42));
  }

  function transfer(t) {
    const appear = tween(t,5.16,0.48);
    const move = tween(t,5.75,1.65);
    const x = mix(281,772,move), y = mix(355,332,move) - 68*Math.sin(move*Math.PI);
    const prompt = box(730,208,312,245,14,'#e6edf4',rule,2) +
      box(720,198,312,245,14,'#eff4f8',rule,2) +
      box(710,188,312,245,14,'white','#a8bfd3',2) +
      text(741,235,'Prompt',26,soft,600,'start') +
      line(741,260,967,260,rule,7)+line(741,279,912,279,rule,7) +
      box(733,297,264,70,10,mint) +
      group(text(886,340,'Transitivity',25,teal,600),tween(t,6.6,0.55)) +
      line(741,389,965,389,rule,7)+line(741,408,860,408,rule,7);
    const library = box(94,208,332,245,14,'#e6edf4',rule,2) +
      box(84,198,332,245,14,'#eff4f8',rule,2) +
      box(74,188,332,245,14,'white','#a8bfd3',2) +
      text(96,225,'Lemma library',26,soft,600,'start') +
      join(Array.from({length:16},(_,i) => {
        if (i === 10) return '';
        const a = 121 + i%4*80, b = 257 + Math.floor(i/4)*49;
        const top = (i%3 - 1)*5;
        return group(box(-30,-18,60,36,7,pale) +
          path('M-14 -8L'+top+' 8L14 -8','#6a90c2',2) +
          circle(-14,-8,4,blue) + circle(14,-8,4,blue) +
          circle(top,8,4.5,'white',blue,2),1,at(a,b));
      }));
    return group(
      library + prompt + line(458,332,675,332,teal,3.6) + arrow(675,332,0,teal) +
      text(260,530,'DUTA',33,ink,600) + text(863,530,'GPT-6 Astra',33,ink,600) +
      text(260,567,'Discovers lemmas',24,soft) + text(863,567,'Receives them as input',24,soft),
      appear * (1-tween(t,8.02,0.46))) +
      group(token(281,355,25),tween(t,5.61,0.25)*(1-tween(t,8.02,0.46))) +
      group(token(x,y,mix(25,32,move) + Math.sin(Math.PI*move)*8),t>=5.6 && t<8 ? 1 : 0);
  }

  function checkmark(x,y,p) {
    return group(circle(0,0,23,teal)+path('M-11 0L-3 8L12 -9','white',4.5),p,at(x,y,0.6+0.4*p));
  }
  function reuse(t) {
    const reveal = tween(t,8.46,0.56);
    const finish = tween(t,12.33,0.48);
    const arrive = tween(t,8,0.96);
    const tx = mix(772,762,arrive), ty = mix(332,216,arrive);
    const time = i => 9.04 + 3.08*i/50;
    let count = 0;
    const edges = [], vertices = [], flying = [];
    for (const n of proof) {
      const {x,y,id,kind} = n;
      const p = tween(t,time(id),0.19);
      for (const child of n.inputs) {
        edges.push(line(child.x,child.y,x,y,'#dbe5ed',2.6));
        if (p > 0) edges.push(line(child.x,child.y,x,y,child.kind === 'T' ? teal : blue,3.3,p));
      }
      vertices.push(circle(x,y,6,'#dfebf3'));
      if (kind === 'T') {
        const f = tween(t,time(id)-0.48,0.57);
        if (f === 1) count++;
        if (f > 0 && f < 1) {
          const bend = x > tx ? 38 : -18;
          flying.push(token(mix(tx,x,f),mix(ty,y,f)+bend*Math.sin(Math.PI*f),18+6*(1-f)));
        }
        vertices.push(group(token(x,y,18),tween(t,time(id)-0.05,0.14)));
        vertices.push(group(pulse(x,y,19,tween(t,time(id)+0.06,0.4)),p));
      } else if (id === proof.length-1) {
        vertices.push(checkmark(x,y,finish));
      } else {
        const axiom = kind !== 'M';
        vertices.push(group(circle(x,y,axiom ? 9 : 8.2,axiom ? blue : 'white',axiom ? 'white' : blue,axiom ? 1.5 : 3),p));
      }
    }
    const label = text(810,228,'× '+count,39,teal,600,'start') +
      text(895,226,'in this proof',28,soft,500,'start');
    const verified = checkmark(105,502,finish) +
      text(146,513,'Proof verified',33,teal,600,'start') +
      text(146,552,proof.length+' steps, including '+repeated.length+' lemma calls',24,soft,400,'start');
    return group(join(edges)+join(vertices)+label+group(verified,finish),reveal) +
      join(flying) + token(tx,ty,32);
  }

  function grid(x,score,withLemmas,t) {
    const fill = withLemmas ? teal : blue;
    const start = withLemmas ? 15.52 : 14.78;
    const p = tween(t,start,1.06);
    let dots = '';
    for (let i=0;i<100;i++) {
      const cx = x+(i%10-4.5)*18, cy = 242+Math.floor(i/10)*18;
      dots += circle(cx,cy,7,'#dee7ed');
      if (i<score) {
        const a = clamp((p*1.16-i/score)*6.5);
        if (a>0) dots += circle(cx,cy,7*a,fill);
      }
    }
    return dots + text(x,459,withLemmas ? 'DUTA lemmas' : 'No lemmas',25,soft,500) +
      group(text(x,533,score+'%',57,fill,600),tween(t,start+0.71,0.36));
  }
  function results(t) {
    const sets = [
      {x:280, title:'Propositional logic', before:54, after:75},
      {x:840, title:'First-order logic', before:17, after:64}
    ];
    return line(560,169,560,586,rule,2) + join(sets.map(({x,title,before,after}) =>
      text(x,196,title,31,ink,600) +
      grid(x-119,before,false,t) + grid(x+119,after,true,t) +
      group(line(x-29,513,x+26,513,soft,3.5)+arrow(x+26,513,0,soft),tween(t,15.55,0.45)) +
      group(text(x,588,'+'+(after-before)+' percentage points',27,teal,600),tween(t,16.48,0.48))));
  }

  function frame(t,compact = false) {
    const offset = compact ? 75 : 0;
    function heading(title,sub,opacity) {
      const lines = sub.split('|');
      const legend = compact
        ? join(lines.map((s,i) => text(560,127+i*43,s,35,soft)))
        : text(560,122,lines.join(' '),26,soft);
      return group(text(560,compact ? 73 : 70,title,compact ? 54 : 45,ink,600) + legend,opacity);
    }
    let content = '';
    if (t < 5.65) content += tree(t);
    if (t < 4.7) content += transitivity(t);
    if (t < 5.6) {
      const collapse = tween(t,4.7,0.93);
      const y = mix(478,355,collapse);
      const x = mix(270,281,collapse);
      content += group(token(x,y,mix(32,25,collapse))+pulse(x,y,34,tween(t,2.26,0.76)),tween(t,2.1,0.26));
    }
    if (t > 4.65 && t < 8.5) content += transfer(t);
    if (t >= 8 && t < 14.52) content += group(reuse(t),1-tween(t,14,0.5));
    if (t >= 14.4) content += group(results(t),tween(t,14.4,0.45));
    content = group(content,1,at(0,offset));
    content += heading('DUTA learns from axioms alone',
      'No human-written theorems,|proofs or training problems.',1-tween(t,4.24,0.34));
    content += heading('A proof becomes a reusable lemma',
      'We include DUTA’s lemmas|in GPT-6 Astra’s prompt.',
      tween(t,4.58,0.36)*(1-tween(t,8,0.34)));
    content += heading('GPT-6 Astra reuses the same lemma',
      'Without the lemmas, the model|failed to prove this statement.',
      tween(t,8.34,0.38)*(1-tween(t,14,0.34)));
    content += heading('GPT-6 Astra’s proof success rates',
      '100 Extreme Hard problems per set.',tween(t,14.34,0.35));
    const height = 630 + offset;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 ${height}" width="1120" height="${height}">
      <defs><pattern id="points" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.1" fill="#dae5ec"/></pattern></defs>
      ${box(0,0,1120,height,0,paper)}
      ${group(box(0,150+offset,1120,450,0,'url(#points)'),0.65*(1-tween(t,14.1,0.4)))}
      ${group(content,1-tween(t,19.65,0.35))}</svg>`;
  }
  return { frame, chapters, duration };
})();

if (typeof module !== 'undefined') module.exports = DutaMotion;
