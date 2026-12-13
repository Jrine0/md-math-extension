const input=document.getElementById('in'),out=document.getElementById('out');
const sample=String.raw`## Efficiency

E = \frac{T_{serial}}{p \cdot T_{parallel}} = \frac{n}{p\,(n/p + 1)} =
\frac{n}{n+p}

Here $p$ is the number of **processors** and $n$ is the problem size.

| $p$ | $n$ | $E$ |
|---|---|---|
| 4 | 12 | 0.75 |
`;
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function looksLikeBareMath(b){
  const t=b.trim();
  if(!/\\[a-zA-Z]+|[_^]\{/.test(t))return false;
  if(/^(#|>|[-*+] |\d+\. |\|)/.test(t)||/[$\uE000]|\\[(\[]/.test(t))return false;
  const rest=t.replace(/\\(text|mathrm|operatorname)\{[^}]*\}/g,'').replace(/\\[a-zA-Z]+/g,'');
  return !/[A-Za-z]{2,}[ \t]+[A-Za-z]{2,}[ \t]+[A-Za-z]{2,}/.test(rest);
}

function render(){
  const code=[],math=[];
  const keep=(tex,display)=>'\uE000M'+(math.push({tex,display})-1)+'\uE000';
  let s=input.value.replace(/\r/g,'').replace(/\uE000/g,'');
  // set code aside so its contents are never treated as math
  s=s.replace(/(```|~~~)[\s\S]*?(\1|$)|`[^`\n]+`/g,m=>'\uE000C'+(code.push(m)-1)+'\uE000');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>keep(t,true))
     .replace(/\\\[([\s\S]+?)\\\]/g,(m,t)=>keep(t,true))
     .replace(/\\\(([\s\S]+?)\\\)/g,(m,t)=>keep(t,false))
     .replace(/\\begin\{(equation|align|gather|multline|cases|matrix|pmatrix|bmatrix)(\*?)\}[\s\S]+?\\end\{\1\2\}/g,m=>keep(m,true))
     .replace(/(?<![\\$])\$(?!\s)((?:\\.|[^$\\\n])+?)(?<!\s)\$(?!\d)/g,(m,t)=>keep(t,false));
  // find equations line by line, joining ones that wrap onto the next line
  const lines=s.split('\n'),done=[];
  const open=t=>/([=+\-]|\\(cdot|times|approx|le|ge))\s*$/.test(t)||t.split('{').length>t.split('}').length;
  for(let i=0;i<lines.length;i++){
    if(!looksLikeBareMath(lines[i])){done.push(lines[i]);continue}
    let tex=lines[i].trim();
    while(i+1<lines.length&&lines[i+1].trim()&&(open(tex)||/^\s*[=+]/.test(lines[i+1])))tex+='\n'+lines[++i].trim();
    done.push('',keep(tex,true),'');
  }
  s=done.join('\n');
  // names like T_serial in ordinary sentences become subscripts
  s=s.replace(/(?<![\w\\\/.\-])([A-Za-z])_([A-Za-z0-9]+)(?![\w\/]|\.\w)/g,(m,a,b)=>keep(a+'_{'+(b.length>1?'\\text{'+b+'}':b)+'}',false));
  s=s.replace(/\uE000C(\d+)\uE000/g,(m,i)=>code[i]);
  let html=DOMPurify.sanitize(marked.parse(s,{breaks:true}));
  html=html.replace(/\uE000M(\d+)\uE000/g,(m,i)=>{
    if(!math[i])return m;
    const {tex,display}=math[i];
    return display?'<div class="math-block">\\['+esc(tex)+'\\]</div>':'\\('+esc(tex)+'\\)';
  });
  out.innerHTML=html||'<p style="color:var(--muted)">Your formatted text will appear here.</p>';
  if(window.MathJax&&MathJax.typesetPromise){
    MathJax.typesetClear&&MathJax.typesetClear([out]);
    MathJax.typesetPromise([out]).catch(()=>{});
  }
}
let timer;
input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(render,200)});
document.getElementById('clear').onclick=()=>{input.value='';render();input.focus()};
input.value=sample;
if(window.marked&&window.DOMPurify){
  if(window.MathJax&&MathJax.startup&&MathJax.startup.promise)MathJax.startup.promise.then(render);
  else render();
}else out.textContent='The converter could not load. Reinstall the extension and try again.';
