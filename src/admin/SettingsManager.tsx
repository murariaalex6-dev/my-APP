import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { SiteSetting } from '../types/database';
import {
  deleteSiteSettingAdmin,
  fetchAllSiteSettingsAdmin,
  upsertSiteSettingAdmin,
} from '../lib/profile';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

export const SettingsManager: React.FC = () => {
  const [settings, setSettings] = useState<SiteSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [keyInput, setKeyInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setSettings(await fetchAllSiteSettingsAdmin());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load site settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      let parsedValue: unknown = valueInput;
      try {
        parsedValue = JSON.parse(valueInput);
      } catch {
        parsedValue = valueInput;
      }

      await upsertSiteSettingAdmin({
        key: keyInput,
        value: parsedValue,
        is_public: isPublic,
        description,
      });

      setKeyInput('');
      setValueInput('');
      setDescription('');
      setNotice('Site setting saved.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save setting.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (key: string) => {
    if (!window.confirm(`Delete setting "${key}"?`)) return;
    try {
      await deleteSiteSettingAdmin(key);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete setting.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <PageMeta title="Site Settings — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Configuration
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Site Settings
        </h1>
        <p className="text-sm text-[#52607D]">
          Manage public presentation configuration stored in{' '}
          <code className="font-mono text-xs text-[#245BFF]">site_settings</code>. Only keys marked public are exposed to visitors.
        </p>
        <p className="text-xs text-[#52607D]">
          Looking to upload or change the studio logo?{' '}
          <Link
            to="/admin/profile"
            className="inline-flex items-center gap-1 font-semibold text-[#245BFF] hover:underline"
          >
            <span>Open Profile &amp; Logo Editor</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </Link>
        </p>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 rounded-xl bg-[#DCE8FF]/60 border border-[#245BFF]/25 text-sm text-[#101D40] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#245BFF]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <GlassSpotlight className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="font-display text-xl font-medium text-[#101D40]">
            Create or Update Setting
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              placeholder="Key (e.g. hero_statement)"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm font-mono text-[#171C2B]"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
          </div>
          <textarea
            rows={3}
            required
            placeholder="Value (string or valid JSON)"
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm font-mono text-[#171C2B]"
          />
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="accent-[#245BFF] w-4 h-4"
            />
            <span className="text-xs text-[#101D40]">Publicly readable (is_public = true)</span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save Setting'}</span>
          </button>
        </form>
      </GlassSpotlight>

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Site Settings" />
      ) : settings.length === 0 ? (
        <GlassSpotlight className="p-8 text-center text-sm text-[#52607D]">
          No site settings stored yet. Frontend defaults are currently active.
        </GlassSpotlight>
      ) : (
        <GlassSpotlight className="divide-y divide-[#245BFF]/10">
          {settings.map((item) => (
            <div
              key={item.key}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-mono font-medium text-[#101D40]">
                  {item.key}{' '}
                  <span className="font-sans text-xs font-normal text-[#245BFF]">
                    ({item.is_public ? 'Public' : 'Private'})
                  </span>
                </p>
                <p className="text-xs font-mono text-[#171C2B]/80 break-all">
                  {typeof item.value === 'string'
                    ? item.value
                    : JSON.stringify(item.value)}
                </p>
                {item.description && (
                  <p className="text-xs text-[#52607D]">{item.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setKeyInput(item.key);
                    setValueInput(
                      typeof item.value === 'string'
                        ? item.value
                        : JSON.stringify(item.value)
                    );
                    setDescription(item.description || '');
                    setIsPublic(item.is_public);
                  }}
                  className="px-3 py-1.5 border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.key)}
                  className="p-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </GlassSpotlight>
      )}
    </div>
  );
};
