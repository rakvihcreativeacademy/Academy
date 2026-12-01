'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from '@/lib/payment-settings';
import styles from './ScanAndPayPanel.module.css';

export type ScanAndPaySubmission = {
  paymentUtr: string;
  paymentProofPath: string;
  paymentProofName: string;
};

export default function ScanAndPayPanel({
  title,
  subtitle,
  amountLabel,
  submitLabel = 'Confirm & Submit Payment',
  busy = false,
  stageText = '',
  error = '',
  onBack,
  onConfirm,
}: {
  title: string;
  subtitle?: string;
  amountLabel: string;
  submitLabel?: string;
  busy?: boolean;
  stageText?: string;
  error?: string;
  onBack: () => void;
  onConfirm: (payload: ScanAndPaySubmission) => void | Promise<void>;
}) {
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [qrLoadFailed, setQrLoadFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [uploadedProof, setUploadedProof] = useState<{ path: string; name: string } | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [utr, setUtr] = useState('');
  const [localError, setLocalError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/payment-settings', { cache: 'no-store' })
      .then(r => r.json())
      .then(data => {
        if (active && data?.settings) {
          setSettings(data.settings);
          setQrLoadFailed(false);
        }
      })
      .catch(() => {
        // Keep defaults if offline
      })
      .finally(() => {
        if (active) setLoadingSettings(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  function onSelectProof(file: File | null) {
    setLocalError('');
    if (proofPreview) {
      URL.revokeObjectURL(proofPreview);
      setProofPreview(null);
    }
    setUploadedProof(null);

    if (!file) {
      setProofFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
      setLocalError('Unsupported file type. Upload a JPG, PNG, WebP screenshot or PDF receipt.');
      setProofFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLocalError('Payment proof must be smaller than 5 MB.');
      setProofFile(null);
      return;
    }

    setProofFile(file);
    if (file.type.startsWith('image/')) {
      setProofPreview(URL.createObjectURL(file));
    }
  }

  async function copyValue(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError('');

    if (!uploadedProof && !proofFile) {
      setLocalError('Please upload your payment proof screenshot or receipt after paying.');
      return;
    }

    let proof = uploadedProof;
    if (!proof && proofFile) {
      setUploadingProof(true);
      try {
        const form = new FormData();
        form.append('file', proofFile);
        const upRes = await fetch('/api/payments/upload-proof', { method: 'POST', body: form });
        const upData = await upRes.json();
        if (!upRes.ok || !upData?.path) {
          setLocalError(upData?.error || 'Could not upload payment proof. Please try again.');
          setUploadingProof(false);
          return;
        }
        proof = { path: upData.path, name: upData.name };
        setUploadedProof(proof);
      } catch {
        setLocalError('Could not upload payment proof. Please try again.');
        setUploadingProof(false);
        return;
      } finally {
        setUploadingProof(false);
      }
    }

    if (!proof) return;

    await onConfirm({
      paymentUtr: utr.trim(),
      paymentProofPath: proof.path,
      paymentProofName: proof.name,
    });
  }

  const shownError = error || localError;
  const isWorking = busy || uploadingProof;
  const hasQr = Boolean(settings.qr_image_url) && !qrLoadFailed;

  return (
    <>
      <form className={styles.wrap} onSubmit={handleSubmit} noValidate>
        <div className={styles.header}>
          <div className={styles.headerInfo}>
            <span className={styles.headerLabel}>Scan &amp; Pay · UPI</span>
            <span className={styles.headerTitle}>{title}</span>
            {subtitle && <small style={{ opacity: 0.78 }}>{subtitle}</small>}
          </div>
          <div className={styles.amountBox}>
            <strong>{amountLabel}</strong>
            <span>Amount to pay</span>
          </div>
        </div>

        <div className={styles.scannerCard}>
          <span className={styles.scannerTitle}>
            <QrCode size={15} /> Scan QR Code with Any UPI App
          </span>

          <div className={styles.qrSquare}>
            {loadingSettings ? (
              <div className={styles.qrEmpty}>
                <Loader2 size={24} className="pm-spin" />
                <span>Loading payment scanner…</span>
              </div>
            ) : hasQr ? (
              <button
                type="button"
                className={styles.qrImageBtn}
                onClick={() => setZoomOpen(true)}
                aria-label="Enlarge QR scanner"
              >
                <img
                  src={settings.qr_image_url!}
                  alt={`UPI QR Scanner for ${settings.account_holder}`}
                  onError={() => setQrLoadFailed(true)}
                />
              </button>
            ) : (
              <div className={styles.qrEmpty}>
                <QrCode size={36} />
                <span>
                  {qrLoadFailed
                    ? 'Could not load QR image. Please pay using the UPI ID below.'
                    : 'QR scanner not uploaded yet. Please pay using the UPI ID below.'}
                </span>
              </div>
            )}
          </div>

          {/* UPI ID clearly visible right under the square QR */}
          <div className={styles.upiUnder}>
            <span className={styles.upiUnderLabel}>UPI ID:</span>
            <span className={styles.upiUnderCode}>{settings.upi_id}</span>
            <button
              type="button"
              className={styles.copyBtn}
              onClick={() => void copyValue('upi_id', settings.upi_id)}
            >
              {copiedKey === 'upi_id' ? (
                <>
                  <Check size={12} /> Copied
                </>
              ) : (
                <>
                  <Copy size={12} /> Copy
                </>
              )}
            </button>
          </div>

          <p className={styles.upiApps}>Google Pay · PhonePe · Paytm · BHIM</p>

          {/* Payment Proof Upload directly under the scanner */}
          <div className={styles.proofBox}>
            <span className={styles.proofLabel}>Upload Payment Proof (Screenshot / Receipt) *</span>
            <div className={`${styles.proofDrop} ${proofFile || uploadedProof ? styles.hasFile : ''}`}>
              {proofPreview ? (
                <img src={proofPreview} alt="Payment proof preview" className={styles.proofThumb} />
              ) : proofFile || uploadedProof ? (
                <FileText size={22} />
              ) : (
                <Upload size={22} />
              )}
              <div className={styles.proofText}>
                <strong>
                  {proofFile
                    ? proofFile.name
                    : uploadedProof
                      ? uploadedProof.name
                      : 'Tap to upload payment screenshot'}
                </strong>
                <small>
                  {proofFile
                    ? `${Math.max(1, Math.round(proofFile.size / 1024))} KB · Click to replace`
                    : 'JPG, PNG, WebP, or PDF · Max 5 MB'}
                </small>
              </div>
              {(proofFile || uploadedProof) && !isWorking && (
                <button
                  type="button"
                  className={styles.proofRemove}
                  aria-label="Remove payment proof"
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectProof(null);
                  }}
                >
                  <X size={14} />
                </button>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                disabled={isWorking}
                onChange={e => onSelectProof(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
        </div>

        <div className={styles.utrBox}>
          <label>
            UPI Transaction ID / UTR Number (optional)
            <input
              type="text"
              maxLength={120}
              value={utr}
              onChange={e => {
                setUtr(e.target.value);
                if (localError) setLocalError('');
              }}
              placeholder="e.g. 432198765432 (12-digit UTR / Ref No.)"
              disabled={isWorking}
            />
          </label>
          <p className={styles.utrHint}>
            Upload your payment screenshot above after paying <strong>{amountLabel}</strong>. Our team will review it
            shortly and contact you via call or WhatsApp.
          </p>
        </div>

        {shownError && (
          <p className={styles.error} role="alert">
            {shownError}
          </p>
        )}

        <div className={styles.actions}>
          <button type="button" className={styles.backBtn} disabled={isWorking} onClick={onBack}>
            <ArrowLeft size={15} /> Back
          </button>
          <button type="submit" className={styles.confirmBtn} disabled={isWorking}>
            {isWorking ? (
              <>
                <Loader2 size={16} className="pm-spin" />
                <span>{uploadingProof ? 'Uploading payment proof…' : stageText || 'Submitting…'}</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>{submitLabel}</span>
              </>
            )}
          </button>
        </div>

        <p className={styles.trust}>
          <ShieldCheck size={14} /> Direct Scan &amp; Pay to {settings.account_holder} · Proof stored privately for
          admin verification
        </p>
      </form>

      {zoomOpen && hasQr && typeof document !== 'undefined' &&
        createPortal(
          <div
            className={styles.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged QR scanner"
            onClick={e => {
              if (e.target === e.currentTarget) setZoomOpen(false);
            }}
          >
            <div className={styles.lightboxInner}>
              <div className={styles.lightboxBar}>
                <strong>Scan &amp; Pay · {amountLabel}</strong>
                <button
                  type="button"
                  className={styles.lightboxBtn}
                  onClick={() => setZoomOpen(false)}
                  aria-label="Close enlarged QR"
                >
                  <X size={14} /> Close
                </button>
              </div>
              <div className={styles.lightboxSquare}>
                <img
                  src={settings.qr_image_url!}
                  alt={`Enlarged UPI QR Scanner for ${settings.account_holder}`}
                />
              </div>
              <div className={styles.lightboxUpi}>UPI ID: {settings.upi_id}</div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
