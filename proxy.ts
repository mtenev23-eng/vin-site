import { NextRequest, NextResponse } from "next/server";

const closurePage = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Salvage VIN History - Website Closed</title>
  <style>
    body {
      background: #101216;
      color: #f3f4f6;
      font-family: Arial, sans-serif;
      text-align: center;
      padding: 100px 24px;
    }
    h1 { font-size: 32px; }
    p { color: #9ca3af; line-height: 1.7; }
    a { color: #f5b942; }
  </style>
</head>
<body>
  <h1>Salvage VIN History</h1>
  <p>This website has permanently ceased operations.</p>
  <p>Thank you for your support.</p>
  <p>For assistance, contact us on
    <a href="https://t.me/AutoAuctionBase">Telegram</a>.
  </p>
</body>
</html>`;

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (
    pathname === "/robots.txt" ||
    pathname === "/api/stripe/webhook" ||
    pathname === "/api/nowpayments/webhook" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin/") ||
    pathname.startsWith("/_next/static/") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  return new NextResponse(
    request.method === "HEAD" ? null : closurePage,
    {
      status: pathname === "/" ? 200 : 410,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      },
    }
  );
}

export const config = {
  matcher: "/:path*",
};