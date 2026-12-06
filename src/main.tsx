import './polyfills';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import App from './App';
import { AppProvider } from './components/AppContext';
import './index.css';

import { db } from './services/db';

// เปิดฐานข้อมูลไม่ได้ (เช่นโหมดส่วนตัวของ Safari) ให้บอกผู้ใช้บนจอ
db.open().catch((e: unknown) => {
  const d = document.createElement('p');
  d.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#c2366b;color:#fff;padding:8px;z-index:99;font:14px sans-serif';
  d.textContent = 'เปิดที่เก็บข้อมูลไม่ได้ (' + String((e as Error)?.name) + ') ปิดโหมดส่วนตัวหรือเปิดผ่านไอคอนบนหน้าจอโฮม';
  document.body.append(d);
});
void navigator.storage?.persist?.().catch(() => {});

window.bootStep?.('rendering', 80, 'กำลังเปิดหน้าแรก…');
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <AppProvider>
          <App />
        </AppProvider>
      </HashRouter>
    </MotionConfig>
  </StrictMode>,
);
