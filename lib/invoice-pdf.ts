import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// Sheets are laid out 148 mm wide (A5). For A4 the result is enlarged.
const LAYOUT_WIDTH_MM = 148;
const BREAK_MARGIN_MM = 6;
const PAPER = {
  a4: { width: 210, height: 297, resolution: 3 },
  a5: { width: 148, height: 210, resolution: 2 },
};

/**
 * Renders an invoice sheet to a PDF in the paper size of its design. Long invoices continue on further
 * pages, and pages break between blocks (table rows and elements marked with
 * data-pdf-keep) instead of through them.
 */
export async function createInvoicePdf(sheet: HTMLElement): Promise<jsPDF> {
  const format = sheet.dataset.paper === "a5" ? "a5" : "a4";
  const paper = PAPER[format];
  const enlarge = paper.width / LAYOUT_WIDTH_MM;
  const layoutHeight = paper.height / enlarge;

  // Render a copy at exact page width, so the result does not depend on how
  // wide the preview happens to be on screen.
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;";
  const copy = sheet.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, {
    width: `${LAYOUT_WIDTH_MM}mm`,
    maxWidth: "none",
    height: "auto",
    minHeight: `${layoutHeight}mm`,
    aspectRatio: "auto",
    boxShadow: "none",
  });
  host.appendChild(copy);
  document.body.appendChild(host);

  // html2canvas finds the text baseline with a temporary inline <img> in the
  // body. Tailwind makes images display:block, which pushes all text down.
  const baselineFix = document.createElement("style");
  baselineFix.textContent = "body > div > img { display: inline !important; }";
  document.head.appendChild(baselineFix);

  try {
    await Promise.all(
      Array.from(copy.querySelectorAll("img")).map((img) => img.decode().catch(() => undefined))
    );

    const canvas = await html2canvas(copy, {
      scale: paper.resolution,
      useCORS: true,
      logging: false,
    });
    const bounds = copy.getBoundingClientRect();
    const scale = canvas.width / bounds.width;
    const blocks = Array.from(copy.querySelectorAll("tr, [data-pdf-keep]")).map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        top: Math.floor((rect.top - bounds.top) * scale),
        bottom: Math.ceil((rect.bottom - bounds.top) * scale),
      };
    });

    const pxPerMm = canvas.width / LAYOUT_WIDTH_MM;
    const pageHeight = Math.floor(layoutHeight * pxPerMm);
    const margin = Math.round(BREAK_MARGIN_MM * pxPerMm);
    const tolerance = 6; // sub-pixel rounding must not create an empty page

    const pdf = new jsPDF({ orientation: "p", unit: "mm", format, compress: true });
    let start = 0;

    while (start === 0 || canvas.height - start > tolerance) {
      const topMargin = start === 0 ? 0 : margin;
      const available = pageHeight - topMargin;
      let end = canvas.height;

      if (canvas.height - start > available + tolerance) {
        const limit = start + available - margin;
        end = limit;
        for (const block of blocks) {
          if (block.top > start && block.top < limit && block.bottom > limit) {
            end = Math.min(end, block.top);
          }
        }
      }

      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = end - start;
      const context = slice.getContext("2d");
      if (!context) throw new Error("Canvas is not available");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, slice.width, slice.height);
      context.drawImage(canvas, 0, -start);

      if (start > 0) pdf.addPage(format, "p");
      pdf.addImage(
        slice.toDataURL("image/png"),
        "PNG",
        0,
        (topMargin / pxPerMm) * enlarge,
        paper.width,
        (slice.height / pxPerMm) * enlarge,
        undefined,
        "FAST" // compressed without loss; the default stores raw pixels (7 MB a page)
      );
      start = end;
    }

    return pdf;
  } finally {
    host.remove();
    baselineFix.remove();
  }
}
