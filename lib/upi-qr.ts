import QRCode from "qrcode";

interface UpiPayment {
  upiId?: string;
  name?: string;
  amount: number;
  note: string;
}

const encode = (text: string) => encodeURIComponent(text).replace(/%40/g, "@");

/** The link UPI apps open with the payee and amount filled in. */
export function upiLink({ upiId, name, amount, note }: UpiPayment): string | null {
  const id = upiId?.trim() || "";
  if (!/^[\w.-]{2,}@[a-z0-9.]{2,}$/i.test(id) || !(amount > 0)) return null;
  const values = { pa: id, pn: name?.trim() || id, am: amount.toFixed(2), cu: "INR", tn: note };
  const query = Object.entries(values).map(([key, value]) => `${key}=${encode(value)}`);
  return `upi://pay?${query.join("&")}`;
}

/** A QR code as an SVG image, made in the browser without any outside service. */
export function qrImage(text: string): string {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: "M" }).modules;
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  // Drawn large, so it stays sharp in PDFs
  const pixels = size * 12;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" ` +
    `viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${path}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
