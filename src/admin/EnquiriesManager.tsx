import React, { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { CommissionEnquiry, EnquiryStatus } from '../types/database';
import {
  deleteEnquiryAdmin,
  fetchEnquiriesAdmin,
  updateEnquiryStatusAdmin,
} from '../lib/enquiries';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

const STATUS_OPTIONS: { value: EnquiryStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'responded', label: 'Responded' },
  { value: 'closed', label: 'Closed' },
];

export const EnquiriesManager: React.FC = () => {
  const [enquiries, setEnquiries] = useState<CommissionEnquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setEnquiries(await fetchEnquiriesAdmin());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStatusChange = async (id: string, nextStatus: EnquiryStatus) => {
    try {
      const updated = await updateEnquiryStatusAdmin(id, nextStatus);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? updated : e)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this enquiry permanently?')) return;
    try {
      await deleteEnquiryAdmin(id);
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete enquiry.');
    }
  };

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? enquiries
        : enquiries.filter((e) => e.status === statusFilter),
    [enquiries, statusFilter]
  );

  return (
    <div className="space-y-8">
      <PageMeta title="Enquiries Inbox — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Studio Desk
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Commission &amp; General Enquiries
        </h1>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-4 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-[#245BFF] text-white border-[#245BFF]'
              : 'glass-panel-subtle text-[#52607D]'
          }`}
        >
          All ({enquiries.length})
        </button>
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setStatusFilter(opt.value)}
            className={`px-4 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
              statusFilter === opt.value
                ? 'bg-[#245BFF] text-white border-[#245BFF]'
                : 'glass-panel-subtle text-[#52607D]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Enquiries" />
      ) : filtered.length === 0 ? (
        <GlassSpotlight className="p-10 text-center space-y-2">
          <p className="font-display text-2xl text-[#101D40]">Inbox is clear</p>
          <p className="text-sm text-[#52607D]">
            Visitor enquiries submitted through the contact page will appear here.
          </p>
        </GlassSpotlight>
      ) : (
        <div className="space-y-4">
          {filtered.map((enq) => (
            <GlassSpotlight key={enq.id} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#245BFF]/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#52607D]">
                    <span className="capitalize font-semibold text-[#245BFF]">
                      {enq.enquiry_type} enquiry
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span className="tabular-nums">
                      {new Date(enq.created_at).toLocaleString()}
                    </span>
                    {enq.artwork?.title && (
                      <>
                        <span aria-hidden="true">&middot;</span>
                        <span>Artwork: {enq.artwork.title}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-medium text-[#101D40]">
                    {enq.subject || `Enquiry from ${enq.name}`}
                  </h2>
                  <p className="text-xs text-[#171C2B]/80">
                    {enq.name} &middot;{' '}
                    <a href={`mailto:${enq.email}`} className="text-[#245BFF] font-medium hover:underline">
                      {enq.email}
                    </a>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="sr-only" htmlFor={`status-${enq.id}`}>
                    Enquiry status
                  </label>
                  <select
                    id={`status-${enq.id}`}
                    value={enq.status}
                    onChange={(e) =>
                      void handleStatusChange(enq.id, e.target.value as EnquiryStatus)
                    }
                    className="px-3 py-1.5 bg-white border border-[#245BFF]/18 rounded-lg text-xs font-medium text-[#101D40]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void handleDelete(enq.id)}
                    aria-label={`Delete enquiry from ${enq.name}`}
                    className="p-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#171C2B]/85 leading-relaxed whitespace-pre-line">
                {enq.message}
              </p>
            </GlassSpotlight>
          ))}
        </div>
      )}
    </div>
  );
};
