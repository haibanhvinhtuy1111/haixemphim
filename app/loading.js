export default function HomeLoading() {
  return (
    <main>
      <div
        className="skeleton"
        style={{
          width: "100%",
          height: "clamp(460px, 68vh, 640px)",
          borderRadius: 0
        }}
      />
      <div className="container" style={{ marginTop: 28 }}>
        {[0, 1].map((row) => (
          <div key={row} style={{ marginBottom: 32 }}>
            <div
              className="skeleton"
              style={{ width: 220, height: 24, marginBottom: 14 }}
            />
            <div className="mgrid">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ aspectRatio: "2 / 3" }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
