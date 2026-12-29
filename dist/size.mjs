export function readSizes(text) {
  const [head,...lines]=text.trim().split(/\r?\n/);
  const keys=head.split(',');
  return lines.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[keys[i],i>=2&&i<=6?Number(v):v])));
}
export function recommend(sizes,chest,ease) {
  if(!Number.isFinite(chest)||chest<=0||![6,12,20].includes(ease))return null;
  const distance=s=>Math.abs(s.chest_circumference_cm-chest-ease);
  const best=sizes.reduce((a,b)=>distance(a)<distance(b)?a:b);
  return distance(best)<=4?best:null;
}
