import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Category } from '../types/database';
import {
  createCategory,
  deleteCategory,
  fetchAllCategoriesAdmin,
  slugify,
  updateCategory,
} from '../lib/artworks';
import { BUCKETS, getPublicStorageUrl, uploadSiteAsset } from '../lib/storage';
import { StorageUploadField } from '../components/dashboard/StorageUploadField';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

export const CategoryManager: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setCategories(await fetchAllCategoriesAdmin());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setCoverPath(null);
    setIsActive(true);
    setFormOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setCoverPath(cat.cover_image_path);
    setIsActive(cat.is_active);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          description: description.trim() || null,
          cover_image_path: coverPath,
          is_active: isActive,
        });
        setNotice(`Updated category "${name.trim()}".`);
      } else {
        await createCategory({
          name: name.trim(),
          slug: slug.trim() || slugify(name),
          description: description.trim() || null,
          cover_image_path: coverPath,
          sort_order: categories.length,
          is_active: isActive,
        });
        setNotice(`Created category "${name.trim()}".`);
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      await updateCategory(cat.id, { is_active: !cat.is_active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    try {
      await Promise.all([
        updateCategory(categories[index].id, { sort_order: target }),
        updateCategory(categories[target].id, { sort_order: index }),
      ]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder categories.');
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      setNotice(`Deleted "${cat.name}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  return (
    <div className="space-y-8">
      <PageMeta title="Categories — Studio Portal" />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245BFF]/12 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
            Collections
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40] mt-1">
            Categories
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Category</span>
        </button>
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

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Collections" />
      ) : categories.length === 0 ? (
        <GlassSpotlight className="p-10 text-center space-y-2">
          <p className="font-display text-2xl text-[#101D40]">No collections yet</p>
          <p className="text-sm text-[#52607D]">
            Create exhibition categories such as Portraiture, Graphite Studies, or Charcoal Works.
          </p>
        </GlassSpotlight>
      ) : (
        <GlassSpotlight className="divide-y divide-[#245BFF]/10">
          {categories.map((cat, idx) => {
            const cover = getPublicStorageUrl(BUCKETS.SITE_ASSETS, cat.cover_image_path);
            return (
              <div
                key={cat.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-xl bg-[#F4F8FF] border border-[#245BFF]/12 shrink-0 overflow-hidden flex items-center justify-center">
                    {cover ? (
                      <img src={cover} alt={cat.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[10px] text-[#52607D]">No cover</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-medium text-[#101D40] truncate">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-[#52607D]">
                      <span className={cat.is_active ? 'text-[#245BFF] font-medium' : 'text-[#52607D]'}>
                        {cat.is_active ? 'Active (Public)' : 'Inactive (Hidden)'}
                      </span>
                      <span aria-hidden="true"> &middot; </span>
                      <span className="font-mono">/{cat.slug}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${cat.name} up`}
                    className="p-2 border border-[#245BFF]/16 text-[#52607D] rounded-lg disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMove(idx, 1)}
                    disabled={idx === categories.length - 1}
                    aria-label={`Move ${cat.name} down`}
                    className="p-2 border border-[#245BFF]/16 text-[#52607D] rounded-lg disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(cat)}
                    className="px-3 py-1.5 border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                  >
                    {cat.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="p-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </GlassSpotlight>
      )}

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#101D40]/30 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg bg-white/95 backdrop-blur-2xl border border-[#245BFF]/18 rounded-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#245BFF]/12 pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#101D40]">
                {editing ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close"
                className="w-9 h-9 flex items-center justify-center bg-[#F4F8FF] border border-[#245BFF]/16 rounded-xl text-[#101D40] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editing) setSlug(slugify(e.target.value));
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
                Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm font-mono text-[#171C2B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
              />
            </div>

            <StorageUploadField
              label="Category Cover Image"
              bucket={BUCKETS.SITE_ASSETS}
              currentPath={coverPath}
              onUpload={(file, cb) => uploadSiteAsset(file, 'categories', cb)}
              onChangePath={setCoverPath}
            />

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#245BFF] w-4 h-4"
              />
              <span className="text-sm text-[#101D40]">Active (visible on public site)</span>
            </label>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#245BFF]/12">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 bg-white border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
