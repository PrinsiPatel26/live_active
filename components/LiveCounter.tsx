const visitors = [
  { id: 1, country: 'United States', city: 'New York', visits: 190, device: 'Desktop' },
  { id: 2, country: 'United Kingdom', city: 'London', visits: 147, device: 'Mobile' },
  { id: 3, country: 'India', city: 'Bengaluru', visits: 210, device: 'Mobile' },
  { id: 4, country: 'Canada', city: 'Toronto', visits: 94, device: 'Desktop' },
];

export function LiveCounter() {
  const totalVisitors = visitors.reduce((sum, visitor) => sum + visitor.visits, 0);
  const activeNow = visitors.length * 21;
  const conversionRate = 12.4;

  return (
    <section className="counter-box">
      <div className="counter-header">
        <h1>Live Active Visitor</h1>
        <div className="status-pill">
          <span className="status-dot" />
          Active now
        </div>
      </div>

      <div className="summary">
        <div className="stat-card">
          <p className="stat-label">Total Visitors</p>
          <p className="stat-value">{totalVisitors}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Active Now</p>
          <p className="stat-value">{activeNow}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Conversion</p>
          <p className="stat-value">{conversionRate}%</p>
        </div>
      </div>

      <div className="table-wrap">
        <table className="visitor-table">
          <thead>
            <tr>
              <th>Country</th>
              <th>City</th>
              <th>Visits</th>
              <th>Device</th>
            </tr>
          </thead>
          <tbody>
            {visitors.map((visitor) => (
              <tr key={visitor.id}>
                <td>{visitor.country}</td>
                <td>{visitor.city}</td>
                <td>{visitor.visits}</td>
                <td>{visitor.device}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
