const dashX=[0,80,160,240,320,400,480,560,640,720];
const stars=[[60,22],[140,12],[230,30],[330,16],[420,26],[520,14],[610,24],[690,10]];
const lights=[30,78,118,130,482,530,548,576,654,696];
/* The original iDrive hero: a car with headlights driving a night road past signs. Now in Automotive colours. */
export default function NightRoad(){
  return <div className="night-road" aria-hidden="true"><svg viewBox="0 0 720 190" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="nr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1012"/><stop offset=".7" stop-color="#1b2326"/><stop offset="1" stop-color="#0d1214"/></linearGradient>
      <linearGradient id="nr-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232b2e"/><stop offset="1" stop-color="#0e1214"/></linearGradient>
      <radialGradient id="nr-moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3b0" stop-opacity=".9"/><stop offset=".45" stop-color="#f0c77f" stop-opacity=".35"/><stop offset="1" stop-color="#f0c77f" stop-opacity="0"/></radialGradient>
      <linearGradient id="nr-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd395" stop-opacity=".55"/><stop offset="1" stop-color="#ffd395" stop-opacity="0"/></linearGradient>
    </defs>
    <rect width="720" height="190" fill="url(#nr-sky)"/>
    <g>{stars.map(([x,y],i)=><circle key={i} className="nr-star" style={{animationDelay:`${i*.3}s`}} cx={x} cy={y} r="1.4" fill="#f4e3c1"/>)}</g>
    <circle cx="600" cy="52" r="30" fill="url(#nr-moon)"/><circle cx="600" cy="52" r="13" fill="#f7e8c8"/>
    <g fill="#161d20"><rect x="20" y="82" width="34" height="52"/><rect x="66" y="96" width="24" height="38"/><rect x="104" y="74" width="40" height="60"/><rect x="470" y="88" width="30" height="46"/><rect x="516" y="72" width="38" height="62"/><rect x="566" y="94" width="26" height="40"/><rect x="640" y="80" width="36" height="54"/><rect x="688" y="98" width="24" height="36"/></g>
    <g fill="#ffb347">{lights.map((x,i)=><rect key={x} x={x} y={88+(i%3)*12} width="4" height="5" opacity=".85"/>)}</g>
    <rect y="132" width="720" height="58" fill="url(#nr-road)"/><rect y="132" width="720" height="3" fill="#3b4447"/>
    <g className="nr-dashes">{dashX.map(x=><rect key={x} x={x-80} y="158" width="40" height="6" rx="3" fill="#f0c77f" opacity=".85"/>)}</g>
    <g transform="translate(300,100) scale(.42)"><rect x="46" y="88" width="8" height="46" fill="#3b4447"/><circle cx="50" cy="50" r="44" fill="#0d1214" stroke="#ffb347" strokeWidth="7"/><circle cx="50" cy="50" r="38" fill="#f8fafc"/><rect x="18" y="42" width="64" height="16" rx="3" fill="#d4202c"/></g>
    <g transform="translate(430,108) scale(.34)"><rect x="46" y="86" width="8" height="48" fill="#3b4447"/><path d="M8 16H92L50 92Z" fill="#f8fafc" stroke="#d4202c" strokeWidth="9" strokeLinejoin="round"/></g>
    <g className="nr-driver">
      <path d="M54 128 L150 112 L150 150 L54 146 Z" fill="url(#nr-beam)"/>
      <rect y="126" width="54" height="22" rx="8" style={{fill:'var(--ibx-accent,#c08c3d)'}}/><rect x="9" y="115" width="32" height="16" rx="6" style={{fill:'color-mix(in srgb,var(--ibx-accent,#c08c3d) 60%,#000)'}}/>
      <rect x="14" y="118" width="10" height="8" rx="2" fill="#9fd0e0" opacity=".85"/><rect x="27" y="118" width="10" height="8" rx="2" fill="#9fd0e0" opacity=".85"/>
      <circle cx="14" cy="149" r="7" fill="#05060a"/><circle cx="41" cy="149" r="7" fill="#05060a"/><circle cx="14" cy="149" r="3" fill="#3b4447"/><circle cx="41" cy="149" r="3" fill="#3b4447"/>
    </g>
  </svg><div className="road-caption">LEARN · PRACTISE · DRIVE SAFELY</div></div>;
}
