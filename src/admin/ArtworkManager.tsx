import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Lock,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Artwork, ArtworkStatus, Category } from '../types/database';
import {
  deleteArtwork,
  fetchAllArtworksAdmin,
  fetchAllCategoriesAdmin,
  fetchPrivateAssetsAdmin,
  saveArtwork,
  slugify,
  updateArtworkSortOrder,
  updateArtworkStatus,
  upsertPrivateAssetsAdmin,
} from '../lib/artworks';
import {
  BUCKETS,
  getPublicStorageUrl,
  uploadApprovedComparisonImage,
  uploadPrivateReferenceImage,
  uploadPrivateWorkingFile,
  uploadPublicArtworkImage,
} from '../lib/storage';
import { StorageUploadField } from '../components/dashboard/StorageUploadField';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

interface OutletCtx {
  session: Session;
}

export const ArtworkManager: React.FC = () => {
  const { session } = useOutletContext<OutletCtx>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | ArtworkStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [medium, setMedium] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [year, setYear] = useState<string>(String(new Date().getFullYear()));
  const [altText, setAltText] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [existingPublishedAt, setExistingPublishedAt] = useState<string | null>(null);

  const [artworkImagePath, setArtworkImagePath] = useState<string | null>(null);
  const [comparisonImagePath, setComparisonImagePath] = useState<string | null>(null);
  const [comparisonApproved, setComparisonApproved] = useState(false);

  const [originalReferencePath, setOriginalReferencePath] = useState<string | null>(null);
  const [workingFilePaths, setWorkingFilePaths] = useState<string[]>([]);
  const [internalNotes, setInternalNotes] = useState('');
  const [uploadingWorking, setUploadingWorking] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [arts, cats] = await Promise.all([
        fetchAllArtworksAdmin(),
        fetchAllCategoriesAdmin(),
      ]);
      setArtworks(arts);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load artworks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openNewEditor = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSlugEdited(false);
    setCategoryId('');
    setDescription('');
    setMedium('');
    setDimensions('');
    setYear(String(new Date().getFullYear()));
    setAltText('');
    setIsFeatured(false);
    setSortOrder(artworks.length);
    setExistingPublishedAt(null);
    setArtworkImagePath(null);
    setComparisonImagePath(null);
    setComparisonApproved(false);
    setOriginalReferencePath(null);
    setWorkingFilePaths([]);
    setInternalNotes('');
    setEditorOpen(true);
  };

  const openEditEditor = async (art: Artwork) => {
    setEditingId(art.id);
    setTitle(art.title);
    setSlug(art.slug);
    setSlugEdited(true);
    setCategoryId(art.category_id || '');
    setDescription(art.description || '');
    setMedium(art.medium || '');
    setDimensions(art.dimensions || '');
    setYear(art.year ? String(art.year) : '');
    setAltText(art.alt_text || '');
    setIsFeatured(art.is_featured);
    setSortOrder(art.sort_order ?? 0);
    setExistingPublishedAt(art.published_at);
    setArtworkImagePath(art.artwork_image_path);
    setComparisonImagePath(art.comparison_image_path);
    setComparisonApproved(Boolean(art.comparison_image_path));
    setOriginalReferencePath(null);
    setWorkingFilePaths([]);
    setInternalNotes('');
    setEditorOpen(true);

    try {
      const priv = await fetchPrivateAssetsAdmin(art.id);
      if (priv) {
        setOriginalReferencePath(priv.original_reference_path);
        setWorkingFilePaths(priv.working_file_paths ?? []);
        setInternalNotes(priv.internal_notes || '');
      }
    } catch {
      // Non-fatal
    }
  };

  useEffect(() => {
    if (searchParams.get('new') === '1' && !loading) {
      openNewEditor();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    const editId = searchParams.get('edit');
    if (editId && artworks.length > 0) {
      const target = artworks.find((a) => a.id === editId);
      if (target) void openEditEditor(target);
      searchParams.delete('edit');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, artworks.length]);

  const handleSave = async (targetStatus: ArtworkStatus) => {
    if (saving) return;
    setError(null);
    setNotice(null);
    setSaving(true);

    try {
      const parsedYear = year.trim() ? Number(year) : null;
      if (parsedYear !== null && (Number.isNaN(parsedYear) || parsedYear < 1900 || parsedYear > 2100)) {
        throw new Error('Please enter a valid 4-digit year.');
      }

      const approvedComparisonPath =
        comparisonApproved && comparisonImagePath ? comparisonImagePath : null;

      const saved = await saveArtwork({
        id: editingId ?? undefined,
        profile_id: session.user.id,
        category_id: categoryId || null,
        title,
        slug: slug || slugify(title),
        description,
        medium,
        dimensions,
        year: parsedYear,
        artwork_image_path: artworkImagePath,
        comparison_image_path: approvedComparisonPath,
        alt_text: altText,
        is_featured: isFeatured,
        status: targetStatus,
        sort_order: sortOrder,
        existing_published_at: existingPublishedAt,
      });

      if (originalReferencePath || workingFilePaths.length > 0 || internalNotes.trim()) {
        await upsertPrivateAssetsAdmin({
          artwork_id: saved.id,
          original_reference_path: originalReferencePath,
          working_file_paths: workingFilePaths,
          internal_notes: internalNotes,
        });
      }

      setNotice(
        targetStatus === 'published'
          ? `"${saved.title}" is now published in the public gallery.`
          : `"${saved.title}" saved as ${targetStatus}.`
      );
      setEditorOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save artwork.');
    } finally {
      setSaving(false);
    }
  };

  const handleWorkingFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingWorking(true);
    setError(null);

    try {
      const uploadedPaths: string[] = [];
      for (const file of files) {
        const res = await uploadPrivateWorkingFile(file);
        uploadedPaths.push(res.path);
      }
      setWorkingFilePaths((prev) => [...prev, ...uploadedPaths]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload working file.');
    } finally {
      setUploadingWorking(false);
    }
  };

  const handleStatusChange = async (art: Artwork, nextStatus: ArtworkStatus) => {
    setError(null);
    setNotice(null);
    try {
      await updateArtworkStatus(art.id, nextStatus, art.published_at, art.artwork_image_path);
      setNotice(`Updated "${art.title}" status to ${nextStatus}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleMoveOrder = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= artworks.length) return;
    const current = artworks[index];
    const swapWith = artworks[targetIdx];
    try {
      await Promise.all([
        updateArtworkSortOrder(current.id, targetIdx),
        updateArtworkSortOrder(swapWith.id, index),
      ]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder artworks.');
    }
  };

  const handleDelete = async (art: Artwork) => {
    if (!window.confirm(`Delete "${art.title}" permanently?`)) return;
    try {
      await deleteArtwork(art.id);
      setNotice(`Deleted "${art.title}".`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete artwork.');
    }
  };

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? artworks
        : artworks.filter((a) => a.status === statusFilter),
    [artworks, statusFilter]
  );

  return (
    <div className="space-y-8">
      <PageMeta title="Artwork Manager — Studio Portal" />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245BFF]/12 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
            Catalogue Management
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40] mt-1">
            Artworks
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewEditor}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Artwork</span>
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

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'published', 'draft', 'archived'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-4 py-2 text-xs font-medium rounded-xl border capitalize cursor-pointer transition-all ${
              statusFilter === st
                ? 'bg-[#245BFF] text-white border-[#245BFF]'
                : 'glass-panel-subtle text-[#52607D] hover:text-[#101D40]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Catalogue" />
      ) : filtered.length === 0 ? (
        <GlassSpotlight className="p-10 text-center space-y-3">
          <p className="font-display text-2xl text-[#101D40]">No artworks in this view</p>
          <p className="text-sm text-[#52607D]">
            Create an artwork draft or upload your finished drawing to begin.
          </p>
        </GlassSpotlight>
      ) : (
        <GlassSpotlight className="divide-y divide-[#245BFF]/10">
          {filtered.map((art, idx) => {
            const thumb = getPublicStorageUrl(BUCKETS.PUBLIC_ARTWORK, art.artwork_image_path);
            return (
              <div
                key={art.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 rounded-xl bg-[#F4F8FF] border border-[#245BFF]/12 shrink-0 overflow-hidden flex items-center justify-center">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={art.alt_text || art.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-[#52607D]">No image</span>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-medium text-[#101D40] truncate">
                        {art.title}
                      </h2>
                      {art.is_featured && (
                        <Star className="w-3.5 h-3.5 text-[#245BFF] fill-[#245BFF] shrink-0" aria-label="Featured" />
                      )}
                    </div>
                    <p className="text-xs text-[#52607D]">
                      <span className="capitalize font-semibold text-[#245BFF]">{art.status}</span>
                      {art.category?.name && ` · ${art.category.name}`}
                      {art.year && ` · ${art.year}`}
                      {art.comparison_image_path ? ' · Comparison approved' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveOrder(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${art.title} up`}
                    className="p-2 border border-[#245BFF]/16 rounded-lg text-[#52607D] hover:text-[#101D40] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveOrder(idx, 1)}
                    disabled={idx === filtered.length - 1}
                    aria-label={`Move ${art.title} down`}
                    className="p-2 border border-[#245BFF]/16 rounded-lg text-[#52607D] hover:text-[#101D40] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void openEditEditor(art)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#245BFF]/18 hover:border-[#245BFF] text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {art.status !== 'published' ? (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(art, 'published')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#245BFF] text-white text-xs font-medium rounded-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Publish</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(art, 'draft')}
                      className="px-3 py-1.5 border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                    >
                      Unpublish
                    </button>
                  )}

                  {art.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(art, 'archived')}
                      aria-label={`Archive ${art.title}`}
                      className="p-2 border border-[#245BFF]/16 text-[#52607D] hover:text-[#101D40] rounded-lg cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDelete(art)}
                    aria-label={`Delete ${art.title}`}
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

      {/* Artwork Editor Drawer */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Artwork' : 'Create Artwork'}
          className="fixed inset-0 z-50 bg-[#101D40]/30 backdrop-blur-sm flex justify-end"
        >
          <div className="w-full max-w-3xl bg-white/95 backdrop-blur-2xl h-full overflow-y-auto p-6 sm:p-8 space-y-8 border-l border-[#245BFF]/15 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#245BFF]/12 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#245BFF] font-semibold">
                  Exhibition Record
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#101D40]">
                  {editingId ? 'Edit Artwork' : 'Add New Artwork'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="w-10 h-10 flex items-center justify-center border border-[#245BFF]/16 bg-[#F4F8FF] text-[#101D40] rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTitle(val);
                    if (!slugEdited) setSlug(slugify(val));
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                  placeholder="Portrait Study I"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  URL Slug *
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm font-mono text-[#171C2B]"
                  placeholder="portrait-study-i"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} {!cat.is_active ? '(Inactive)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Medium
                </label>
                <input
                  type="text"
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                  placeholder="Graphite & charcoal on cotton rag"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Dimensions
                </label>
                <input
                  type="text"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                  placeholder="50 x 65 cm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Year
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                placeholder="Curatorial notes or exhibition description..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Image Alt Text
                </label>
                <input
                  type="text"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                  placeholder="Descriptive alt text for accessibility"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#245BFF] w-4 h-4"
                />
                <span className="text-sm font-medium text-[#101D40]">
                  Feature on Exhibition Homepage
                </span>
              </label>
            </div>

            <StorageUploadField
              label="1. Finished Artwork Image (Public Exhibition)"
              helperText="Stored in artwork-public/artworks. Required before publishing."
              bucket={BUCKETS.PUBLIC_ARTWORK}
              currentPath={artworkImagePath}
              onUpload={uploadPublicArtworkImage}
              onChangePath={setArtworkImagePath}
            />

            <StorageUploadField
              label="2. Private Original Reference Photograph (Administrator Only)"
              helperText="Stored in artwork-private/references. Never exposed to public visitors."
              bucket={BUCKETS.PRIVATE_ARTWORK}
              currentPath={originalReferencePath}
              onUpload={uploadPrivateReferenceImage}
              onChangePath={setOriginalReferencePath}
              accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
            />

            <div className="space-y-3 border border-[#245BFF]/14 bg-[#F4F8FF]/65 rounded-xl p-4">
              <StorageUploadField
                label="3. Public Comparison Image (Optional)"
                helperText="Separately prepared comparison photo uploaded to artwork-public/comparisons."
                bucket={BUCKETS.PUBLIC_ARTWORK}
                currentPath={comparisonImagePath}
                onUpload={uploadApprovedComparisonImage}
                onChangePath={(p) => {
                  setComparisonImagePath(p);
                  if (!p) setComparisonApproved(false);
                }}
              />

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!comparisonImagePath}
                  checked={comparisonApproved && Boolean(comparisonImagePath)}
                  onChange={(e) => setComparisonApproved(e.target.checked)}
                  className="accent-[#245BFF] w-4 h-4 mt-0.5"
                />
                <span className="text-xs text-[#171C2B]/85 leading-relaxed">
                  <strong className="text-[#101D40]">Explicit Approval:</strong> I approve this separate public comparison image to appear in the interactive before/after slider on the artwork page. If unchecked, <code className="font-mono text-[#245BFF]">comparison_image_path</code> stays <code className="font-mono text-[#245BFF]">null</code>.
                </span>
              </label>
            </div>

            <div className="border border-[#7554E8]/25 bg-[#F6F4FF]/70 rounded-xl p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#7554E8] font-semibold">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Private Studio Working Files &amp; Internal Notes</span>
              </div>

              <div className="space-y-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-[#245BFF]/18 hover:border-[#245BFF] text-xs font-medium text-[#101D40] rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#245BFF]" aria-hidden="true" />
                  <span>{uploadingWorking ? 'Uploading...' : 'Add Working Files'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif,application/pdf"
                    onChange={handleWorkingFilesUpload}
                    className="sr-only"
                  />
                </label>

                {workingFilePaths.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {workingFilePaths.map((wf) => (
                      <li
                        key={wf}
                        className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 border border-[#245BFF]/14 rounded-lg text-xs"
                      >
                        <span className="font-mono truncate text-[#171C2B]">{wf}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setWorkingFilePaths((prev) => prev.filter((item) => item !== wf))
                          }
                          className="text-rose-700 hover:underline shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
                  Internal Notes (Never Public)
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
                  placeholder="Paper stock, pencil grades, provenance, or reference notes..."
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#245BFF]/12">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('draft')}
                className="px-4 py-2.5 bg-white border border-[#245BFF]/20 hover:border-[#245BFF] text-xs font-medium text-[#101D40] rounded-xl cursor-pointer"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('published')}
                className="px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                {saving ? 'Saving...' : 'Publish Artwork'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
