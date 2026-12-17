import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { isAdminRequest } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB max after client WebP compression

const ALLOWED_IMAGE_TYPES = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/avif': 'avif'
};

/**
 * Validates binary magic bytes so corrupt or non-image files cannot be uploaded
 * even if the MIME type or filename extension is spoofed.
 */
function hasValidImageMagicBytes(buffer, mimeType) {
    if (!buffer || buffer.length < 12) return false;

    if (mimeType === 'image/webp') {
        const riff = buffer.subarray(0, 4).toString('ascii');
        const webp = buffer.subarray(8, 12).toString('ascii');
        return riff === 'RIFF' && webp === 'WEBP';
    }
    if (mimeType === 'image/jpeg') {
        return buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
    }
    if (mimeType === 'image/png') {
        return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
    }
    if (mimeType === 'image/avif') {
        return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    }
    return false;
}

export async function POST(request) {
    if (!isAdminRequest(request)) {
        return NextResponse.json({ error: 'No autorizado. Iniciá sesión en /admin.' }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const file = formData.get('file');

        if (!file || typeof file === 'string') {
            return NextResponse.json({ error: 'No se envió ningún archivo.' }, { status: 400 });
        }

        const ext = ALLOWED_IMAGE_TYPES[file.type];
        if (!ext) {
            return NextResponse.json(
                { error: `Formato de archivo no permitido (${file.type || 'desconocido'}).` },
                { status: 400 }
            );
        }

        if (!file.size || file.size <= 0) {
            return NextResponse.json({ error: 'El archivo está vacío o corrupto.' }, { status: 400 });
        }

        if (file.size > MAX_UPLOAD_BYTES) {
            return NextResponse.json(
                { error: 'La imagen supera el máximo permitido (2 MB).' },
                { status: 400 }
            );
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        if (!hasValidImageMagicBytes(buffer, file.type)) {
            return NextResponse.json(
                { error: 'Archivo corrupto o formato de imagen inválido.' },
                { status: 400 }
            );
        }

        const supabase = getSupabaseAdmin();
        const fileName = `${randomUUID()}.${ext}`;
        const filePath = `products/${fileName}`;

        // Unique UUID path allows immutable 1-year browser caching to prevent repeated Egress
        const { error } = await supabase.storage
            .from('productos')
            .upload(filePath, buffer, {
                contentType: file.type,
                cacheControl: '31536000',
                upsert: false
            });

        if (error) {
            console.error('Supabase Upload Error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        const { data: { publicUrl } } = supabase.storage
            .from('productos')
            .getPublicUrl(filePath);

        return NextResponse.json({ url: publicUrl }, { status: 200 });
    } catch (error) {
        console.error('Error en el endpoint de upload:', error);
        return NextResponse.json(
            { error: error.message || 'Error interno del servidor.' },
            { status: 500 }
        );
    }
}
