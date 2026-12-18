import html2canvas, { type Options } from "html2canvas";

/** Draws a part of the page for a PDF. */
export async function drawElement(element: HTMLElement, options: Partial<Options>) {
  // html2canvas finds the text baseline with a temporary inline <img> in the
  // body. Tailwind makes images display:block, which pushes all text down.
  const baselineFix = document.createElement("style");
  baselineFix.textContent = "body > div > img { display: inline !important; }";
  document.head.appendChild(baselineFix);
  try {
    return await html2canvas(element, { useCORS: true, logging: false, ...options });
  } finally {
    baselineFix.remove();
  }
}
