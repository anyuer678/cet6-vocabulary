'use strict';

/* ============ 诗境纸色卡片底：宣纸淡纹、细线框、朱印，供学习报告 / 笔记卡片 / 生词卡片共用 ============
   五色纸的配色思路参考自 anyuer678/shijing 仓库的 ShareCard（宣纸 / 青瓷 / 檀木 / 墨夜 / 竹青），
   本文件绘制代码为 CET-6 词汇学习项目自写，沿用 GPL-3.0。 */

var POEM_SKIN_SERIF = "'Kaiti SC','STKaiti','KaiTi','Songti SC','SimSun',serif";

var POEM_SKIN_PALETTES = {
    xuan: {
        paper: '#F7F3EC', ink: '#3A3A36', soft: '#6E665A', accent: '#8A2A2A',
        line: '#C9BEAB', tile: '#FCF9F3', tileLine: '#E4DAC8', note: '#8B5E34', grain: [96, 84, 64]
    },
    qingci: {
        paper: '#EFF3F2', ink: '#2F3B38', soft: '#5F706B', accent: '#2F6B5C',
        line: '#BFCFCB', tile: '#F8FBFA', tileLine: '#DCE7E3', note: '#8B5E34', grain: [70, 96, 90]
    },
    zhuyin: {
        paper: '#F6F3EC', ink: '#333A30', soft: '#68705F', accent: '#5A7A55',
        line: '#C9D1BE', tile: '#FCFBF6', tileLine: '#E3E6D8', note: '#8B5E34', grain: [90, 100, 80]
    },
    tanmu: {
        paper: '#F5EFE8', ink: '#4A3A30', soft: '#7A6858', accent: '#8B5E34',
        line: '#D4C2AC', tile: '#FBF8F3', tileLine: '#E9DCCB', note: '#8A2A2A', grain: [110, 88, 66]
    }
};

function poemSkinPalette(id) {
    return POEM_SKIN_PALETTES[id] || POEM_SKIN_PALETTES.xuan;
}

function poemSkinFont(size, bold) {
    return (bold ? 'bold ' : '') + size + 'px ' + POEM_SKIN_SERIF;
}

function poemSkinRandom(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function() {
        s = s * 16807 % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function poemSkinRound(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function poemSkinBg(ctx, W, H, pal) {
    var g = pal.grain, rnd = poemSkinRandom(W * 131 + H * 17 + 7), cols = 7, rows = Math.max(5, Math.round(H / 92));
    var gw = W / cols, gh = H / rows, types = ['dot', 'line', 'leaf', 'curl', 'hill', 'wave'], gx, gy, cx, cy, t, s, k;
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (gy = 0; gy < rows; gy++) {
        for (gx = 0; gx < cols; gx++) {
            if (rnd() > 0.55) continue;
            cx = gx * gw + gw / 2 + (rnd() - 0.5) * gw * 0.6;
            cy = gy * gh + gh / 2 + (rnd() - 0.5) * gh * 0.6;
            t = types[Math.floor(rnd() * types.length)];
            if (t === 'dot') {
                ctx.fillStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',' + (0.12 + rnd() * 0.1).toFixed(2) + ')';
                ctx.beginPath();
                ctx.arc(cx, cy, 1.5 + rnd() * 2.2, 0, Math.PI * 2);
                ctx.fill();
            } else if (t === 'line') {
                var ang = rnd() * Math.PI, len = 8 + rnd() * 14;
                ctx.strokeStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',0.16)';
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
                ctx.stroke();
            } else if (t === 'leaf') {
                s = 5 + rnd() * 6;
                ctx.strokeStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',0.18)';
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.quadraticCurveTo(cx + s * 0.5, cy - s, cx + s, cy - s * 0.6);
                ctx.moveTo(cx, cy);
                ctx.quadraticCurveTo(cx - s * 0.5, cy - s, cx - s, cy - s * 0.6);
                ctx.stroke();
            } else if (t === 'curl') {
                s = 6 + rnd() * 6;
                ctx.strokeStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',0.16)';
                ctx.beginPath();
                ctx.arc(cx, cy, s, Math.PI * 0.9, Math.PI * 1.9);
                ctx.stroke();
            } else if (t === 'hill') {
                s = 7 + rnd() * 6;
                ctx.strokeStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',0.18)';
                ctx.beginPath();
                ctx.moveTo(cx - s, cy);
                ctx.lineTo(cx, cy - s * 0.7);
                ctx.lineTo(cx + s, cy);
                ctx.stroke();
            } else {
                s = 6 + rnd() * 5;
                ctx.strokeStyle = 'rgba(' + g[0] + ',' + g[1] + ',' + g[2] + ',0.15)';
                ctx.beginPath();
                for (k = 0; k < 3; k++) {
                    ctx.moveTo(cx + k * s, cy + 2);
                    ctx.quadraticCurveTo(cx + k * s + s / 2, cy + 2 - s * 0.5, cx + k * s + s, cy + 2);
                }
                ctx.stroke();
            }
        }
    }
}

function poemSkinFrame(ctx, W, H, pal) {
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(14.5, 14.5, W - 29, H - 29);
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.28;
    ctx.strokeRect(18.5, 18.5, W - 37, H - 37);
    ctx.globalAlpha = 1;
}

function poemSkinSeal(ctx, x, y, size, text, pal) {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = pal.paper;
    ctx.font = poemSkinFont(Math.round(size * 0.56), true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + size / 2, y + size / 2 + 1);
    ctx.textBaseline = 'alphabetic';
}

function poemSkinTile(ctx, x, y, w, h, r, pal) {
    poemSkinRound(ctx, x, y, w, h, r);
    ctx.fillStyle = pal.tile;
    ctx.fill();
    ctx.strokeStyle = pal.tileLine;
    ctx.lineWidth = 1;
    ctx.stroke();
}

function poemSkinDivider(ctx, x, y, w, pal) {
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 0.5);
    ctx.lineTo(x + w, y + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
}