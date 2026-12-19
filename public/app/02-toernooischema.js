/* ---------- bracketstructuur ---------- */
function seedOrder(n){let a=[1];while(a.length<n){const L=a.length*2+1,b=[];a.forEach(s=>b.push(s,L-s));a=b}return a}
function build(n){
  const size=Math.max(2,2**Math.ceil(Math.log2(n))),k=Math.log2(size);
  const M={},W=[],L=[];
  const add=(id,br,r,i,A,B,lab)=>{M[id]={id,br,r,i,A,B,lab};return id};
  const so=seedOrder(size);
  for(let r=1;r<=k;r++){const ids=[];
    for(let j=0;j<size/2**r;j++){const id='W'+r+'.'+(j+1);
      if(r===1)add(id,'W',r,j,{t:'p',i:so[2*j]-1},{t:'p',i:so[2*j+1]-1});
      else add(id,'W',r,j,{t:'w',m:W[r-2][2*j]},{t:'w',m:W[r-2][2*j+1]});
      ids.push(id)}
    W.push(ids)}
  let lbChamp;
  if(k>=2){
    let lr=1,ids=[];
    for(let j=0;j<size/4;j++){const id='L1.'+(j+1);add(id,'L',1,j,{t:'l',m:W[0][2*j]},{t:'l',m:W[0][2*j+1]});ids.push(id)}
    L.push(ids);
    for(let r=2;r<=k;r++){
      const c=size/2**r;lr++;ids=[];
      for(let j=0;j<c;j++){const jj=r%2===0?c-1-j:j,id='L'+lr+'.'+(j+1);
        add(id,'L',lr,j,{t:'w',m:L[L.length-1][j]},{t:'l',m:W[r-1][jj]});ids.push(id)}
      L.push(ids);
      if(r<k){lr++;const ids2=[];
        for(let j=0;j<c/2;j++){const id='L'+lr+'.'+(j+1);add(id,'L',lr,j,{t:'w',m:ids[2*j]},{t:'w',m:ids[2*j+1]});ids2.push(id)}
        L.push(ids2)}
    }
    lbChamp={t:'w',m:L[L.length-1][0]};
  }else lbChamp={t:'l',m:W[0][0]};
  add('F','F',1,0,{t:'w',m:W[k-1][0]},lbChamp,'Finale');
  return{M,W,L,k,n};
}
function solve(B){
  const memo={};
  const src=s=>s.t==='p'?(s.i<B.n?s.i:'BYE'):(s.t==='w'?get(s.m).win:get(s.m).los);
  function get(id){
    if(memo[id])return memo[id];
    const m=B.M[id],a=src(m.A),b=src(m.B),need=Math.ceil((id==='F'?S.boF:S.bo)/2);
    let o={a,b,sa:0,sb:0,win:null,los:null,need,bye:a==='BYE'||b==='BYE'};
    if(a==='BYE'){o.win=b;o.los='BYE'}
    else if(b==='BYE'){o.win=a;o.los='BYE'}
    else if(a!==null&&b!==null){
      const r=S.results[id];
      if(r&&r.a===a&&r.b===b){o.sa=r.sa;o.sb=r.sb;
        if(r.sa>=need){o.win=a;o.los=b}else if(r.sb>=need){o.win=b;o.los=a}}
    }
    o.ready=typeof a==='number'&&typeof b==='number'&&o.win===null;
    return memo[id]=o;
  }
  Object.keys(B.M).forEach(get);
  return memo;
}

