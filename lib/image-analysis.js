// Basic image analysis utilities

export function extractDominantColors(imageUrl, callback) {
    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = function () {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Sample pixels (every 10th pixel for performance)
        const colors = [];
        for (let i = 0; i < data.length; i += 40) {
            colors.push({
                r: data[i],
                g: data[i + 1],
                b: data[i + 2]
            });
        }

        // Calculate average color
        const avg = colors.reduce((acc, color) => ({
            r: acc.r + color.r,
            g: acc.g + color.g,
            b: acc.b + color.b
        }), { r: 0, g: 0, b: 0 });

        const count = colors.length;
        const dominant = {
            r: Math.round(avg.r / count),
            g: Math.round(avg.g / count),
            b: Math.round(avg.b / count)
        };

        callback({
            dominant,
            brightness: calculateBrightness(dominant),
            saturation: calculateSaturation(dominant)
        });
    };

    img.onerror = function () {
        callback(null);
    };

    img.src = imageUrl;
}

export function calculateBrightness(color) {
    // Perceived brightness formula
    return (0.299 * color.r + 0.587 * color.g + 0.114 * color.b) / 255;
}

export function calculateSaturation(color) {
    const max = Math.max(color.r, color.g, color.b);
    const min = Math.min(color.r, color.g, color.b);

    if (max === 0) return 0;
    return (max - min) / max;
}

export function colorDistance(color1, color2) {
    // Euclidean distance in RGB space
    const dr = color1.r - color2.r;
    const dg = color1.g - color2.g;
    const db = color1.b - color2.b;

    return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function colorSimilarity(color1, color2) {
    const maxDistance = Math.sqrt(255 * 255 * 3);
    const distance = colorDistance(color1, color2);
    return 1 - (distance / maxDistance);
}

export function rgbToHex(color) {
    const toHex = (n) => {
        const hex = Math.round(n).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}
