// The people avatars in public/avatars: slim, realistic busts in the clay 3D look of the design (viewBox 0 0 120 120).
// Run: node scripts/clay-avatars.mjs public/avatars. The list of keys and groups is seed/people-avatars.json.
import fs from "node:fs";
const FILTER=`<filter id="clay" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="blur"/><feSpecularLighting in="blur" surfaceScale="2.6" specularConstant=".55" specularExponent="22" lighting-color="#FFFFFF" result="spec"><fePointLight x="40" y="-20" z="90"/></feSpecularLighting><feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/><feOffset in="blur" dx="1.6" dy="2.4" result="off"/><feComposite in="SourceAlpha" in2="off" operator="arithmetic" k2="1" k3="-1" result="edge"/><feFlood flood-color="#2B1E3A" flood-opacity=".24"/><feComposite in2="edge" operator="in" result="shade"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="specIn"/></feMerge></filter>`;
const SK={light:"#F3CFB3",medium:"#E0AA84",tan:"#C08660",deep:"#8A5638"};
const sh=(h,k)=>{const n=parseInt(h.slice(1),16);return"#"+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,"0")).join("");};
function face(o,cy,kid){
  const s=o.skin,ey=cy-1,ex=7.2,er=kid?3.8:2.8,iris=o.eyes||"#4A2E1E";let g="";
  // eyebrows
  const by=ey-(o.glasses?9.4:7.2);const bc=o.brow||sh(o.hairCol||"#2B2320",1);
  g+=`<path d="M${60-ex-4.5} ${by} Q${60-ex} ${by-2.6} ${60-ex+4.2} ${by+.4}" stroke="${bc}" stroke-width="${o.fem?1.5:2.1}" fill="none" stroke-linecap="round"/><path d="M${60+ex-4.2} ${by+.4} Q${60+ex} ${by-2.6} ${60+ex+4.5} ${by}" stroke="${bc}" stroke-width="${o.fem?1.5:2.1}" fill="none" stroke-linecap="round"/>`;
  // almond eyes: white, iris, pupil, light
  for(const x of[60-ex,60+ex]){
    g+=`<path d="M${x-4.6} ${ey} Q${x} ${ey-er-1.2} ${x+4.6} ${ey} Q${x} ${ey+er} ${x-4.6} ${ey}z" fill="#FFFFFF"/>`;
    g+=`<circle cx="${x}" cy="${ey}" r="${er-0.4}" fill="${iris}"/><circle cx="${x}" cy="${ey}" r="${er*0.45}" fill="#1A1210"/><circle cx="${x+0.9}" cy="${ey-1}" r=".8" fill="#FFFFFF"/>`;
    g+=`<path d="M${x-4.8} ${ey} Q${x} ${ey-er-1.4} ${x+4.8} ${ey}" stroke="#2B2320" stroke-width="${o.fem?1.3:1}" fill="none" stroke-linecap="round"/>`;
  }
  // nose and mouth
  g+=`<path d="M59.6 ${ey+5} Q58.6 ${ey+8.4} 59.2 ${ey+9} Q60 ${ey+9.6} 61.2 ${ey+9}" stroke="${sh(s,.78)}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
  const my=ey+14.5;
  if(o.fem&&!kid) g+=`<path d="M54.6 ${my-.6} Q60 ${my+.4} 65.4 ${my-.6} Q60 ${my+5} 54.6 ${my-.6}z" fill="${o.lip||"#C8606A"}"/><path d="M55.6 ${my-.2} Q60 ${my+1.6} 64.4 ${my-.2}" stroke="#FFFFFF" stroke-width="1.2" fill="none" opacity=".85"/>`;
  else if(kid) g+=`<path d="M54.6 ${my-.8} Q60 ${my+4.6} 65.4 ${my-.8}" stroke="${o.fem?"#C85A6A":sh(s,.55)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  else g+=`<path d="M54.8 ${my-.6} Q60 ${my+4} 65.2 ${my-.6}" stroke="${sh(s,.62)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  g+=`<ellipse cx="${60-ex-2}" cy="${ey+8}" rx="3.4" ry="1.8" fill="#E98C8C" opacity=".28"/><ellipse cx="${60+ex+2}" cy="${ey+8}" rx="3.4" ry="1.8" fill="#E98C8C" opacity=".28"/>`;
  if(o.beard) g+=`<path d="M45 ${cy+2} Q45 ${cy+24} 60 ${cy+25} Q75 ${cy+24} 75 ${cy+2} Q73 ${cy+12} 67 ${my-1.5} Q60 ${my-3.5} 53 ${my-1.5} Q47 ${cy+12} 45 ${cy+2}z" fill="${o.beard}"/><path d="M55.5 ${my+.5} Q60 ${my+2.6} 64.5 ${my+.5}" stroke="${sh(s,.55)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  if(o.glasses) g+=`<rect x="${60-ex-6.4}" y="${ey-4.6}" width="12.8" height="9.4" rx="4" fill="#FFFFFF" fill-opacity=".18" stroke="${o.glasses}" stroke-width="1.6"/><rect x="${60+ex-6.4}" y="${ey-4.6}" width="12.8" height="9.4" rx="4" fill="#FFFFFF" fill-opacity=".18" stroke="${o.glasses}" stroke-width="1.6"/><path d="M${60-1.2} ${ey-1.4} h2.4" stroke="${o.glasses}" stroke-width="1.6"/>`;
  return g;
}
function avatar(o){
  const kid=o.age==="kid", cy=kid?55:50, rx=kid?18:16.2, ry=kid?19:21.5, s=o.skin, hc=o.hairCol||"#2B2320";
  let g="";
  const top=cy-ry;
  // body: narrow natural shoulders
  const sy=kid?83:84, sw=kid?30:o.fem?29:33;
  const body=`M${60-sw-6} 122 Q${60-sw-4} ${sy+4} ${60-sw+6} ${sy} L${60-8} ${sy-4} L${60+8} ${sy-4} L${60+sw-6} ${sy} Q${60+sw+4} ${sy+4} ${60+sw+6} 122z`;
  if(o.hijab){
    g+=`<path d="${body}" fill="${o.body}"/>`;
    // hijab: close around the head, wrapped under the chin, one end folded across the chest
    g+=`<path d="M${60-rx-5} ${cy} Q${60-rx-7} ${top-6} 60 ${top-6} Q${60+rx+7} ${top-6} ${60+rx+5} ${cy} Q${60+rx+5} ${cy+ry-1} ${60+rx+3} ${cy+ry+3} Q${60+sw-2} ${sy-3} ${60+sw+1} ${sy+6} Q${60+sw-6} ${sy+12} 60 ${sy+12} Q${60-sw+6} ${sy+12} ${60-sw-1} ${sy+6} Q${60-sw+2} ${sy-3} ${60-rx-3} ${cy+ry+3} Q${60-rx-5} ${cy+ry-1} ${60-rx-5} ${cy}z" fill="${o.hijab}"/>`;
    g+=`<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="${s}"/>`;
    g+=`<path d="M${60-rx-.5} ${cy-2} Q${60-rx} ${top-1} 60 ${top-1.5} Q${60+rx} ${top-1} ${60+rx+.5} ${cy-2} Q${60+rx-1.5} ${top+3.5} 60 ${top+3} Q${60-rx+1.5} ${top+3.5} ${60-rx-.5} ${cy-2}z" fill="${sh(o.hijab,.9)}"/>`;
    g+=`<path d="M${60-rx+.5} ${cy+8} Q${60-rx+2} ${cy+ry+3} 60 ${cy+ry+3.5} Q${60+rx-2} ${cy+ry+3} ${60+rx-.5} ${cy+8} L${60+rx+2.5} ${cy+ry+4} Q60 ${cy+ry+10} ${60-rx-2.5} ${cy+ry+4}z" fill="${sh(o.hijab,.93)}"/>`;
    g+=`<path d="M${60+rx+2} ${cy+ry+3} Q${60+4} ${sy+1} ${60-sw+6} ${sy+8}" stroke="${sh(o.hijab,.8)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    if(o.pin) g+=`<circle cx="${60+rx-2}" cy="${cy+ry+3}" r="2" fill="${o.pin}"/>`;
  } else {
    if(o.hair==="long") g+=`<path d="M${60-rx-4} ${cy-2} Q${60-rx-6} ${cy+30} ${60-rx-2} ${sy+6} L${60+rx+2} ${sy+6} Q${60+rx+6} ${cy+30} ${60+rx+4} ${cy-2}z" fill="${sh(hc,.88)}"/>`;
    g+=`<path d="${body}" fill="${o.body}"/>`;
    if(o.collar) g+=`<path d="M${60-9} ${sy-4} L60 ${sy+9} L${60+9} ${sy-4} L${60+5} ${sy-6} L60 ${sy+2} L${60-5} ${sy-6}z" fill="${o.collar}"/>`;
    if(o.tie) g+=`<path d="M58.2 ${sy+3} h3.6 l1.6 3 -3.4 16 -3.4 -16z" fill="${o.tie}"/>`;
    g+=`<path d="M${60-6} ${cy+ry-6} L${60-6.5} ${sy-2} Q60 ${sy+3} ${60+6.5} ${sy-2} L${60+6} ${cy+ry-6}z" fill="${sh(s,.88)}"/>`;
    g+=`<ellipse cx="${60-rx+.5}" cy="${cy+1}" rx="2.6" ry="4.4" fill="${sh(s,.93)}"/><ellipse cx="${60+rx-.5}" cy="${cy+1}" rx="2.6" ry="4.4" fill="${sh(s,.93)}"/>`;
    g+=`<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="${s}"/>`;
    const H={
      short:`<path d="M${60-rx-1} ${cy-3} Q${60-rx-2} ${top-5} 60 ${top-5} Q${60+rx+2} ${top-5} ${60+rx+1} ${cy-3} Q${60+rx-2} ${top+6} ${60+4} ${top+7} Q${60-8} ${top+4} ${60-rx+3} ${top+10} Q${60-rx} ${cy-6} ${60-rx-1} ${cy-3}z" fill="${hc}"/>`,
      side:`<path d="M${60-rx-1} ${cy-2} Q${60-rx-3} ${top-6} 62 ${top-5} Q${60+rx+3} ${top-3} ${60+rx+1} ${cy-2} Q${60+rx-1} ${top+8} ${60+rx-6} ${top+9} Q${60} ${top+11} ${60-rx+4} ${top+6} Q${60-rx} ${cy-6} ${60-rx-1} ${cy-2}z" fill="${hc}"/>`,
      curly:[[-12,-3],[-6,-6],[0,-7],[6,-6],[12,-3],[-15,3],[15,3]].map(([dx,dy])=>`<circle cx="${60+dx}" cy="${top+6+dy}" r="6.4" fill="${hc}"/>`).join(""),
      pigtails:`<circle cx="${60-rx-5}" cy="${cy-4}" r="6.5" fill="${hc}"/><circle cx="${60+rx+5}" cy="${cy-4}" r="6.5" fill="${hc}"/><circle cx="${60-rx-1}" cy="${cy-7}" r="2.4" fill="#F2557A"/><circle cx="${60+rx+1}" cy="${cy-7}" r="2.4" fill="#F2557A"/><path d="M${60-rx-1} ${cy-1} Q${60-rx-2} ${top-4} 60 ${top-4} Q${60+rx+2} ${top-4} ${60+rx+1} ${cy-1} Q${60+rx-1} ${top+6} ${60+6} ${top+8} Q60 ${top+5} ${60-6} ${top+8} Q${60-rx+1} ${top+6} ${60-rx-1} ${cy-1}z" fill="${hc}"/>`,
      bob:`<path d="M${60-rx-3} ${cy+10} Q${60-rx-4} ${top-5} 60 ${top-5} Q${60+rx+4} ${top-5} ${60+rx+3} ${cy+10} L${60+rx-1} ${cy+10} Q${60+rx} ${top+9} ${60+rx-4} ${top+9} L${60-rx+4} ${top+9} Q${60-rx} ${top+9} ${60-rx+1} ${cy+10}z" fill="${hc}"/>`,
      long:`<path d="M${60-rx-2} ${cy+6} Q${60-rx-4} ${top-6} 60 ${top-5} Q${60+rx+4} ${top-6} ${60+rx+2} ${cy+6} Q${60+rx-1} ${top+8} 61 ${top+8} Q${60-rx+3} ${top+9} ${60-rx-2} ${cy+6}z" fill="${hc}"/>`,
      bun:`<ellipse cx="60" cy="${top-5}" rx="7" ry="5.6" fill="${hc}"/><path d="M${60-rx-1} ${cy-2} Q${60-rx-2} ${top-4} 60 ${top-3} Q${60+rx+2} ${top-4} ${60+rx+1} ${cy-2} Q${60+rx-2} ${top+7} 60 ${top+6} Q${60-rx+2} ${top+7} ${60-rx-1} ${cy-2}z" fill="${hc}"/>`,
      pony:`<path d="M${60+rx-2} ${top+6} Q${60+rx+12} ${top+8} ${60+rx+8} ${cy+22} Q${60+rx+2} ${cy+8} ${60+rx-2} ${top+10}z" fill="${hc}"/><path d="M${60-rx-1} ${cy-2} Q${60-rx-2} ${top-4} 60 ${top-3} Q${60+rx+2} ${top-4} ${60+rx+1} ${cy-2} Q${60+rx-2} ${top+7} 60 ${top+6} Q${60-rx+2} ${top+7} ${60-rx-1} ${cy-2}z" fill="${hc}"/>`,
      receding:`<path d="M${60-rx} ${cy-4} Q${60-rx-1} ${top+4} ${60-rx+5} ${top+3} Q${60-rx+3} ${cy-8} ${60-rx} ${cy-4}z M${60+rx} ${cy-4} Q${60+rx+1} ${top+4} ${60+rx-5} ${top+3} Q${60+rx-3} ${cy-8} ${60+rx} ${cy-4}z" fill="${hc}"/>`,
    };
    g+=H[o.hair]||"";
    if(o.kufi) g+=`<path d="M${60-rx+1} ${top+6} Q${60-rx+1} ${top-6} 60 ${top-6} Q${60+rx-1} ${top-6} ${60+rx-1} ${top+6} Q60 ${top+2} ${60-rx+1} ${top+6}z" fill="${o.kufi}"/>`;
  }
  g+=face(o,cy,kid);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><defs>${FILTER}<clipPath id="c"><circle cx="60" cy="60" r="58"/></clipPath></defs><g clip-path="url(#c)"><circle cx="60" cy="60" r="58" fill="${o.ring}"/><g filter="url(#clay)" transform="translate(60 57) scale(1.14) translate(-60 -60)">${g}</g></g></svg>`;
}
const BR="#4A2E1E",BK="#22191A",AU="#7A3420",GR="#A9A49E";
const SET={
 kids:[
  {id:"kid-1",age:"kid",ring:"#FFE7A8",body:"#F2B33D",skin:SK.light,hair:"short",hairCol:BK},
  {id:"kid-2",age:"kid",ring:"#D8F1EA",body:"#2BA58E",skin:SK.medium,hair:"curly",hairCol:BR},
  {id:"kid-3",age:"kid",ring:"#FBE0E6",body:"#E8577A",skin:SK.light,hair:"pigtails",hairCol:AU,fem:1},
  {id:"kid-4",age:"kid",ring:"#E9E1FB",body:"#7A4CC2",skin:SK.tan,hijab:"#F2557A",pin:"#FFD25A",fem:1,lip:"#D46A78"},
  {id:"kid-5",age:"kid",ring:"#DCEBFF",body:"#3E78D6",skin:SK.deep,hair:"curly",hairCol:BK},
  {id:"kid-6",age:"kid",ring:"#FFF1D6",body:"#F08A3C",skin:SK.medium,hair:"bob",hairCol:BK,fem:1},
  {id:"kid-7",age:"kid",ring:"#E3F6D8",body:"#58B04A",skin:SK.light,hair:"side",hairCol:BR,glasses:"#4C1889"},
  {id:"kid-8",age:"kid",ring:"#FFE4D2",body:"#2BA58E",skin:SK.deep,hijab:"#4C1889",pin:"#FFD25A",fem:1,lip:"#B65A62"},
 ],
 parents:[
  {id:"mother-1",ring:"#FBE0E6",body:"#B23A8A",skin:SK.light,hijab:"#ED425B",pin:"#FFD25A",fem:1},
  {id:"mother-2",ring:"#D8F1EA",body:"#2B7F72",skin:SK.tan,hijab:"#3FB59E",fem:1,lip:"#A9545C"},
  {id:"mother-3",ring:"#FFF1D6",body:"#C76A2C",skin:SK.medium,hair:"long",hairCol:BR,fem:1},
  {id:"father-1",ring:"#DCEBFF",body:"#2BA58E",skin:SK.medium,hair:"short",hairCol:BK,beard:BK},
  {id:"father-2",ring:"#E9E1FB",body:"#F4F1EA",skin:SK.tan,kufi:"#FFFFFF",hair:"short",hairCol:BR,beard:BR},
  {id:"father-3",ring:"#FFE7A8",body:"#3E78D6",skin:SK.deep,hair:"curly",hairCol:BK,collar:"#FFFFFF"},
 ],
 teachers:[
  {id:"teacher-f1",ring:"#E9E1FB",body:"#4C1889",skin:SK.light,hijab:"#7A4CC2",glasses:"#2B2320",fem:1},
  {id:"teacher-f2",ring:"#FBE0E6",body:"#ED425B",skin:SK.medium,hijab:"#F7A9B8",fem:1},
  {id:"teacher-f3",ring:"#D8F1EA",body:"#2BA58E",skin:SK.tan,hair:"bun",hairCol:BK,glasses:"#B23A8A",fem:1},
  {id:"teacher-m1",ring:"#DCEBFF",body:"#4C1889",skin:SK.light,hair:"side",hairCol:BK,glasses:"#2B2320",collar:"#FFFFFF",tie:"#FFD25A"},
  {id:"teacher-m2",ring:"#FFE7A8",body:"#2B7F72",skin:SK.medium,hair:"receding",hairCol:GR,beard:GR,brow:GR,glasses:"#2B2320",collar:"#FFFFFF"},
  {id:"teacher-m3",ring:"#E3F6D8",body:"#3E78D6",skin:SK.deep,kufi:"#FFFFFF",hair:"short",hairCol:BK,beard:BK},
 ],
};
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
for (const l of Object.values(SET)) for (const a of l) fs.writeFileSync(out + "/" + a.id + ".svg", avatar(a) + "\n");
const keys = (l) => l.map((a) => a.id);
fs.writeFileSync("seed/people-avatars.json", JSON.stringify({ children: keys(SET.kids), parents: keys(SET.parents), teachers: keys(SET.teachers) }, null, 2) + "\n");
console.log("ok");
