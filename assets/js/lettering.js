// Tracés sur une grille de 10 × 14, dessinés pour ce site.
const GLYPHS = {
    M: [
        [
            [0, 14],
            [0, 0],
            [5, 8],
            [10, 0],
            [10, 14],
        ],
    ],
    E: [
        [
            [10, 0],
            [0, 0],
            [0, 14],
            [10, 14],
        ],
        [
            [0, 7],
            [8, 7],
        ],
    ],
    T: [
        [
            [-0.6, 0],
            [10.6, 0],
        ],
        [
            [5, 0],
            [5, 14],
        ],
    ],
    A: [
        [
            [-0.9, 17],
            [5, 0.6],
            [10.9, 17],
        ],
        [
            [2.4, 10],
            [7.6, 10],
        ],
    ],
    C: [
        [
            [10, 0],
            [3.5, 0],
            [0, 3.5],
            [0, 10.5],
            [3.5, 14],
            [10, 14],
        ],
    ],
    H: [
        [
            [0, 0],
            [0, 14],
        ],
        [
            [10, 0],
            [10, 14],
        ],
        [
            [0, 7],
            [10, 7],
        ],
    ],
    I: [
        [
            [0, 0],
            [0, 14],
        ],
    ],
};
const WEIGHT = 3.1;
const GAP = 2.3;
const width = (ch) => (ch === "I" ? 0 : 10) + WEIGHT;
const lineWidth = (line) => [...line].reduce((s, ch) => s + width(ch) + GAP, -GAP);
/**
 * Grave les lignes dans le masque des murs, à partir de (x, y), sur au plus
 * `maxWidth` cases de large. Rend la hauteur occupée, en cases.
 */
export function carve(wall, w, h, lines, x, y, maxWidth) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    const scale = maxWidth / Math.max(...lines.map(lineWidth));
    const lineHeight = (14 + WEIGHT + GAP * 1.2) * scale;
    c.lineWidth = WEIGHT * scale;
    c.miterLimit = 6;
    lines.forEach((line, row) => {
        let left = x + (WEIGHT / 2) * scale;
        const top = y + (WEIGHT / 2) * scale + row * lineHeight;
        // Les pointes du M et du A sont coupées net, à la hauteur des autres lettres.
        c.save();
        c.beginPath();
        c.rect(0, Math.round(top - (WEIGHT / 2) * scale), w, Math.round((14 + WEIGHT) * scale));
        c.clip();
        for (const ch of line) {
            for (const stroke of GLYPHS[ch]) {
                c.lineCap = ch === "A" ? "butt" : "square";
                c.beginPath();
                stroke.forEach(([px, py], i) => c[i ? "lineTo" : "moveTo"](left + px * scale, top + py * scale));
                c.stroke();
            }
            left += (width(ch) + GAP) * scale;
        }
        c.restore();
    });
    const data = c.getImageData(0, 0, w, h).data;
    for (let i = 0; i < w * h; i++)
        if (data[i * 4 + 3] > 127)
            wall[i] = 255;
    return lines.length * lineHeight - GAP * 1.2 * scale;
}
