import React, { useState } from 'react';
import { DownloadSimple, Moon, Sun } from '@phosphor-icons/react';
import { api, ApiError } from '../lib/api';
import { triggerBlobDownload } from '../lib/exporters';
import { PAGE_FORMATS, type PageFormatId, type UserPreferences, type UserProfile } from '../types';

export function SettingsPage({
  user,
  preferences,
  onUserUpdated,
  onPrefsUpdated,
  onNotify,
}: {
  user: UserProfile;
  preferences: UserPreferences;
  onUserUpdated: (user: UserProfile) => void;
  onPrefsUpdated: (prefs: UserPreferences) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [name, setName] = useState(user.name);
  const [studioName, setStudioName] = useState(user.studioName || '');
  const [role, setRole] = useState(user.role || 'Editorial Designer');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({ name: name.trim(), studioName: studioName.trim(), role: role.trim() });
      onUserUpdated(res.user);
      onNotify('success', 'Profile details saved.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onNotify('error', 'New password must be at least 8 characters long.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('success', 'Password updated.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handlePref = async (patch: Partial<UserPreferences>) => {
    try {
      const res = await api.updatePreferences(patch);
      onPrefsUpdated(res.preferences);
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not save preference.');
    }
  };

  const handleBackup = async () => {
    try {
      const backup = await api.downloadWorkspaceBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      triggerBlobDownload(blob, `layoutlab_workspace_backup_${new Date().toISOString().slice(0, 10)}.json`);
      onNotify('success', 'Workspace backup downloaded.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Could not create workspace backup.');
    }
  };

  return (
    <div className="space-y-10 max-w-[780px]">
      <div>
        <p className="caption-3 text-[var(--text-accent)] mb-1">Settings</p>
        <h1 className="heading-3 text-[var(--text-primary)]">Profile and studio preferences</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-1">
          Configure editor defaults, theme contrast, password protection, and full JSON backups.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleProfileSave}
        className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-4"
      >
        <h2 className="heading-6 text-[var(--text-primary)]">Editorial profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Display name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-editorial w-full" />
          </label>
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Role</span>
            <input type="text" value={role} onChange={(e) => setRole(e.target.value)} className="input-editorial w-full" />
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Studio name</span>
            <input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className="input-editorial w-full" />
          </label>
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Email address</span>
            <input type="email" value={user.email} disabled className="input-editorial w-full opacity-65" />
          </label>
        </div>
        <div className="pt-2">
          <button type="submit" disabled={savingProfile} className="btn-editorial-primary button-sm cursor-pointer">
            {savingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Studio Preferences */}
      <section className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-5">
        <h2 className="heading-6 text-[var(--text-primary)]">Editor defaults</h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="body-4 text-[var(--text-primary)]">Interface theme</p>
            <p className="caption-5 text-[var(--text-tertiary)]">Switch between warm Paper light mode and darkroom contrast.</p>
          </div>
          <button
            type="button"
            onClick={() => handlePref({ theme: preferences.theme === 'light' ? 'dark' : 'light' })}
            className="btn-editorial-secondary button-sm inline-flex items-center gap-2 cursor-pointer"
          >
            {preferences.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            {preferences.theme === 'light' ? 'Darkroom' : 'Paper Light'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Default page format</span>
            <select
              value={preferences.defaultFormatId}
              onChange={(e) => handlePref({ defaultFormatId: e.target.value as PageFormatId })}
              className="input-editorial w-full"
            >
              {PAGE_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="title-5 text-[var(--text-primary)] block mb-1">Snap distance (px)</span>
            <input
              type="number"
              min={2}
              max={20}
              value={preferences.snapThreshold}
              onChange={(e) => handlePref({ snapThreshold: Number(e.target.value) || 6 })}
              className="input-editorial w-full font-mono-num"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 body-5 text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.showGridByDefault}
              onChange={(e) => handlePref({ showGridByDefault: e.target.checked })}
              className="accent-[#D6533D]"
            />
            Show grid overlay by default
          </label>
          <label className="inline-flex items-center gap-2 body-5 text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.showRulersByDefault}
              onChange={(e) => handlePref({ showRulersByDefault: e.target.checked })}
              className="accent-[#D6533D]"
            />
            Show canvas rulers
          </label>
          <label className="inline-flex items-center gap-2 body-5 text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.snapEnabled}
              onChange={(e) => handlePref({ snapEnabled: e.target.checked })}
              className="accent-[#D6533D]"
            />
            Enable smart snapping
          </label>
        </div>
      </section>

      {/* Password Change */}
      {!user.isGuest && (
        <form
          onSubmit={handlePasswordChange}
          className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 space-y-4"
        >
          <h2 className="heading-6 text-[var(--text-primary)]">Change password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="title-5 text-[var(--text-primary)] block mb-1">Current password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-editorial w-full"
              />
            </label>
            <label className="block">
              <span className="title-5 text-[var(--text-primary)] block mb-1">New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="input-editorial w-full"
              />
            </label>
          </div>
          <button type="submit" disabled={savingPassword} className="btn-editorial-secondary button-sm cursor-pointer">
            {savingPassword ? 'Updating...' : 'Update password'}
          </button>
        </form>
      )}

      {/* Workspace Backup */}
      <section className="bg-[var(--surface-primary)] border border-[var(--border-primary)] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="heading-6 text-[var(--text-primary)]">Local JSON backup</h2>
          <p className="body-6 text-[var(--text-secondary)]">
            Download all publications, pages, elements, preferences, and design systems as a single JSON archive.
          </p>
        </div>
        <button
          type="button"
          onClick={handleBackup}
          className="btn-editorial-secondary button-sm inline-flex items-center gap-2 cursor-pointer"
        >
          <DownloadSimple size={16} />
          Download backup
        </button>
      </section>
    </div>
  );
}
