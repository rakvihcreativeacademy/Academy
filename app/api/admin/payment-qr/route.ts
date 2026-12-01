import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/cms/server';
import { createServiceClient } from '@/lib/supabase/service';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function revalidatePaymentPaths() {
  revalidatePath('/admin/payment-settings');
  revalidatePath('/admin/payments');
  revalidatePath('/admissions');
  revalidatePath('/courses');
  revalidatePath('/podcast-studio');
  revalidatePath('/');
}

export async function POST(req: Request) {
  try {
    const { user } = await requireAdmin(['registrations', 'podcast-studio']);
    const form = await req.formData();
    const file = form.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please select a QR scanner image (PNG, JPG, WebP, or SVG).' },
        { status: 400 },
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload PNG, JPG, WebP, or SVG.' },
        { status: 400 },
      );
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'QR image must be smaller than 5 MB.' }, { status: 400 });
    }

    const ext =
      file.type === 'image/png'
        ? 'png'
        : file.type === 'image/webp'
          ? 'webp'
          : file.type === 'image/svg+xml'
            ? 'svg'
            : 'jpg';
    const path = `qr/${Date.now()}-${crypto.randomUUID()}.${ext}`;

    const service = createServiceClient();

    // Check existing path so we can clean it up after upload
    const { data: existing } = await service
      .from('payment_settings')
      .select('qr_image_path')
      .eq('id', 'default')
      .maybeSingle();

    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: uploadErr } = await service.storage
      .from('payment-qr')
      .upload(path, bytes, { contentType: file.type, upsert: false });

    if (uploadErr) {
      return NextResponse.json(
        { error: 'Unable to upload QR image. Make sure supabase/014_upi_qr_payments.sql has been run.' },
        { status: 500 },
      );
    }

    const { data: publicData } = service.storage.from('payment-qr').getPublicUrl(path);
    const publicUrl = publicData.publicUrl;

    const { error: dbErr } = await service.from('payment_settings').upsert(
      {
        id: 'default',
        qr_image_url: publicUrl,
        qr_image_path: path,
        updated_by: user.id,
      },
      { onConflict: 'id' },
    );

    if (dbErr) {
      return NextResponse.json(
        { error: 'QR image uploaded, but saving to payment_settings failed. Run supabase/014_upi_qr_payments.sql.' },
        { status: 500 },
      );
    }

    if (existing?.qr_image_path && existing.qr_image_path !== path) {
      await service.storage.from('payment-qr').remove([existing.qr_image_path]);
    }

    revalidatePaymentPaths();

    return NextResponse.json({
      ok: true,
      qr_image_url: publicUrl,
      qr_image_path: path,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to upload QR image.' },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const { user } = await requireAdmin(['registrations', 'podcast-studio']);
    const service = createServiceClient();

    const { data: existing } = await service
      .from('payment_settings')
      .select('qr_image_path')
      .eq('id', 'default')
      .maybeSingle();

    const { error: dbErr } = await service.from('payment_settings').upsert(
      {
        id: 'default',
        qr_image_url: null,
        qr_image_path: null,
        updated_by: user.id,
      },
      { onConflict: 'id' },
    );

    if (dbErr) {
      return NextResponse.json({ error: 'Could not remove QR scanner from database.' }, { status: 500 });
    }

    if (existing?.qr_image_path) {
      await service.storage.from('payment-qr').remove([existing.qr_image_path]);
    }

    revalidatePaymentPaths();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to remove QR image.' },
      { status: 500 },
    );
  }
}
