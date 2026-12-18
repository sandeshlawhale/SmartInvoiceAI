import jsPDF from "jspdf";
import { drawElement } from "@/lib/draw-element";
import { formatDate } from "@/lib/utils";

const MARGIN_MM = 12;

const SVG_STYLES = ["fill", "stroke", "stroke-width", "font-size"];

/** Turns the copy that is drawn light, not the page itself. */
function makeLight(copy: Document, element: HTMLElement) {
  copy.documentElement.classList.remove("dark");
  copy.documentElement.style.colorScheme = "light";
  // html2canvas paints these icons under their label; the word is enough
  element.querySelectorAll("td svg").forEach((icon) => icon.remove());
  // Charts and icons arrive with the styles of the page written into them, and
  // they are drawn on their own, where the theme's variables do not exist
  const shapes = Array.from(element.querySelectorAll<SVGElement>("svg, svg *"));
  shapes.forEach((shape) => shape.removeAttribute("style"));
  shapes.forEach((shape) => {
    const style = copy.defaultView!.getComputedStyle(shape);
    SVG_STYLES.forEach((name) => shape.setAttribute(name, style.getPropertyValue(name)));
    shape.setAttribute("font-family", "Arial, Helvetica, sans-serif"); // web fonts are missing there too
  });
}

/** Saves the dashboard as a one-page A4 PDF, always in the light theme. */
export async function exportDashboardPdf(element: HTMLElement) {
  const today = new Date();
  const canvas = await drawElement(element, { scale: 2, onclone: makeLight });

  const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
  pdf.setFont("helvetica", "bold").setFontSize(16).text("Sales report", MARGIN_MM, 18);
  pdf.setFont("helvetica", "normal").setFontSize(10).text(formatDate(today), MARGIN_MM, 24);

  const top = 30;
  const maxWidth = pdf.internal.pageSize.getWidth() - 2 * MARGIN_MM;
  const maxHeight = pdf.internal.pageSize.getHeight() - top - MARGIN_MM;
  const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
  pdf.addImage(
    canvas.toDataURL("image/png"),
    "PNG",
    MARGIN_MM,
    top,
    canvas.width * scale,
    canvas.height * scale,
    undefined,
    "FAST"
  );
  pdf.save(`sales-report-${today.toISOString().slice(0, 10)}.pdf`);
}
