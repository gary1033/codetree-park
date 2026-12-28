// Live pencil-and-paper calculations, independent of the plotted Python grid.
// Every path returns [result, ...explanations]. checks/math_work.py visits each point.
const MathWork=(()=>{
const {abs,exp,log,log1p,expm1,sqrt,floor,ceil,min,max,sin,cos,tan,atan2,hypot,PI,round,pow}=Math;
// Keep TeX commands literal in a tagged template. Only normalized numbers from
// the checked integer grid enter these expressions, never contents of text fields.
const tex=(strings,...args)=>String.raw(strings,...args).split('$').map((s,i)=>
  i%2?s.replaceAll('−','-').replace(/(\d(?:\.\d+)?)e([+-]?\d+)/g,'$1\\times 10^{$2}'):s
).join('$');
const nf=x=>Number(x.toPrecision(10)).toString().replace('-','−');
const sg=x=>x<0?'('+nf(x)+')':nf(x);
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const sum=a=>a.reduce((s,n)=>s+n,0);
const avg=a=>sum(a)/a.length;
const fact=n=>seq(n,i=>i+1).reduce((s,i)=>s*i,1);
const choose=(n,k)=>k<0||k>n?0:round(fact(n)/fact(k)/fact(n-k));
const clip=(x,a,b)=>min(b,max(a,x));
const pair=(x,y)=>'('+nf(x)+', '+nf(y)+')';
const show=a=>a.map(nf).join('、');
const tri=x=>x*(x+1)/2;
const turns=n=>fact(2*n)/(2**n);
// Integral of exp(-t²/2), using the positive-term expansion for the classroom's |z| <= 4.
function phi(z){
  let term=z,s=z;
  for(let i=1;i<=70;i++){term*=z*z/(2*i+1);s+=term}
  return .5+s*exp(-z*z/2)/sqrt(2*PI)
}
const areas={};
// @AREAS@
return (unit,point)=>areas[unit.area](unit.id,...point);
})();
