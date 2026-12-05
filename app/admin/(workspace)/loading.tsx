export default function AdminWorkspaceLoading() {
  return (
    <main className="admin-overview" aria-busy="true" aria-label="Loading section">
      <div
        style={{
          height: 112,
          borderRadius: 20,
          border: '1px solid rgba(139, 92, 255, .18)',
          background: 'linear-gradient(120deg, rgba(20, 16, 44, .75), rgba(11, 9, 26, .6))',
          marginBottom: 20,
        }}
      />
      <div className="overview-stats">
        {[0, 1, 2, 3].map(i => (
          <article key={i} style={{ minHeight: 108, opacity: 0.55 }}>
            <div style={{ height: 14, width: '55%', borderRadius: 6, background: 'rgba(222, 218, 244, .1)' }} />
            <div style={{ height: 28, width: '38%', borderRadius: 8, background: 'rgba(139, 92, 255, .2)', marginTop: 12 }} />
          </article>
        ))}
      </div>
      <div
        style={{
          height: 280,
          borderRadius: 18,
          border: '1px solid rgba(139, 92, 255, .16)',
          background: 'rgba(13, 11, 25, .65)',
          marginTop: 18,
        }}
      />
    </main>
  );
}
