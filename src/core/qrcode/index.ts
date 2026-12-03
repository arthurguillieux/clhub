import QRCode from "qrcode";

/**
 * Plain dark-on-white SVG markup (not a data URL): this one is scanned off a projector or
 * a laptop across a room, where contrast beats matching the theme.
 */
export async function buzzerQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#08080d", light: "#ffffff" },
  });
}
