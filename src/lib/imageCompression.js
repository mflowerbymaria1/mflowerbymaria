"use client";

/**
 * Encodes an HTMLCanvasElement to a Blob at the specified MIME type and quality.
 */
function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), type, quality);
    });
}

/**
 * Loads a browser File into an HTMLImageElement and validates pixel dimensions.
 */
function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
                reject(new Error('El archivo está corrupto o no es una imagen válida.'));
                return;
            }
            resolve(img);
        };

        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('El archivo está corrupto o no es una imagen válida.'));
        };

        img.src = objectUrl;
    });
}

/**
 * Compresses and resizes an image file on the client to WebP (max 1280px, ~0.78 quality,
 * stepping down quality if needed to stay under 250 KB) before uploading to Supabase Storage.
 * Rejects non-image, SVG, empty, or corrupt files.
 *
 * @param {File} file
 * @param {Object} [options]
 * @returns {Promise<File>}
 */
export async function compressImageToWebP(file, options = {}) {
    const {
        maxDimension = 1280,
        initialQuality = 0.78,
        targetMaxBytes = 250 * 1024,
        minQuality = 0.55
    } = options;

    if (!file || !file.size || file.size <= 0) {
        throw new Error('El archivo está vacío o es inválido.');
    }

    if (!file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        throw new Error(`Formato no permitido (${file.type || 'desconocido'}). Subí una imagen JPG, PNG o WebP válida.`);
    }

    const img = await loadImageFromFile(file);

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('No se pudo inicializar el procesador de imágenes del navegador.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const qualitySteps = [initialQuality, 0.70, 0.62, minQuality].filter(
        (q, idx, arr) => q >= minQuality && arr.indexOf(q) === idx
    );

    let bestBlob = null;
    for (const quality of qualitySteps) {
        const blob = await canvasToBlob(canvas, 'image/webp', quality);
        if (!blob || blob.size === 0) {
            throw new Error('El archivo está corrupto o no pudo convertirse a WebP.');
        }
        bestBlob = blob;
        if (blob.size <= targetMaxBytes) {
            break;
        }
    }

    if (!bestBlob || bestBlob.size === 0) {
        throw new Error('No se pudo procesar la imagen seleccionada.');
    }

    const baseName = (file.name || 'imagen').replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'imagen';
    return new File([bestBlob], `${baseName}.webp`, {
        type: 'image/webp',
        lastModified: Date.now()
    });
}
