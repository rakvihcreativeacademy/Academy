'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  QrCode,
  Save,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { PaymentSettings } from '@/lib/payment-settings';
import { savePaymentSettings } from '@/actions/payment-settings';
import styles from './AdminPaymentSettings.module.css';

export default function AdminPaymentSettings({
  initialSettings,
  setupNeeded,
}: {
  initialSettings: PaymentSettings;
  setupNeeded: boolean;
}) {
  const [qrUrl, setQrUrl] = useState<string | null>(initialSettings.qr_image_url);
  const [accountHolder, setAccountHolder] = useState(initialSettings.account_holder);
  const [accountNumber, setAccountNumber] = useState(initialSettings.account_number);
  const [branchIfsc, setBranchIfsc] = useState(initialSettings.branch_ifsc);
  const [upiId, setUpiId] = useState(initialSettings.upi_id);
  const [upiNumber, setUpiNumber] = useState(initialSettings.upi_number);
  const [branchName, setBranchName] = useState(initialSettings.branch_name);
  const [branchAddress, setBranchAddress] = useState(initialSettings.branch_address);

  const [uploading, setUploading] = useState(false);
  const [removingQr, setRemovingQr] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function uploadQrFile(file?: File) {
    if (!file || uploading) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      toast.error('Please choose a PNG, JPG, WebP, or SVG image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('QR scanner image must be smaller than 5 MB.');
      return;
    }

    setUploading(true);
    setMsg(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/admin/payment-qr', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok || !data?.qr_image_url) {
        const errText = data?.error || 'Could not upload QR scanner image.';
        setMsg({ ok: false, text: errText });
        toast.error(errText);
        return;
      }
      setQrUrl(data.qr_image_url);
      setMsg({ ok: true, text: 'QR scanner uploaded and live across all bookings!' });
      toast.success('QR scanner uploaded successfully');
    } catch {
      setMsg({ ok: false, text: 'Upload failed. Please try again.' });
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function removeQr() {
    if (!qrUrl || removingQr) return;
    if (!window.confirm('Remove the uploaded QR scanner image?')) return;
    setRemovingQr(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/payment-qr', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Could not remove QR scanner.');
        return;
      }
      setQrUrl(null);
      toast.success('QR scanner removed');
    } catch {
      toast.error('Could not remove QR scanner.');
    } finally {
      setRemovingQr(false);
    }
  }

  async function onSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await savePaymentSettings({
      account_holder: accountHolder,
      account_number: accountNumber,
      branch_ifsc: branchIfsc,
      upi_id: upiId,
      upi_number: upiNumber,
      branch_name: branchName,
      branch_address: branchAddress,
    });
    setSaving(false);
    if (res.ok) {
      setMsg({ ok: true, text: 'Account & UPI details saved to database.' });
      toast.success('Account & UPI details saved');
    } else {
      setMsg({ ok: false, text: res.error });
      toast.error(res.error);
    }
  }

  return (
    <main className="admin-overview">
      <header className="overview-heading">
        <div>
          <span className="overview-breadcrumb">WORKSPACE / QR &amp; BANK SETTINGS</span>
          <h1>Scan &amp; Pay Settings</h1>
          <p>
            Upload your UPI QR scanner and manage bank account details. These appear automatically on Course
            Registrations, Podcast Studio Bookings, and all other bookings across the website.
          </p>
        </div>
      </header>

      {setupNeeded && (
        <div className="notice" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <AlertCircle size={17} />
          <span>
            Run <strong>supabase/014_upi_qr_payments.sql</strong> in Supabase SQL Editor first to enable QR
            scanner upload and editable bank account details.
          </span>
        </div>
      )}

      {msg && (
        <div
          className={msg.ok ? 'adm-msg ok' : 'adm-msg err'}
          style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}
        >
          {msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.stack}>
          {/* QR Scanner Upload Card */}
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2>
                  <QrCode size={18} /> UPI QR Scanner Image
                </h2>
                <p>Upload your Kotak / UPI payment QR code. Users will scan this to pay for any booking.</p>
              </div>
            </div>

            <div
              className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`}
              onDragOver={e => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault();
                setDragging(false);
                void uploadQrFile(e.dataTransfer.files?.[0]);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="sr-only"
                aria-label="Upload UPI QR Scanner"
                onChange={e => void uploadQrFile(e.target.files?.[0])}
              />

              {qrUrl ? (
                <div className={styles.qrFrame}>
                  <img src={qrUrl} alt="Uploaded UPI QR Scanner" />
                </div>
              ) : (
                <UploadCloud size={34} style={{ opacity: 0.7 }} />
              )}

              <div className={styles.qrActions}>
                <button
                  type="button"
                  className="button small"
                  disabled={uploading || removingQr}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? (
                    <>
                      <Loader2 size={14} className="pm-spin" /> Uploading…
                    </>
                  ) : (
                    <>
                      <UploadCloud size={14} /> {qrUrl ? 'Replace QR Scanner' : 'Upload QR Scanner'}
                    </>
                  )}
                </button>
                {qrUrl && (
                  <button
                    type="button"
                    className="button danger small"
                    disabled={uploading || removingQr}
                    onClick={() => void removeQr()}
                  >
                    <Trash2 size={14} /> {removingQr ? 'Removing…' : 'Remove'}
                  </button>
                )}
              </div>

              <p className={styles.hint}>PNG, JPG, WebP, or SVG · Max 5 MB · Stored securely in Supabase</p>
            </div>
          </section>

          {/* Editable Account Details Form */}
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2>
                  <Building2 size={18} /> Bank &amp; UPI Account Details
                </h2>
                <p>Edit these anytime — changes update immediately across all booking checkout screens.</p>
              </div>
            </div>

            <form className={styles.form} onSubmit={onSaveDetails}>
              <div className={styles.row}>
                <label>
                  Account Holder *
                  <input
                    required
                    maxLength={200}
                    value={accountHolder}
                    onChange={e => setAccountHolder(e.target.value)}
                    placeholder="RAKVIH FOUNDATION"
                  />
                </label>
                <label>
                  Account Number *
                  <input
                    required
                    maxLength={60}
                    value={accountNumber}
                    onChange={e => setAccountNumber(e.target.value)}
                    placeholder="8549943535"
                  />
                </label>
              </div>

              <div className={styles.row}>
                <label>
                  Branch IFSC *
                  <input
                    required
                    maxLength={40}
                    value={branchIfsc}
                    onChange={e => setBranchIfsc(e.target.value)}
                    placeholder="KKBK0008034"
                  />
                </label>
                <label>
                  Branch Name *
                  <input
                    required
                    maxLength={120}
                    value={branchName}
                    onChange={e => setBranchName(e.target.value)}
                    placeholder="YELAHANKA"
                  />
                </label>
              </div>

              <div className={styles.row}>
                <label>
                  UPI ID (shown under QR scanner) *
                  <input
                    required
                    maxLength={120}
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    placeholder="8549942525@kotak"
                  />
                </label>
                <label>
                  UPI Number *
                  <input
                    required
                    maxLength={40}
                    value={upiNumber}
                    onChange={e => setUpiNumber(e.target.value)}
                    placeholder="8549942525"
                  />
                </label>
              </div>

              <label>
                Branch Address *
                <textarea
                  required
                  rows={3}
                  maxLength={600}
                  value={branchAddress}
                  onChange={e => setBranchAddress(e.target.value)}
                  placeholder="687, MIG, SECTOR A, YELAHANKA NEW TOWN..."
                />
              </label>

              <div className={styles.formFoot}>
                <span className={styles.hint}>Connected directly to Supabase database</span>
                <button type="submit" className="button small" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={14} className="pm-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Save size={14} /> Save Account Details
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Live Customer Preview */}
        <aside className={`${styles.card} ${styles.previewCard}`}>
          <div className={styles.cardHead}>
            <div>
              <h2>Live Checkout Preview</h2>
              <p>How customers see Scan &amp; Pay during booking</p>
            </div>
          </div>

          <div className={styles.previewBox}>
            <div className={styles.previewQr}>
              {qrUrl ? (
                <img src={qrUrl} alt="QR Scanner Preview" />
              ) : (
                <span style={{ fontSize: 12.5, padding: 8 }}>Upload QR scanner image to preview here</span>
              )}
            </div>

            <div className={styles.upiPill}>
              <span>UPI ID: {upiId || '—'}</span>
            </div>

            <dl className={styles.previewMeta}>
              <div>
                <dt>Account Holder</dt>
                <dd>{accountHolder || '—'}</dd>
              </div>
              <div>
                <dt>Account Number</dt>
                <dd>{accountNumber || '—'}</dd>
              </div>
              <div>
                <dt>Branch IFSC</dt>
                <dd>{branchIfsc || '—'}</dd>
              </div>
              <div>
                <dt>UPI Number</dt>
                <dd>{upiNumber || '—'}</dd>
              </div>
              <div>
                <dt>Branch Name</dt>
                <dd>{branchName || '—'}</dd>
              </div>
              <div>
                <dt>Branch Address</dt>
                <dd>{branchAddress || '—'}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </main>
  );
}
