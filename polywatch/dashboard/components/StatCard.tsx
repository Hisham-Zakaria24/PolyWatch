export default function StatCard({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="card stat">
      <span className="label">{label}</span>
      <span className={`value ${tone ?? ''}`}>{value}</span>
    </div>
  );
}
