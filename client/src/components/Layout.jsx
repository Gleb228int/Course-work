import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';

function Layout() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 2xl:max-w-screen-2xl">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
