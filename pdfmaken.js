// Kleine pdf-maker zonder bibliotheek: zet foto's (JPEG) elk op een eigen A4-pagina, met een kopje erboven.
// Gebruikt door Documenten ("Delen als pdf"). Tekst in Helvetica (WinAnsi), dus Nederlandse en Spaanse letters werken.

const A4 = [595.28, 841.89], M = 28, HEAD = 26;

// Blob (jpg, png, heic...) naar JPEG-bytes met afmetingen, via een canvas
export async function toJpeg(blob, maxPx = 2200) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const jb = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.88));
    return { bytes: new Uint8Array(await jb.arrayBuffer()), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}

// Tekst naar WinAnsi-bytes (Latin-1 is daar een goede benadering van), haakjes en backslash escapen
function pdfText(s) {
  return String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[^\x20-\xff]/g, '?').replace(/([\\()])/g, '\\$1');
}

// pages: [{ title, img: { bytes, w, h } }] -> Blob (application/pdf)
export function makePdf(pages) {
  const parts = [], offs = [];
  let len = 0;
  const enc = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
  const push = b => { parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; push(enc(`${n} 0 obj\n`)); for (const b of [].concat(body)) push(typeof b === 'string' ? enc(b) : b); push(enc('\nendobj\n')); };
  push(enc('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'));
  // 1 catalogus, 2 pagina's, 3 lettertype, daarna per pagina: pagina, inhoud, afbeelding
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  pages.forEach((p, i) => {
    const n = 4 + i * 3, { w, h, bytes } = p.img;
    const bw = A4[0] - 2 * M, bh = A4[1] - 2 * M - HEAD;
    const k = Math.min(bw / w, bh / h), dw = w * k, dh = h * k;
    const x = (A4[0] - dw) / 2, y = M + (bh - dh);   // bovenaan, onder het kopje
    const cs = `BT /F1 14 Tf ${M} ${(A4[1] - M - 14).toFixed(2)} Td (${pdfText(p.title || '')}) Tj ET\nq ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4[0]} ${A4[1]}] /Resources << /Font << /F1 3 0 R >> /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, [`<< /Length ${cs.length} >>\nstream\n`, cs, '\nendstream']);
    obj(n + 2, [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`, bytes, '\nendstream']);
  });
  const count = 4 + pages.length * 3, xref = len;
  let x = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let n = 1; n < count; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
  push(enc(x + `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  return new Blob(parts, { type: 'application/pdf' });
}
