import React, { useEffect, useState } from 'react';
import { Download, Eye, Globe, Lock, Trash2 } from 'lucide-react';
import {
  BUCKETS,
  BucketName,
  downloadPrivateAsset,
  getPrivateSignedUrl,
  getPublicStorageUrl,
  listBucketFolder,
  removeStorageObject,
} from '../lib/storage';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

interface MediaFolderSection {
  id: string;
  title: string;
  description: string;
  bucket: BucketName;
  folder: string;
  isPrivate: boolean;
}

const SECTIONS: MediaFolderSection[] = [
  {
    id: 'public-artworks',
    title: 'Public Exhibition Artworks',
    description: 'Finished drawings served publicly via artwork-public/artworks.',
    bucket: BUCKETS.PUBLIC_ARTWORK,
    folder: 'artworks',
    isPrivate: false,
  },
  {
    id: 'public-comparisons',
    title: 'Approved Comparison Images',
    description: 'Explicitly approved before/after reference studies in artwork-public/comparisons.',
    bucket: BUCKETS.PUBLIC_ARTWORK,
    folder: 'comparisons',
    isPrivate: false,
  },
  {
    id: 'private-references',
    title: 'Private Original Reference Photographs',
    description: 'Administrator-only source photographs in artwork-private/references. Never exposed publicly.',
    bucket: BUCKETS.PRIVATE_ARTWORK,
    folder: 'references',
    isPrivate: true,
  },
  {
    id: 'private-working',
    title: 'Private Working Files',
    description: 'Preparatory scans and studio documents in artwork-private/working-files.',
    bucket: BUCKETS.PRIVATE_ARTWORK,
    folder: 'working-files',
    isPrivate: true,
  },
  {
    id: 'site-assets',
    title: 'Website Assets (Profile & Homepage)',
    description: 'Avatar, hero, and category cover imagery in site-assets.',
    bucket: BUCKETS.SITE_ASSETS,
    folder: 'profile',
    isPrivate: false,
  },
];

interface FolderItem {
  name: string;
  path: string;
  created_at: string | null;
}

export const MediaManager: React.FC = () => {
  const [itemsBySection, setItemsBySection] = useState<Record<string, FolderItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedPreview, setSignedPreview] = useState<{ title: string; url: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        SECTIONS.map(async (sec) => {
          const files = await listBucketFolder(sec.bucket, sec.folder);
          return [
            sec.id,
            files.map((f) => ({
              name: f.name,
              path: `${sec.folder}/${f.name}`,
              created_at: f.created_at,
            })),
          ] as const;
        })
      );
      setItemsBySection(Object.fromEntries(results));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to list storage buckets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handlePreviewPrivate = async (path: string, name: string) => {
    setError(null);
    try {
      const url = await getPrivateSignedUrl(path, 120);
      setSignedPreview({ title: name, url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate signed preview.');
    }
  };

  const handleDownloadPrivate = async (path: string, name: string) => {
    setError(null);
    try {
      const blob = await downloadPrivateAsset(path);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download private file.');
    }
  };

  const handleDelete = async (bucket: BucketName, path: string) => {
    if (!window.confirm(`Remove ${path} from ${bucket}?`)) return;
    try {
      await removeStorageObject(bucket, path);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete file.');
    }
  };

  return (
    <div className="space-y-8">
      <PageMeta title="Media Vault — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Storage Buckets
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Media Vault
        </h1>
        <p className="text-sm text-[#52607D]">
          Public exhibition assets and private reference materials are stored in isolated buckets with strict access separation.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading ? (
        <ExhibitionLoader mode="compact" label="Inspecting Studio Vaults" />
      ) : (
        <div className="space-y-8">
          {SECTIONS.map((sec) => {
            const files = itemsBySection[sec.id] ?? [];
            return (
              <GlassSpotlight key={sec.id} className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#245BFF]/10 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-medium text-[#101D40]">
                      {sec.title}
                    </h2>
                    <p className="text-xs text-[#52607D] mt-0.5">{sec.description}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
                    {sec.isPrivate ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[#7554E8]" aria-hidden="true" />
                        <span className="text-[#7554E8]">Private ({sec.bucket})</span>
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5 text-[#245BFF]" aria-hidden="true" />
                        <span className="text-[#245BFF]">Public ({sec.bucket})</span>
                      </>
                    )}
                  </span>
                </div>

                {files.length === 0 ? (
                  <p className="text-xs text-[#52607D] py-3">
                    No files stored in <code className="font-mono text-[#245BFF]">{sec.bucket}/{sec.folder}</code>.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {files.map((file) => {
                      const pubUrl = !sec.isPrivate
                        ? getPublicStorageUrl(
                            sec.bucket === BUCKETS.SITE_ASSETS
                              ? BUCKETS.SITE_ASSETS
                              : BUCKETS.PUBLIC_ARTWORK,
                            file.path
                          )
                        : null;

                      return (
                        <div
                          key={file.path}
                          className="border border-[#245BFF]/14 bg-white rounded-xl p-3 flex flex-col justify-between gap-3"
                        >
                          {pubUrl ? (
                            <div className="aspect-[16/10] rounded-lg bg-[#F4F8FF] border border-[#245BFF]/10 overflow-hidden">
                              <img
                                src={pubUrl}
                                alt={file.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="aspect-[16/10] rounded-lg bg-[#F6F4FF] border border-[#7554E8]/20 flex flex-col items-center justify-center text-center p-3">
                              <Lock className="w-4 h-4 text-[#7554E8] mb-1" aria-hidden="true" />
                              <span className="text-[11px] text-[#7554E8] font-medium">
                                Private Asset (Signed URL Required)
                              </span>
                            </div>
                          )}

                          <div className="space-y-2">
                            <p className="text-xs font-mono text-[#171C2B] truncate" title={file.path}>
                              {file.name}
                            </p>
                            <div className="flex items-center gap-2">
                              {sec.isPrivate && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handlePreviewPrivate(file.path, file.name)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F4F8FF] border border-[#245BFF]/16 text-[11px] font-medium text-[#101D40] rounded-lg cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" aria-hidden="true" />
                                    <span>Preview</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadPrivate(file.path, file.name)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F4F8FF] border border-[#245BFF]/16 text-[11px] font-medium text-[#101D40] rounded-lg cursor-pointer"
                                  >
                                    <Download className="w-3 h-3" aria-hidden="true" />
                                    <span>Download</span>
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDelete(sec.bucket, file.path)}
                                aria-label={`Delete ${file.name}`}
                                className="ml-auto p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </GlassSpotlight>
            );
          })}
        </div>
      )}

      {signedPreview && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-white/85 backdrop-blur-md flex flex-col items-center justify-center p-6"
          onClick={() => setSignedPreview(null)}
        >
          <div
            className="bg-white border border-[#245BFF]/18 rounded-2xl p-5 max-w-2xl w-full space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-mono text-[#101D40]">{signedPreview.title}</p>
              <button
                type="button"
                onClick={() => setSignedPreview(null)}
                className="text-xs font-semibold text-[#245BFF] hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={signedPreview.url}
              alt={signedPreview.title}
              className="max-h-[70vh] w-full object-contain rounded-xl bg-[#F4F8FF]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
