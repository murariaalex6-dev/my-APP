import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Send } from 'lucide-react';
import type { Artwork, EnquiryType } from '../../types/database';
import { submitEnquiry } from '../../lib/enquiries';
import { MagneticWrapper } from '../motion/MotionPrimitives';
import { useToast } from '../ui/ToastProvider';

interface EnquiryFormProps {
  publishedArtworks: Artwork[];
  initialType?: EnquiryType;
  initialArtworkId?: string;
}

export const EnquiryForm: React.FC<EnquiryFormProps> = ({
  publishedArtworks,
  initialType = 'general',
  initialArtworkId = '',
}) => {
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [enquiryType, setEnquiryType] = useState<EnquiryType>(initialType);
  const [artworkId, setArtworkId] = useState(initialArtworkId);
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setEnquiryType(initialType);
  }, [initialType]);

  useEffect(() => {
    if (initialArtworkId) setArtworkId(initialArtworkId);
  }, [initialArtworkId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg(null);
    setSubmitted(false);
    setSubmitting(true);

    try {
      await submitEnquiry({
        name,
        email,
        subject,
        message,
        enquiry_type: enquiryType,
        artwork_id: artworkId || null,
        website,
      });

      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setArtworkId('');
      setWebsite('');
      notify({
        tone: 'success',
        title: 'Enquiry sent to Alex Arts',
        description: 'Alex Muraria will review your message and respond directly by email.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send enquiry.';
      setErrorMsg(msg);
      notify({
        tone: 'error',
        title: 'Could not send enquiry',
        description: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Honeypot field hidden from human visitors */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input
          id="enquiry-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {submitted && (
        <div
          role="status"
          aria-live="polite"
          className="p-4 rounded-xl bg-[#DCE8FF]/60 border border-[#245BFF]/25 text-[#101D40] flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#245BFF] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Enquiry received</p>
            <p className="text-[#171C2B]/80">
              Thank you for writing to the studio. Alex Muraria will review your message and respond directly by email.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          aria-live="assertive"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* Enquiry Type */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs uppercase tracking-[0.14em] text-[#245BFF] font-semibold">
          Enquiry Type
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              { value: 'general', label: 'General', desc: 'Exhibition & studio questions' },
              { value: 'commission', label: 'Commission', desc: 'Bespoke portrait or original work' },
            ] as const
          ).map((opt) => (
            <label
              key={opt.value}
              className={`flex flex-col p-4 border rounded-xl cursor-pointer transition-all ${
                enquiryType === opt.value
                  ? 'border-[#245BFF] bg-[#DCE8FF]/55 shadow-[0_8px_22px_-12px_rgba(36,91,255,0.3)]'
                  : 'border-[#245BFF]/14 bg-white/80 hover:border-[#245BFF]/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="radio"
                  name="enquiry_type"
                  value={opt.value}
                  checked={enquiryType === opt.value}
                  onChange={() => setEnquiryType(opt.value)}
                  className="accent-[#245BFF]"
                />
                <span className="text-sm font-semibold text-[#101D40]">{opt.label}</span>
              </div>
              <span className="text-xs text-[#52607D] mt-1 pl-6">{opt.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label
            htmlFor="enquiry-name"
            className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
          >
            Name <span className="text-[#245BFF]">*</span>
          </label>
          <input
            id="enquiry-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-4 py-3 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="enquiry-email"
            className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
          >
            Email <span className="text-[#245BFF]">*</span>
          </label>
          <input
            id="enquiry-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-4 py-3 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label
            htmlFor="enquiry-subject"
            className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
          >
            Subject
          </label>
          <input
            id="enquiry-subject"
            name="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Portrait study, exhibition availability..."
            className="w-full px-4 py-3 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="enquiry-artwork"
            className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
          >
            Referenced Artwork (Optional)
          </label>
          <select
            id="enquiry-artwork"
            name="artwork_id"
            value={artworkId}
            onChange={(e) => setArtworkId(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] focus:border-[#245BFF]"
          >
            <option value="">No specific artwork</option>
            {publishedArtworks.map((art) => (
              <option key={art.id} value={art.id}>
                {art.title} {art.year ? `(${art.year})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="enquiry-message"
          className="block text-xs uppercase tracking-[0.14em] text-[#52607D] font-medium"
        >
          Message <span className="text-[#245BFF]">*</span>
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          required
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share details regarding your enquiry, timeline, preferred dimensions, or subject matter..."
          className="w-full px-4 py-3 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF] leading-relaxed"
        />
        <p className="text-xs text-[#52607D] tabular-nums">
          {message.trim().length} / 10,000 characters (minimum 10)
        </p>
      </div>

      <MagneticWrapper>
        <button
          type="submit"
          disabled={submitting}
          className="soft-light-sweep inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white disabled:opacity-60 shadow-[0_12px_28px_-8px_rgba(36,91,255,0.5)] transition-all text-sm font-semibold rounded-xl cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{submitting ? 'Sending Enquiry...' : 'Submit Enquiry'}</span>
        </button>
      </MagneticWrapper>
    </form>
  );
};
