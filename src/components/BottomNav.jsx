import {Icon} from './Icon';
import {useApp} from '../context/AppContext';
import {uiText} from '../lib/i18n';
const items=[['','Home','Home','tHome'],['course','Learn','BookOpen','tCourse'],['learn','Signs','ShieldCheck','tSigns'],['exam','Tests','ClipboardCheck','tTests'],['progress','Progress','Trophy','tProg']];
export default function BottomNav(){const {state,language}=useApp();return <nav className="bottom-nav" aria-label="Primary navigation">{items.map(([path,label,ico,key])=><a key={label} href={path?`/${path}`:'/'} className={(location.pathname.split('/')[1]||'')===path?'active':''}><Icon name={ico}/><span>{uiText(state.ui,key,language,label)}</span></a>)}</nav>}
