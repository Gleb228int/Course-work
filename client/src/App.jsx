import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './components/RouteGuards.jsx';
import Layout from './components/Layout.jsx';
import Spinner from './components/Spinner.jsx';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import { CreateMediaPage, EditMediaPage } from './pages/MediaFormPage.jsx';
import MediaDetailsPage from './pages/MediaDetailsPage.jsx';

// «Ліниве» завантаження сторінки графа: бібліотека графа (з d3) важить більше половини всього коду.
// Її файл завантажується лише тоді, коли користувач уперше відкриває /graph, тому головна вантажиться швидше.
const GraphPage = lazy(() => import('./pages/GraphPage.jsx'));

function PageLoader() {
  return (
    <div className="flex justify-center py-16 text-zinc-400">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        {/* key змушує React створити форму заново при зміні режиму – поля і помилки очищаються */}
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/media/new" element={<CreateMediaPage />} />
          <Route path="/media/:id" element={<MediaDetailsPage />} />
          <Route path="/media/:id/edit" element={<EditMediaPage />} />
          <Route path="/graph" element={<Suspense fallback={<PageLoader />}><GraphPage /></Suspense>} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
