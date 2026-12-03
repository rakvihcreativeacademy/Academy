import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { configured } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { applyPodcastDiscount } from '@/lib/podcast-discounts';
import { getPodcastDiscounts } from '@/lib/podcast-discounts-server';
import {
  PODCAST_PACKAGES,
  computeStudioPricing,
  isCompanyRole,
  podcastBookingSchema,
  validateIndianGstin,
} from '@/lib/podcast-studio';
import {
  BOOKED_SLOT_CONFLICT_MESSAGE,
  isPodcastSlotBooked,
  isSlotUniqueViolation,
  podcastDbErrorMessage,
} from '@/lib/podcast-slots';
import { createRazorpayOrder } from '@/lib/razorpay-server';

export async function POST(req: Request) {
  try {
    if (!configured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Supabase credentials are not configured on the server.' }, { status: 500 });
    }

    const authDb = await createClient();
    const {
      data: { user },
    } = await authDb.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Please log in or sign up before booking the Podcast Studio.' },
        { status: 401 },
      );
    }

    const body = await req.json();
    const parsed = podcastBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please complete all required booking fields.' },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const pkg = PODCAST_PACKAGES.find(p => p.id === d.packageId);
    if (!pkg) {
      return NextResponse.json({ error: 'Invalid podcast package selected.' }, { status: 400 });
    }

    const db = createServiceClient();
    const alreadyBooked = await isPodcastSlotBooked(db, d.preferredDate, d.preferredTime);
    if (alreadyBooked) {
      return NextResponse.json(
        { error: BOOKED_SLOT_CONFLICT_MESSAGE, code: 'SLOT_BOOKED' },
        { status: 409 },
      );
    }

    const companySelected = isCompanyRole(d.applicantRole);
    const gstCheck = d.gstin ? validateIndianGstin(d.gstin) : { valid: false, normalized: '' };
    const companyName = companySelected ? d.companyName.trim() || null : null;
    const companyAddress = companySelected ? d.companyAddress.trim() || null : null;
    const gstin = gstCheck.normalized || null;
    const gstinValid = Boolean(gstin && gstCheck.valid);

    const { discounts } = await getPodcastDiscounts();
    const offer = applyPodcastDiscount(pkg.priceInr, discounts[pkg.id]);
    const pricing = computeStudioPricing(offer.finalBaseInr);
    const amountPaise = pricing.totalPaise;
    const receipt = `pod_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const order = await createRazorpayOrder({
      amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        type: 'podcast_booking',
        package_id: pkg.id,
        original_base_inr: offer.originalInr.toFixed(2),
        discount_percent: String(offer.discountPercent),
        ...(offer.hasDiscount ? { promo_label: offer.promoLabel, discount_inr: offer.discountInr.toFixed(2) } : {}),
        base_inr: pricing.baseInr.toFixed(2),
        gst_18_inr: pricing.gstInr.toFixed(2),
        total_inr: pricing.totalInr.toFixed(2),
        preferred_date: d.preferredDate,
        preferred_time: d.preferredTime,
        customer_name: d.name,
        ...(d.altPhone ? { alt_phone: d.altPhone } : {}),
        ...(companyName ? { company_name: companyName } : {}),
        ...(gstin ? { gstin, gst_itc_valid: gstinValid ? 'yes' : 'no' } : {}),
      },
    });

    const basePayload = {
      package_id: pkg.id,
      package_name: pkg.name,
      package_price_inr: offer.finalBaseInr,
      name: d.name,
      phone: d.phone,
      email: d.email,
      applicant_role: d.applicantRole,
      show_name: d.showName || null,
      recording_format: d.recordingFormat || 'Not specified',
      speakers_count: d.speakersCount || 'Not specified',
      slot_duration: d.slotDuration,
      preferred_date: d.preferredDate,
      preferred_time: d.preferredTime,
      addons: d.addons,
      notes: d.notes || null,
      amount_paise: order.amount,
      currency: order.currency,
      razorpay_order_id: order.id,
      payment_method: 'razorpay',
      payment_status: 'created',
      status: 'new',
    };

    let { data: record, error: insertErr } = await db
      .from('podcast_bookings')
      .insert({
        ...basePayload,
        alt_phone: d.altPhone || null,
        company_name: companyName,
        company_address: companyAddress,
        gstin,
        gstin_valid: gstinValid,
      })
      .select('id, package_name, package_price_inr, razorpay_order_id')
      .single();

    // Graceful fallback if supabase/017_podcast_company_gstin.sql has not been applied yet
    if (insertErr && insertErr.code === '42703') {
      const extraLines = [
        d.altPhone ? `Alt Phone: ${d.altPhone}` : '',
        companyName ? `Company: ${companyName}` : '',
        companyAddress ? `Company Address: ${companyAddress}` : '',
        gstin ? `GSTIN: ${gstin}${gstinValid ? ' (Verified for ITC)' : ''}` : '',
      ].filter(Boolean);
      const mergedNotes = [extraLines.join(' | '), d.notes || ''].filter(Boolean).join('\n\n').slice(0, 1500);
      ({ data: record, error: insertErr } = await db
        .from('podcast_bookings')
        .insert({ ...basePayload, notes: mergedNotes || null })
        .select('id, package_name, package_price_inr, razorpay_order_id')
        .single());
    }

    if (insertErr || !record) {
      if (isSlotUniqueViolation(insertErr)) {
        return NextResponse.json(
          { error: BOOKED_SLOT_CONFLICT_MESSAGE, code: 'SLOT_BOOKED' },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: podcastDbErrorMessage(insertErr ?? {}) }, { status: 500 });
    }

    revalidatePath('/admin/podcast-bookings');

    return NextResponse.json({
      ok: true,
      keyId: order.keyId,
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      bookingId: record.id,
      packageName: record.package_name,
      packagePrice: record.package_price_inr,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start Razorpay checkout for studio booking.' },
      { status: 500 },
    );
  }
}
