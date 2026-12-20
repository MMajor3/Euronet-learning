/* ==========================================================================
   Euronet Group E-Learning — Zero-Dependency A4 Landscape PDF 1.4 Generator
   Draws a crisp high-DPI certificate with Jost (full Polish diacritics)
   onto an offscreen canvas and wraps the JPEG stream into a valid PDF Blob.
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};

  function formatDatePl(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr.slice(0, 10);
    return d.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let current = '';
    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    return lines;
  }

  function base64ToUint8Array(base64) {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function buildPdfFromJpeg(jpegBytes, imgWidth, imgHeight) {
    // A4 Landscape in PDF points: 842 x 595
    const pageW = 842;
    const pageH = 595;
    const encoder = new TextEncoder();

    const chunks = [];
    const offsets = [0];
    let cursor = 0;

    function pushBytes(arr) {
      chunks.push(arr);
      cursor += arr.length;
    }

    function pushStr(str) {
      pushBytes(encoder.encode(str));
    }

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    // Obj 1: Catalog
    offsets.push(cursor);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Obj 2: Pages
    offsets.push(cursor);
    pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    // Obj 3: Page
    offsets.push(cursor);
    pushStr(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
    );

    // Obj 4: Image XObject (DCTDecode JPEG)
    offsets.push(cursor);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Obj 5: Page Content Stream
    const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets.push(cursor);
    pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

    // Cross-reference table
    const xrefOffset = cursor;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }

    pushStr(
      `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
    );

    return new Blob(chunks, { type: 'application/pdf' });
  }

  async function renderCertificateCanvas(cert) {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch { /* ignore */ }
    }

    const W = 1684;
    const H = 1190;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Clean white A4 canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Outer architectural frame
    ctx.strokeStyle = '#e2e8ed';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    // Euronet dark top header band (#020e18)
    ctx.fillStyle = '#020e18';
    ctx.fillRect(48, 48, W - 96, 152);

    // Subtle 4px mint signature rule under header band (#3ee0a8)
    ctx.fillStyle = '#3ee0a8';
    ctx.fillRect(48, 200, W - 96, 4);

    // Euronet wordmark inside dark header
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 42px Jost, system-ui, sans-serif';
    ctx.fillText('euro', 112, 122);
    const euroW = ctx.measureText('euro').width;
    ctx.font = '300 42px Jost, system-ui, sans-serif';
    ctx.fillStyle = '#e8f0f5';
    ctx.fillText('net', 112 + euroW, 122);
    const netW = ctx.measureText('net').width;

    // Small square glyph matching euronet.net.pl
    const gx = 112 + euroW + netW + 10;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx, 108, 26, 26);
    ctx.strokeStyle = '#020e18';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(gx + 5, 113, 16, 16);
    ctx.fillStyle = '#020e18';
    ctx.beginPath();
    ctx.arc(gx + 13, 121, 3, 0, Math.PI * 2);
    ctx.fill();

    // Right side of dark header: Portal & Certificate Code
    ctx.textAlign = 'right';
    ctx.fillStyle = '#3ee0a8';
    ctx.font = '500 18px Jost, system-ui, sans-serif';
    ctx.fillText('EURONET GROUP · PLATFORMA SZKOLENIOWA', W - 112, 104);
    ctx.fillStyle = '#c9d6e0';
    ctx.font = '400 20px Jost, system-ui, sans-serif';
    ctx.fillText(`Nr certyfikatu: ${cert.certificate_code}`, W - 112, 138);

    // Body content (left-aligned editorial Swiss precision)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#003f63';
    ctx.font = '500 21px Jost, system-ui, sans-serif';
    ctx.fillText('CERTYFIKAT UKOŃCZENIA SZKOLENIA · ISO/IEC 27001 / SZBI', 112, 304);

    ctx.fillStyle = '#64748b';
    ctx.font = '300 24px Jost, system-ui, sans-serif';
    ctx.fillText('Zaświadcza się, że', 112, 372);

    // Recipient full name
    const recipientName = cert.user ? cert.user.full_name : 'Uczestnik szkolenia';
    ctx.fillStyle = '#0f1b24';
    ctx.font = '400 66px Jost, system-ui, sans-serif';
    ctx.fillText(recipientName, 112, 456);

    // Organization & Group line
    const orgName = cert.organization ? cert.organization.name : 'Organizacja klienta';
    const grpName = cert.group ? ` · Grupa: ${cert.group.name}` : '';
    ctx.fillStyle = '#475569';
    ctx.font = '400 24px Jost, system-ui, sans-serif';
    ctx.fillText(`${orgName}${grpName}`, 112, 506);

    // Divider line
    ctx.strokeStyle = '#e2e8ed';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(112, 552);
    ctx.lineTo(W - 112, 552);
    ctx.stroke();

    // Completion statement + Course Title
    ctx.fillStyle = '#64748b';
    ctx.font = '300 24px Jost, system-ui, sans-serif';
    ctx.fillText('ukończył(a) szkolenie i pozytywnie zaliczył(a) egzamin weryfikujący wiedzę z zakresu:', 112, 614);

    const courseTitle = cert.course ? cert.course.title : 'Szkolenie ISO/IEC 27001';
    ctx.fillStyle = '#0f1b24';
    ctx.font = '500 40px Jost, system-ui, sans-serif';
    const titleLines = wrapLines(ctx, courseTitle, W - 224);
    let yPos = 678;
    titleLines.forEach((line) => {
      ctx.fillText(line, 112, yPos);
      yPos += 52;
    });

    // Course details (plain middot text)
    const clauses = cert.course ? cert.course.clause_summary : 'ISO/IEC 27001:2022';
    ctx.fillStyle = '#003f63';
    ctx.font = '400 22px Jost, system-ui, sans-serif';
    ctx.fillText(
      `Wersja programu: ${cert.course_version}  ·  Wynik egzaminu: ${cert.score_percent}%  ·  Zakres: ${clauses}`,
      112,
      yPos + 20
    );

    // Bottom audit metadata row (4 columns)
    const footerY = 928;
    ctx.strokeStyle = '#e2e8ed';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(112, footerY - 36);
    ctx.lineTo(W - 112, footerY - 36);
    ctx.stroke();

    const cols = [
      { label: 'DATA WYDANIA', value: formatDatePl(cert.issued_at), x: 112 },
      { label: 'NUMER CERTYFIKATU', value: cert.certificate_code, x: 500 },
      { label: 'WYNIK EGZAMINU', value: `${cert.score_percent}% (Zaliczono)`, x: 920 },
      { label: 'WYSTAWCA', value: 'Euronet Group · euronet.net.pl', x: 1240 },
    ];

    cols.forEach((col) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 16px Jost, system-ui, sans-serif';
      ctx.fillText(col.label, col.x, footerY);
      ctx.fillStyle = '#0f1b24';
      ctx.font = '400 22px Jost, system-ui, sans-serif';
      ctx.fillText(col.value, col.x, footerY + 36);
    });

    // Legal / Audit footnote
    ctx.fillStyle = '#64748b';
    ctx.font = '300 17px Jost, system-ui, sans-serif';
    ctx.fillText(
      'Dokument wygenerowany elektronicznie w systemie szkoleniowym Euronet Group jako dowód realizacji wymagań ISO/IEC 27001 (Klauzula 7.2, 7.3, A.6.3).',
      112,
      1078
    );

    return canvas;
  }

  async function downloadCertificatePdf(cert) {
    const canvas = await renderCertificateCanvas(cert);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64 = dataUrl.split(',')[1];
    const jpegBytes = base64ToUint8Array(base64);
    const pdfBlob = buildPdfFromJpeg(jpegBytes, canvas.width, canvas.height);

    const safeCode = String(cert.certificate_code || 'EG-SZBI').replace(/[^A-Za-z0-9_-]+/g, '_');
    const filename = `Certyfikat_${safeCode}.pdf`;

    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  window.EuronetApp.PDF = {
    downloadCertificatePdf,
    formatDatePl,
  };
})();
