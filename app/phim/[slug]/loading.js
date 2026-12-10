export default function MovieLoading() {
  return (
    <main className="container page-offset">
      <div className="skeleton" style={{ width: 240, height: 18, marginBottom: 14 }} />
      <div
        className="skeleton"
        style={{ width: "100%", aspectRatio: "16 / 9", borderRadius: 18 }}
      />
      <div
        className="skeleton"
        style={{ width: "100%", height: 56, marginTop: 12 }}
      />
      <div
        className="skeleton"
        style={{ width: "100%", height: 240, marginTop: 20, borderRadius: 18 }}
      />
    </main>
  );
}
