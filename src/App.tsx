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
    notify('success', `Created "${res.publication.title}".`);
  };

  const handleUseTemplate = async (tpl: PublicationTemplate) => {
    try {
      const res = await api.createPublication({
        title: `${tpl.name} Edition`,
        category: tpl.category,
        formatId: tpl.formatId,
        templateId: tpl.id,
      });
      await refreshWorkspace();
      navigate(`/editor/${res.publication.id}`);
      notify('success', `Opened "${res.publication.title}" from template.`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not create publication from template.');
    }
  };

  const handleDuplicatePub = async (id: string) => {
    try {
      const res = await api.duplicatePublication(id);
      await refreshWorkspace();
      notify('success', `Duplicated as "${res.publication.title}".`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not duplicate publication.');
    }
  };

  const handleDeletePub = async (id: string) => {
    try {
      await api.deletePublication(id);
      await refreshWorkspace();
      notify('success', 'Publication removed.');
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not delete publication.');
    }
  };

  const handleExportJson = async (id: string, title: string) => {
    try {
      const bundle = await api.exportPublicationJson(id);
      downloadJsonBundle(bundle, title);
      notify('success', `Exported JSON bundle for "${title}".`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not export JSON.');
    }
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.importPublicationJson(parsed);
      await refreshWorkspace();
      notify('success', `Imported "${res.publication.title}".`);
      navigate(`/editor/${res.publication.id}`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Invalid JSON project file.');
    }
  };

  const handleSaveDesignSystem = async (ds: DesignSystem) => {
    try {
      const res = await api.updateDesignSystem(ds.id, ds);
      setDesignSystems((prev) => prev.map((x) => (x.id === ds.id ? res.designSystem : x)));
      notify('success', `Saved "${res.designSystem.name}".`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not save design system.');
    }
  };

  const handleCreateDesignSystem = async (name: string) => {
    try {
      const res = await api.createDesignSystem(name);
      setDesignSystems((prev) => [...prev, res.designSystem]);
      notify('success', `Created "${res.designSystem.name}".`);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Could not create design system.');
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center">
        <p className="caption-2 text-[var(--text-tertiary)]">Loading LayoutLab...</p>
      </div>
    );
  }

  // Public Info Pages
  if (path === '/privacy') {
    return <InfoPage type="privacy" onBackHome={() => navigate('/')} />;
  }
  if (path === '/terms') {
    return <InfoPage type="terms" onBackHome={() => navigate('/')} />;
  }

  // Landing Page
  if (path === '/') {
    return (
      <>
        <LandingPage
          templates={templates}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isAuthenticated={Boolean(user)}
          onOpenStudio={() => navigate(user ? '/dashboard' : '/login')}
          onOpenLogin={() => navigate('/login')}
          onOpenRegister={() => navigate('/register')}
          onNavigate={navigate}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Auth Routes
  if (path === '/login' || path === '/register') {
    return (
      <>
        <AuthPage
          mode={path === '/register' ? 'register' : 'login'}
          onSwitchMode={(next) => navigate(next === 'register' ? '/register' : '/login', true)}
          onSuccess={handleAuthSuccess}
          onBackHome={() => navigate('/')}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Protected routes check
  const isProtected =
    path === '/dashboard' ||
    path === '/projects' ||
    path === '/templates' ||
    path === '/design-system' ||
    path === '/settings' ||
    path.startsWith('/editor/');

  if (isProtected && !user) {
    return (
      <>
        <AuthPage
          mode="login"
          onSwitchMode={(next) => navigate(next === 'register' ? '/register' : '/login', true)}
          onSuccess={handleAuthSuccess}
          onBackHome={() => navigate('/')}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Editorial Canvas Editor Route
  if (path.startsWith('/editor/') && user) {
    const pubId = decodeURIComponent(path.replace('/editor/', '').split('/')[0]);
    return (
      <>
        <EditorPage
          publicationId={pubId}
          templates={templates}
          designSystems={designSystems}
          preferences={{ ...preferences, theme }}
          onToggleTheme={handleToggleTheme}
          onBackDashboard={() => {
            void refreshWorkspace();
            navigate('/dashboard');
          }}
          onNotify={notify}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Workspace Shell Views
  if (
    user &&
    (path === '/dashboard' ||
      path === '/projects' ||
      path === '/templates' ||
      path === '/design-system' ||
      path === '/settings')
  ) {
    const view: WorkspaceView =
      path === '/projects'
        ? 'projects'
        : path === '/templates'
        ? 'templates'
        : path === '/design-system'
        ? 'design-system'
        : path === '/settings'
        ? 'settings'
        : 'dashboard';

    return (
      <>
        <WorkspaceShell
          activeView={view}
          user={user}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSelectView={(v) => navigate(`/${v}`)}
          onNewPublication={() => setShowNewModal(true)}
          onLogout={handleLogout}
          onGoHome={() => navigate('/')}
        >
          {view === 'dashboard' && (
            <DashboardPage
              user={user}
              publications={publications}
              templates={templates}
              activity={activity}
              loading={loadingWorkspace}
              onOpenEditor={(id) => navigate(`/editor/${id}`)}
              onNewPublication={() => setShowNewModal(true)}
              onUseTemplate={handleUseTemplate}
              onViewAllProjects={() => navigate('/projects')}
              onViewAllTemplates={() => navigate('/templates')}
            />
          )}

          {view === 'projects' && (
            <ProjectsPage
              publications={publications}
              onOpenEditor={(id) => navigate(`/editor/${id}`)}
              onNewPublication={() => setShowNewModal(true)}
              onDuplicate={handleDuplicatePub}
              onDelete={handleDeletePub}
              onExportJson={handleExportJson}
              onImportJsonFile={handleImportJsonFile}
              onBrowseTemplates={() => navigate('/templates')}
            />
          )}

          {view === 'templates' && (
            <TemplatesPage templates={templates} onUseTemplate={handleUseTemplate} />
          )}

          {view === 'design-system' && (
            <DesignSystemPage
              systems={designSystems}
              onSaveSystem={handleSaveDesignSystem}
              onCreateSystem={handleCreateDesignSystem}
            />
          )}

          {view === 'settings' && (
            <SettingsPage
              user={user}
              preferences={{ ...preferences, theme }}
              onUserUpdated={setUser}
              onPrefsUpdated={(p) => {
                setPreferences(p);
                setTheme(p.theme);
              }}
              onNotify={(type, msg) => notify(type, msg)}
            />
          )}
        </WorkspaceShell>

        {showNewModal && (
          <NewPublicationModal
            onClose={() => setShowNewModal(false)}
            onCreate={handleCreatePublication}
          />
        )}

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return <InfoPage type="404" onBackHome={() => navigate('/')} />;
}
