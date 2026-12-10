export default function SearchLoading() {
  return (
    <main className="container page-offset">
      <div className="skeleton" style={{ width: 200, height: 32, marginBottom: 16 }} />
      <div className="skeleton" style={{ width: "100%", height: 60, marginBottom: 24 }} />
      <div className="mgrid">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ aspectRatio: "2 / 3" }} />
        ))}
      </div>
    </main>
  );
}
