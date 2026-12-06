import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useApp } from './components/AppContext';
import { Loader, Page, Pic, Header } from './components/ui';
import { minutesToday } from './services/progress';
import { phrase } from './services/content';
import { play } from './services/audio';

const lazyGames: Record<string, ComponentType> = Object.fromEntries(
  Object.entries(import.meta.glob<{ default: ComponentType }>('./games/*/index.tsx')).map(([path, load]) => [path.split('/')[2], lazy(load)]),
);
const Home = lazy(() => import('./pages/Home'));
const Profiles = lazy(() => import('./pages/Profiles'));
const PetPage = lazy(() => import('./pages/Pet'));
const Stickers = lazy(() => import('./pages/Stickers'));
const Parent = lazy(() => import('./pages/parent'));
const About = lazy(() => import('./pages/About'));
const StrokeEditor = lazy(() => import('./pages/StrokeEditor'));

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.installPrompt = e as Window['installPrompt'];
  window.dispatchEvent(new Event('installready'));
});

function Play() {
  const { id = '' } = useParams();
  const { profile } = useApp();
  const Game = lazyGames[id];
  const [rest, setRest] = useState(false);
  const limit = profile?.settings.limitMin ?? 0;

  // ตรวจเวลาเมื่อเข้าเกมและทุก 30 วินาที (นับรอบที่จบแล้ว + เวลาในหน้านี้)
  useEffect(() => {
    if (!profile || !limit) return;
    let used = 0;
    const entered = Date.now();
    const check = () => {
      if (used + (Date.now() - entered) / 60000 >= limit) {
        setRest(true);
        void play(phrase('rest'), { mode: 'auto' });
        clearInterval(timer);
      }
    };
    const timer = window.setInterval(check, 30000);
    void minutesToday(profile.id).then((m) => { used = m; check(); });
    return () => clearInterval(timer);
  }, [profile?.id, limit, id]);

  if (!Game) return <Navigate to="/" replace />;
  if (rest) {
    return (
      <Page>
        <Header title="พักก่อนนะ" th={phrase('rest')} />
        <div className="card flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Pic emoji="😴" size="9rem" />
          <p className="text-3xl font-bold">ได้เวลาพักแล้ว</p>
          <p className="text-xl">Time to rest. แล้วพรุ่งนี้มาเล่นกันใหม่</p>
        </div>
      </Page>
    );
  }
  return <Game key={id} />;
}

export default function App() {
  const { ready, profile } = useApp();
  const { pathname } = useLocation();
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  const young = (profile?.level ?? 9) <= 2;
  const left = profile?.settings.leftHanded;

  if (!ready) return <Loader />;
  const needProfile = !profile && !['/profiles', '/parent', '/about', '/dev/strokes'].includes(pathname);
  return (
    <div className={`${young ? 'kinder' : ''} ${left ? '[&_header]:flex-row-reverse' : ''}`}>
      {needRefresh && (
        <div className="no-print flex items-center justify-center gap-3 bg-sun p-2" role="status">
          <b>มีเวอร์ชันใหม่ (Update available)</b>
          <button className="btn" onClick={() => void updateServiceWorker(true)}>Update now</button>
        </div>
      )}
      <Suspense fallback={<Loader />}>
        {needProfile ? <Navigate to="/profiles" replace /> : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/profiles" element={<Profiles />} />
            <Route path="/play/:id" element={<Play />} />
            <Route path="/pet" element={<PetPage />} />
            <Route path="/stickers" element={<Stickers />} />
            <Route path="/parent" element={<Parent />} />
            <Route path="/about" element={<About />} />
            <Route path="/dev/strokes" element={<StrokeEditor />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </Suspense>
    </div>
  );
}
