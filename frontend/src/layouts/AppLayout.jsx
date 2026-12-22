import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useTheme } from './useTheme.jsx';
import { navigation } from './navigation.js';
import SidebarNavigation, { NavIcon } from './SidebarNavigation.jsx';
import { useTask } from '../components/shared.jsx';
import metadata from '../../package.json';
import { PageHeadingContext } from '../components/PageHeadingContext.js';
const shortcuts = navigation.flatMap((group) => group.items).filter((item) => item.shortcut);
function BrandIdentity() {
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <img className="brand-mark" src="/osteopilot-mark.svg" alt="" width="38" height="38" />
      OstéoPilot
    </span>
  );
}
export default function AppLayout({ now = new Date() }) {
  const [heading, setHeading] = useState('');
  const date = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const auth = useAuth();
  const theme = useTheme(auth.user.id, auth.can('theme.toggle'));
  const task = useTask();
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const menu = useRef(null);
  const shell = useRef(null);
  const location = useLocation();
  useEffect(() => {
    const container = shell.current;
    const closeOutside = (event) => {
      for (const details of container.querySelectorAll('details[open]')) {
        if (!details.contains(event.target)) details.open = false;
      }
    };
    document.addEventListener('click', closeOutside, true);
    return () => document.removeEventListener('click', closeOutside, true);
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const node = dialog.current;
    if (open && !node.open) node.showModal();
    if (!open && node.open) {
      node.close();
      menu.current?.focus();
    }
  }, [open]);
  return (
    <div className="app-shell" ref={shell}>
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      <aside className="sidebar d-none d-lg-block sticky-top border-end overflow-y-auto">
        <div className="brand">
          <BrandIdentity />
        </div>
        <nav aria-label="Navigation principale">
          <SidebarNavigation theme={theme} />
        </nav>
      </aside>
      <dialog
        className="mobile-menu"
        ref={dialog}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          const { clientX, clientY } = event;
          if (clientX < left || clientX > right || clientY < top || clientY > bottom)
            setOpen(false);
        }}
        onCancel={() => setOpen(false)}
        aria-label="Navigation principale"
      >
        <div className="brand">
          <BrandIdentity />
          <button
            className="btn btn-outline-light"
            onClick={() => setOpen(false)}
            aria-label="Fermer le menu"
          >
            ×
          </button>
        </div>
        <nav>
          <SidebarNavigation theme={theme} close={() => setOpen(false)} />
        </nav>
      </dialog>
      <div className="workspace d-flex flex-column">
        <nav
          aria-label="Accès rapide"
          className="quick-nav d-flex d-lg-none fixed-bottom border-top"
        >
          {shortcuts.map(
            (item) =>
              auth.can(item.permission) && (
                <NavLink key={item.path} to={item.path} end>
                  <NavIcon path={item.icon} />
                  {item.shortcut}
                </NavLink>
              ),
          )}

          <button
            ref={menu}
            className="border-0"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <NavIcon path="M3 5h18M3 12h18M3 19h18" /> Menu
          </button>
        </nav>
        <header className="topbar d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="brand d-lg-none">
            <BrandIdentity />
          </div>
          <span className="topbar-label visually-hidden">
            {heading || 'OstéoPilot'}
            <span className="topbar-separator" aria-hidden="true">
              {' '}
              ·{' '}
            </span>
            <time>{date}</time>
          </span>
          <details className="account">
            <summary className="d-flex align-items-center gap-2">
              <span className="avatar d-grid rounded-circle tone-success" aria-hidden="true">
                {auth.user.firstName.slice(0, 1)}
                {auth.user.lastName.slice(0, 1)}
              </span>
              <span className="d-none d-lg-inline text-break">
                {auth.user.firstName} {auth.user.lastName}
              </span>
              <span aria-hidden="true" className="nav-chevron ms-auto d-none d-lg-block" />
              <span className="visually-hidden">Mon compte</span>
            </summary>
            <button
              className="btn btn-outline-danger"
              disabled={task.busy}
              onClick={() => task.run(auth.logout, 'Vous êtes déconnecté.', 'danger')}
            >
              Déconnexion
            </button>
          </details>
        </header>
        <main className="flex-grow-1" id="main-content" tabIndex={-1}>
          <PageHeadingContext.Provider value={setHeading}>
            <Outlet />
          </PageHeadingContext.Provider>
        </main>
        <footer>OstéoPilot · v{metadata.version}</footer>
      </div>
    </div>
  );
}
