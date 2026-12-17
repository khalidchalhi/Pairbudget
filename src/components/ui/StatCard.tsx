interface StatCardProps {
  title: string;
  value: string;
}

export default function StatCard({ title, value }: StatCardProps) {
  return (
    <div className="stat">
      <div className="stat-lbl">{title}</div>
      <div className="stat-val"><bdi>{value}</bdi></div>
    </div>
  );
}
