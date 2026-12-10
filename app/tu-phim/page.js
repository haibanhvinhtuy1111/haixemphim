import { Suspense } from "react";
import LibraryClient from "../../components/LibraryClient";

export const metadata = {
  title: "Tủ phim cá nhân"
};

export default function PersonalLibraryPage() {
  return (
    <main className="container page-offset">
      <div className="catalog-title-row">
        <div>
          <h1 className="page-title">Tủ phim cá nhân</h1>
          <p className="page-subtitle">
            Tiếp tục xem dở và quản lý danh sách phim yêu thích ngay trên thiết bị của bạn
          </p>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="mgrid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ aspectRatio: "2 / 3" }} />
            ))}
          </div>
        }
      >
        <LibraryClient />
      </Suspense>
    </main>
  );
}
