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
