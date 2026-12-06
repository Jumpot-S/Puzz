import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import App from './App';
import { AppProvider } from './components/AppContext';
import './index.css';

void navigator.storage?.persist?.().catch(() => {});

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
