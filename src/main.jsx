import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from './context/AppContext';
import './styles.css';
import './automotive/theme.css';

// iDrive uses the IbhaX Automotive theme: leather, brushed metal, amber LEDs.
document.documentElement.classList.add('idrive-auto');

async function loadStyle(href) {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = href;
    link.onload = resolve; link.onerror = resolve;
    document.head.appendChild(link);
  });
}
async function loadScript(src, attributes = {}) {
  return new Promise((resolve) => {
    const script = document.createElement('script'); script.src = src;
    for (const [key, value] of Object.entries(attributes)) script.setAttribute(key, value);
    script.onload = resolve; script.onerror = resolve;
    document.head.appendChild(script);
  });
}
async function bootstrap() {
  await loadStyle('/static/ds/ibhax-ds.css');
  await loadScript('/static/js/theme-init.js');
  await loadScript('/static/ds/ibhax-ds.js', {'data-app':'idrive'});
  // Keep the React application styles above the shared component defaults.
  document.querySelectorAll('link[rel=\"stylesheet\"][href*=\"/assets/\"]').forEach(link=>document.head.appendChild(link));
  createRoot(document.getElementById('root')).render(<React.StrictMode><AppProvider><App/></AppProvider></React.StrictMode>);
}
bootstrap();
