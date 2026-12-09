import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { get, post, put } from '../lib/api';
import { readProgress, writeProgress, setProgressSync } from '../lib/progress';

const AppContext = createContext(null);
const USER_KEY = 'idrive-user';
const TOKEN_KEY = 'idrive-auth';
const supported = ['en','ml','ta','both','ta-en','hi','hi-en','kn','kn-en','te','te-en'];

function storeUser(user) {
  try { user ? localStorage.setItem(USER_KEY, JSON.stringify(user)) : localStorage.removeItem(USER_KEY); } catch {}
}
function token() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; } }
function storeToken(value) { try { value ? localStorage.setItem(TOKEN_KEY, value) : localStorage.removeItem(TOKEN_KEY); } catch {} }

export function AppProvider({ children }) {
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  const [language,setLanguageState] = useState(() => {
    const query = new URLSearchParams(location.search).get('lang');
    try { return supported.includes(query) ? query : JSON.parse(localStorage.getItem('idrive-v1') || '{}').lang || 'en'; }
    catch { return 'en'; }
  });
  const [content,setContent] = useState({signs:[],categories:[],topics:[],lights:[],ui:{}});
  const [outline,setOutline] = useState(null);
  const [progress,setProgress] = useState(() => readProgress());
  const [user,setUser] = useState(null);
  const [profile,setProfile] = useState(null);
  const [authConfig,setAuthConfig] = useState({google_client_id:''});
  const [version,setVersion] = useState(0);
  const [theme,setTheme] = useState(() => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

  useEffect(() => {
    let live = true;
    const initialise = async () => {
      try {
        const [index,catalogue,lightData] = await Promise.all([get('/api/content/index'),get('/api/curriculum'),get('/api/library/lights').catch(()=>({lights:[]}))]);
        if (!live) return;
        setContent({
          signs:index.signs || [],
          categories:index.categories || [],
          topics:index.topics || [],
          lights:lightData.lights || [],
          ui:index.ui || {},
          primer:index.primer || [],
          counts:index.counts || {}
        });
        setOutline(catalogue);

        const queryLang = new URLSearchParams(location.search).get('lang');
        const local = readProgress();
        const multi = ['both','ta-en','hi-en','kn-en','te-en'];
        let chosen = supported.includes(queryLang) ? queryLang : (supported.includes(local.lang) ? local.lang : 'en');
        if (!supported.includes(queryLang) && multi.includes(chosen) && !local.langSet) chosen = 'en';
        if (supported.includes(queryLang)) local.langSet = true;
        if (chosen !== local.lang || local.langSet) {
          local.lang = chosen;
          writeProgress(local);
        }
        setLanguageState(chosen);
        document.documentElement.lang = ({'ta-en':'ta','hi-en':'hi','kn-en':'kn','te-en':'te'}[chosen] || (chosen==='both'?'ml':chosen));
        setProgress(local);

        let activeUser = null;
        if (token()) {
          try { activeUser = await get('/api/auth/me'); }
          catch { storeToken(''); storeUser(null); }
        }
        if (!activeUser) {
          try {
            const exchanged = await post('/api/auth/sso', {});
            if (exchanged?.token) {
              storeToken(exchanged.token);
              activeUser = exchanged.user || null;
            }
          } catch {}
        }
        if (!live) return;
        setUser(activeUser);
        storeUser(activeUser);

        setProgressSync(false,0);
        if (activeUser) {
          try {
            const server = await get('/api/progress');
            setVersion(server.version || 0);
            setProgressSync(true,server.version || 0);
            const remote = server.data || {};
            const merged = mergeProgress(local,remote);
            setProgress(merged);
            writeProgress(merged);
            if (JSON.stringify(merged) !== JSON.stringify(remote)) {
              const saved = await put('/api/progress',{data:merged,version:server.version || 0});
              setVersion(saved.version || 0);
            }
          } catch {}
        }
        try { setAuthConfig(await get('/api/auth/config')); } catch {}
        if (!live) return;
        const preferred = localStorage.getItem('idrive-theme') || (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
        document.documentElement.dataset.theme = preferred;
        setTheme(preferred);
        setReady(true);
      } catch (e) {
        if (live) setError(e.message || 'Unable to load iDrive content');
      }
    };
    initialise();

    const onProgress = (event) => {
      const next = event.detail || readProgress();
      setProgress({...next});
    };
    const onAppearance = (event) => {
      const native = event.detail?.theme || document.documentElement.dataset.theme;
      const next = native === 'light' || native === 'daylight' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    const onStorage = () => { const preferred = localStorage.getItem('idrive-theme') || (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'); document.documentElement.dataset.theme = preferred; setTheme(preferred); };
    window.addEventListener('idrive:progress',onProgress);
    window.addEventListener('ibx:change',onAppearance);
    window.addEventListener('storage',onStorage);
    return () => {
      live = false;
      window.removeEventListener('idrive:progress',onProgress);
      window.removeEventListener('ibx:change',onAppearance);
      window.removeEventListener('storage',onStorage);
    };
  },[]);

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    let live = true;
    get('/api/profile').then(p => { if (live) setProfile(p); }).catch(() => {});
    return () => { live = false; };
  },[user?.id]);

  const value = useMemo(() => {
    const state = {...content,outline,progress,user,profile,authConfig,version,isAdmin:user?.role === 'admin'};
    return {
      ready,error,revision,language,theme,state,
      saveProfile: async (patch) => { const next = await put('/api/profile',patch); setProfile(next); return next; },
      setLanguage:(next) => {
        if (!supported.includes(next)) return;
        setLanguageState(next);
        document.documentElement.lang = ({'ta-en':'ta','hi-en':'hi','kn-en':'kn','te-en':'te'}[next] || (next==='both'?'ml':next));
        const p = {...readProgress(),lang:next,langSet:true};
        writeProgress(p);
        setProgress(p);
        const url = new URL(location.href);
        url.searchParams.set('lang',next);
        history.replaceState({},'',url);
        if (user) put('/api/progress',{data:p,version}).then(r=>setVersion(r.version || version)).catch(()=>{});
      },
      setTheme:() => {
        const next = theme === 'light' ? 'dark' : 'light';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('idrive-theme',next); } catch {}
        setTheme(next);
        window.dispatchEvent(new CustomEvent('idrive:theme',{detail:{theme:next}}));
      },
      signIn:() => {
        const next = location.origin + location.pathname + location.search + location.hash;
        let chosen = theme === 'light' ? 'daylight' : 'aurora';
        try { chosen = window.IBX?.get?.().t || chosen; } catch {}
        location.assign('https://iauth.ibhax.com/sso/login?app=idrive&theme='+encodeURIComponent(chosen)+'&next='+encodeURIComponent(next));
      },
      signOut:async () => {
        setProgressSync(false,0);
        try { await post('/api/auth/logout',{}); } catch {}
        storeToken('');
        storeUser(null);
        setUser(null);
        location.assign('https://iauth.ibhax.com/sso/logout?return='+encodeURIComponent(location.origin+'/'));
      },
      deleteAccount:async () => {
        setProgressSync(false,0);
        const headers = token() ? {Authorization:'Bearer '+token()} : {};
        const response = await fetch('/api/auth/me',{method:'DELETE',credentials:'same-origin',headers});
        if (!response.ok) throw new Error('Account deletion was not completed.');
        storeToken('');storeUser(null);setUser(null);
        location.assign('https://iauth.ibhax.com/sso/logout?return='+encodeURIComponent(location.origin+'/'));
      },
      refresh:() => setRevision(v=>v+1),
      updateProgress:(next) => setProgress({...next})
    };
  },[ready,error,revision,language,theme,content,outline,progress,user,profile,authConfig,version]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

function mergeProgress(local,remote) {
  const base = {...local,...remote};
  for (const key of ['seen','box','wrong','days','hz','lab','gm']) {
    const out = {...(local[key]||{})};
    for (const [k,v] of Object.entries(remote[key]||{})) out[k] = Math.max(Number(out[k]||0),Number(v||0));
    base[key] = out;
  }
  base.les = {...(local.les||{}),...(remote.les||{})};
  for (const [id,entry] of Object.entries(local.les||{})) {
    const previous = base.les[id] || {};
    base.les[id] = {...previous,...entry,d:!!(previous.d||entry.d),s:Math.max(previous.s||0,entry.s||0)};
  }
  base.bm = {...(local.bm||{}),...(remote.bm||{})};
  base.rec = [...new Set([...(local.rec||[]),...(remote.rec||[])])].slice(0,8);
  base.mock = {
    taken:Math.max(local.mock?.taken||0,remote.mock?.taken||0),
    passed:Math.max(local.mock?.passed||0,remote.mock?.passed||0),
    best:Math.max(local.mock?.best||0,remote.mock?.best||0)
  };
  base.tq = {...(local.tq||{})};
  for (const [key,val] of Object.entries(remote.tq||{})) {
    const old = base.tq[key] || [0,0];
    base.tq[key] = [Math.max(old[0]||0,val[0]||0),Math.max(old[1]||0,val[1]||0)];
  }
  base.lang = local.lang || remote.lang || 'en';
  base.secs = Math.max(local.secs||0,remote.secs||0);
  base.v = Math.max(local.v||1,remote.v||1);
  return base;
}
export const useApp = () => useContext(AppContext);
