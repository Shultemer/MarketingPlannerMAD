import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const UserContext = createContext(null);

// Role permissions — display only, actual enforcement is server-side
export const ROLE_PERMISSIONS = {
  admin: {
    label: 'Administrador', colorDot: 'bg-red-500', badge: 'bg-red-100 text-red-700',
    canEdit: true, canDelete: true, canManageTeam: true,
    canViewAll: true, canUpload: true, canAssignTasks: true,
    navItems: ['/', '/campaigns', '/materials', '/checklists', '/products', '/tasks', '/settings'],
  },
  'diseñador': {
    label: 'Diseñador/a', colorDot: 'bg-purple-500', badge: 'bg-purple-100 text-purple-700',
    canEdit: false, canDelete: false, canManageTeam: false,
    canViewAll: false, canUpload: true, canAssignTasks: false,
    navItems: ['/', '/campaigns', '/materials', '/checklists', '/tasks'],
  },
  planificador: {
    label: 'Planificador/a', colorDot: 'bg-yellow-500', badge: 'bg-yellow-100 text-yellow-700',
    canEdit: true, canDelete: false, canManageTeam: false,
    canViewAll: true, canUpload: false, canAssignTasks: true,
    navItems: ['/', '/campaigns', '/checklists', '/products', '/tasks'],
  },
  editor: {
    label: 'Editor/a', colorDot: 'bg-blue-500', badge: 'bg-blue-100 text-blue-700',
    canEdit: true, canDelete: false, canManageTeam: false,
    canViewAll: true, canUpload: true, canAssignTasks: false,
    navItems: ['/', '/campaigns', '/materials', '/checklists', '/tasks'],
  },
};

export function getPermissions(role) {
  if (!role) return ROLE_PERMISSIONS.admin;
  const normalized = role.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ROLE_PERMISSIONS[normalized] || ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.editor;
}

export function UserProvider({ children }) {
  const [activeUser, setActiveUser] = useState(null);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const loadTeam = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const token = window.localStorage.getItem('token');
    if (!token) { setLoaded(true); return; }
    try {
      const resp = await fetch('/api/v1/team', { headers: { Authorization: `Bearer ${token}` } });
      if (!resp.ok) { setLoaded(true); return; }
      const data = await resp.json();
      if (!Array.isArray(data)) { setLoaded(true); return; }
      const nonAdmin = data.filter(m => m.is_active && m.role !== 'admin');
      setTeamMembers(nonAdmin);
      const savedId = window.localStorage.getItem('activeUserId');
      if (savedId) {
        const found = nonAdmin.find(m => String(m.id) === savedId);
        if (found) setActiveUser(found);
        else window.localStorage.removeItem('activeUserId');
      }
    } catch {}
    finally { setLoaded(true); }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadTeam, 300);
    return () => clearTimeout(timer);
  }, [loadTeam]);

  function switchUser(user) {
    setActiveUser(user);
    if (user) window.localStorage.setItem('activeUserId', String(user.id));
    else window.localStorage.removeItem('activeUserId');
  }

  function reloadTeam() { loadTeam(); }

  const permissions = activeUser ? getPermissions(activeUser.role) : ROLE_PERMISSIONS.admin;

  return (
    <UserContext.Provider value={{ activeUser, switchUser, teamMembers, permissions, reloadTeam, loaded }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() { return useContext(UserContext); }
