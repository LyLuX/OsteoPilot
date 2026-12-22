import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import useOutsideClick from '../components/useOutsideClick.js';
import { navigation } from './navigation.js';

export function NavIcon({ path }) {
  return (
    <svg
      aria-hidden="true"
      className="flex-shrink-0"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
export default function SidebarNavigation({ close, theme }) {
  const { can } = useAuth();
  const { pathname } = useLocation();
  const instanceId = useId();
  const groups = navigation
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => can(item.permission) || (item.anyPermission && can(item.anyPermission)),
      ),
    }))
    .filter((group) => group.items.length || (group.key === 'administration' && theme));
  const current = groups.find((group) =>
    group.items.some((item) => pathname === item.path || pathname.startsWith(item.path + '/')),
  )?.label;
  const [openGroup, setOpenGroup] = useState(current);
  const expandedGroup = useRef(null);
  useOutsideClick(expandedGroup, Boolean(openGroup), () => setOpenGroup(undefined));
  useEffect(() => {
    setOpenGroup(current);
  }, [pathname, current]);
  const allItems = groups.flatMap((group) => group.items);
  const link = (item) => (
    <NavLink
      end={allItems.some((other) => other.path.startsWith(item.path + '/'))}
      to={item.path}
      key={item.path}
      onClick={close}
    >
      <NavIcon path={item.icon} />
      {item.label}
    </NavLink>
  );
  return (
    <div className="sidebar-navigation">
      {groups.map((group) => {
        if (group.direct)
          return (
            <div className="nav-group" key={group.label}>
              {group.items.map(link)}
            </div>
          );
        const expanded = openGroup === group.label;
        const id = instanceId + '-' + group.key;
        return (
          <div
            ref={expanded ? expandedGroup : null}
            className={'nav-group nav-' + group.key + (current === group.label ? ' current' : '')}
            key={group.label}
          >
            <button
              type="button"
              className="nav-group-toggle"
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => setOpenGroup(expanded ? undefined : group.label)}
            >
              <NavIcon path={group.icon} />
              <span className="nav-group-label">{group.label}</span>
              <span className="nav-chevron" aria-hidden="true" />
            </button>
            <div className="nav-submenu" id={id} hidden={!expanded}>
              {group.items.map(link)}
              {group.key === 'administration' && theme && (
                <button type="button" className="theme-toggle" onClick={theme.toggle}>
                  <NavIcon
                    path={
                      theme.dark
                        ? 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5'
                        : 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z'
                    }
                  />
                  <span className="me-auto">{theme.dark ? 'Thème clair' : 'Thème sombre'}</span>
                  <NavIcon path="M3 8h18l-4-4M21 16H3l4 4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
