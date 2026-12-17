import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { generateShippingLabel } from '@/lib/envia';
import { isAdminRequest } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

function decodePdfBuffer(rawLabel) {
    if (!rawLabel || typeof rawLabel !== 'string') return null;

    if (rawLabel.startsWith('%PDF')) {
        return Buffer.from(rawLabel, 'latin1');
    }

    let base64Data = rawLabel.trim();
    if (base64Data.startsWith('data:application/pdf;base64,')) {
        base64Data = base64Data.slice('data:application/pdf;base64,'.length).trim();
    }

    if (base64Data.startsWith('JVBER')) {
        return Buffer.from(base64Data, 'base64');
    }

    return null;
}

export async function POST(request) {
    if (!isAdminRequest(request)) {
        return NextResponse.json({ success: false, error: 'No autorizado.' }, { status: 401 });
    }

    try {
        const order = await request.json();
        const result = await generateShippingLabel(order);

        if (!result || !result.success) {
            return NextResponse.json(
                { success: false, error: result?.error || 'No se pudo generar la etiqueta.' },
                { status: 500 }
            );
        }

        const labelData = result.data ? { ...result.data } : {};
        const rawLabel = labelData.label || labelData.labelUrl || labelData.label_url || '';

        // If Envia returns raw PDF or Base64 instead of an HTTP URL, upload to Storage
        // so Base64 binaries are never stored in Postgres orders.shipping_label_url.
        if (rawLabel && !rawLabel.startsWith('http://') && !rawLabel.startsWith('https://')) {
            const pdfBuffer = decodePdfBuffer(rawLabel);
            if (!pdfBuffer || pdfBuffer.subarray(0, 4).toString('ascii') !== '%PDF') {
                return NextResponse.json(
                    { success: false, error: 'La etiqueta devuelta no tiene formato PDF ni URL válida.' },
                    { status: 500 }
                );
            }

            const supabase = getSupabaseAdmin();
            const safeOrderId = String(order.id || 'order').replace(/[^a-zA-Z0-9_-]/g, '');
            const filePath = `labels/${safeOrderId}-${randomUUID()}.pdf`;

            const { error: uploadError } = await supabase.storage
                .from('productos')
                .upload(filePath, pdfBuffer, {
                    contentType: 'application/pdf',
                    cacheControl: '31536000',
                    upsert: false
                });

            if (uploadError) {
                console.error('Error uploading shipping label PDF to Storage:', uploadError);
                return NextResponse.json(
                    { success: false, error: 'No se pudo guardar el PDF de la etiqueta en Storage.' },
                    { status: 500 }
                );
            }

            const { data: { publicUrl } } = supabase.storage
                .from('productos')
                .getPublicUrl(filePath);

            labelData.label = publicUrl;
            labelData.labelUrl = publicUrl;
            labelData.label_url = publicUrl;
        }

        return NextResponse.json({ success: true, label: labelData });
    } catch (error) {
        console.error('Error in shipping label API:', error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
