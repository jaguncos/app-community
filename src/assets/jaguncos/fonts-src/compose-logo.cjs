const opentype=require('opentype.js'),sharp=require('sharp'),fs=require('fs');
const F=n=>opentype.parse(fs.readFileSync(n).buffer.slice(0));
const GOLD='#d49638',RUST='#82321c',DARK='#2b1c12';
// encaixa o texto numa caixa (x0,y0,x1,y1) e devolve path com transform
function fit(font,text,box,ls=0,ref){
  const p=font.getPath(text,0,0,100,{letterSpacing:ls});const b=(ref?font.getPath(ref,0,0,100,{letterSpacing:ls}):p).getBoundingBox();
  const sx=(box[2]-box[0])/(b.x2-b.x1),sy=(box[3]-box[1])/(b.y2-b.y1);
  return `<path transform="translate(${(box[0]-b.x1*sx).toFixed(2)} ${(box[1]-b.y1*sy).toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})" d="${p.toPathData(2)}"/>`;
}
function build(main,sub,name){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 761 331" width="761" height="331">
<title>Empório Jagunço's – Fast-Food</title>
<g fill="${GOLD}">${fit(sub,'EMPÓRIO',[196,24,562,72],0.08,'EMPORIO')}</g>
<g fill="${RUST}">${fit(main,"JAGUNÇO’S",[16,84,742,199],0,"JAGUNCO’S")}</g>
<path fill="${GOLD}" d="M186 238 H574 Q588 238 588 252 V286 Q588 296 578 299 L381 328 L184 299 Q172 296 172 286 V252 Q172 238 186 238 Z"/>
<path fill="${GOLD}" d="M114 264 L166 260 V270 Z M646 264 L594 260 V270 Z"/>
<g fill="${DARK}">${fit(sub,'FAST–FOOD',[214,253,552,290],0.1)}</g>
</svg>`;
  fs.writeFileSync(name,svg);return svg;
}
(async()=>{
  const arvo=F('fonts/Arvo-Bold.ttf');
  const opts={bevan:F("fonts2/Bevan-Regular.ttf")};
  const orig=await sharp('logo.png').png().toBuffer();
  const parts=[{input:orig,left:0,top:0}];let top=331;
  for(const [k,f] of Object.entries(opts)){const svg=build(f,arvo,`cand-${k}.svg`);
    const png=await sharp(Buffer.from(svg)).png().toBuffer();
    parts.push({input:await sharp({create:{width:761,height:331,channels:4,background:'#2d1e15'}}).composite([{input:png}]).png().toBuffer(),left:0,top});top+=331;}
  await sharp({create:{width:761,height:top,channels:4,background:'#000'}}).composite(parts).png().toFile('cmp.png');
})();
