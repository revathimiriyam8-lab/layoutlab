import React, { useCallback, useEffect, useState } from 'react';
import { ToastBanner } from './components/BrandMark';
import { NewPublicationModal, WorkspaceShell, type WorkspaceView } from './components/WorkspaceShell';
import { api, ApiError, type EnrichedPublication } from './lib/api';
import { downloadJsonBundle } from './lib/exporters';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { EditorPage } from './pages/EditorPage';
import { InfoPage } from './pages/InfoPages';
import { LandingPage } from './pages/LandingPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import type {
  ActivityItem,
  DesignSystem,
  PageFormatId,
  PublicationCategory,
  PublicationTemplate,
  UserPreferences,
  UserProfile,
} from './types';

function readRoute(): string {
  return window.location.pathname || '/';
}

const DEFAULT_PREFS: UserPreferences = {
  userId: '',
  theme: 'light',
  defaultFormatId: 'magazine-a4',
  showGridByDefault: true,
  showRulersByDefault: true,
  snapEnabled: true,
  snapThreshold: 6,
  autosaveSeconds: 4,
  updatedAt: new Date().toISOString(),
};

export default function App() {
  const [path, setPath] = useState<string>(readRoute);
  const [booting, setBooting] = useState(true);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [templates, setTemplates] = useState<PublicationTemplate[]>([]);
  const [publications, setPublications] = useState<EnrichedPublication[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [designSystems, setDesignSystems] = useState<DesignSystem[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [showNewModal, setShowNewModal] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  // Browser history sync
  useEffect(() => {
    const onPop = () => setPath(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (replace) window.history.replaceState({}, '', nextPath);
    else window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  // Load templates & current session on boot
  useEffect(() => {
    let active = true;
    Promise.all([
      api.getTemplates().catch(() => ({ templates: [] as PublicationTemplate[] })),
      api.me().catch(() => ({ user: null, preferences: null })),
    ])
      .then(([tplRes, meRes]) => {
        if (!active) return;
        setTemplates(tplRes.templates);
        if (meRes.user) {
          setUser(meRes.user);
          if (meRes.preferences) {
            setPreferences(meRes.preferences);
            setTheme(meRes.preferences.theme);
          }
        }
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!user) return;
    setLoadingWorkspace(true);
    try {
      const [pubRes, actRes, dsRes] = await Promise.all([
        api.listPublications(),
        api.getActivity(),
        api.listDesignSystems(),
      ]);
      setPublications(pubRes.publications);
      setActivity(actRes.activity);
      setDesignSystems(dsRes.designSystems);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not refresh workspace.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (user) {
      void refreshWorkspace();
    } else {
      setPublications([]);
      setActivity([]);
      setDesignSystems([]);
    }
  }, [user, refreshWorkspace]);

  const handleToggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    setPreferences((p) => ({ ...p, theme: next }));
    if (user) {
      try {
        await api.updatePreferences({ theme: next });
      } catch {
        // Ignore transient pref sync failure
      }
    }
  };

  const handleAuthSuccess = (nextUser: UserProfile, nextPrefs: UserPreferences) => {
    setUser(nextUser);
    setPreferences(nextPrefs);
    setTheme(nextPrefs.theme);
    navigate('/dashboard', true);
    notify('success', `Welcome to LayoutLab, ${nextUser.name.split(' ')[0]}.`);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local state regardless
    }
    setUser(null);
    navigate('/', true);
    notify('info', 'Signed out of LayoutLab.');
  };

  const handleCreatePublication = async (payload: {
    title: string;
    subtitle: string;
    category: PublicationCategory;
    formatId: PageFormatId;
    issueNumber: string;
  }) => {
    const res = await api.createPublication(payload);
    await refreshWorkspace();
    navigate(`/editor/${res.publication.id}`);
