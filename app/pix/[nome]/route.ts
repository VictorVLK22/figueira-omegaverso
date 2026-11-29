import { NextRequest, NextResponse } from "next/server";
import { demo, snapshot } from "@/lib/db";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ nome: string }> },
) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  try {
    if (demo()) return new NextResponse(null, { status: 404, headers });
    const row = await snapshot(),
      { nome } = await params;
    if (row.doc.settings.qr !== "/pix/" + nome)
      return new NextResponse(null, { status: 404, headers });
    const encoded = process.env.PURI_QR_BASE64;
    if (!encoded) return new NextResponse(null, { status: 404, headers });
    const bytes = Buffer.from(encoded, "base64");
    const png = bytes
      .subarray(0, 8)
      .equals(Buffer.from("89504e470d0a1a0a", "hex"));
    const webp =
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP";
    if (!(png || webp)) return new NextResponse(null, { status: 415, headers });
    return new NextResponse(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": png ? "image/png" : "image/webp" },
    });
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }
}
