import "./globals.css";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import QuickPreviewModal from "../components/QuickPreviewModal";
import ToastHost from "../components/Toast";

export const metadata = {
  title: {
    default: "HAIXEMPHIM — Rạp phim cá nhân của bạn",
    template: "%s | HAIXEMPHIM"
  },
  description:
    "Xem phim bộ, phim lẻ, hoạt hình Vietsub và thuyết minh chất lượng cao với giao diện mượt mà trên cả PC và di động."
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0b0f"
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Navbar />
        {children}
        <footer className="site-footer">
          <div className="container site-footer__inner">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                className="brand__mark"
                style={{ width: 22, height: 22, fontSize: 12, borderRadius: 5 }}
                aria-hidden="true"
              >
                H
              </span>
              <strong style={{ color: "var(--text-2)", letterSpacing: "0.03em" }}>
                HAIXEMPHIM
              </strong>
              <span>· Rạp phim cá nhân</span>
            </div>
            <div>Tối ưu cho PC &amp; Mobile · Lưu tự động trên thiết bị của bạn</div>
          </div>
        </footer>
        <BottomNav />
        <QuickPreviewModal />
        <ToastHost />
      </body>
    </html>
  );
}
