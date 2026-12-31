
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconClassName,
}: StatCardProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconClassName}`}>
          <Icon size={18} />
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-3xl font-semibold tracking-tight text-slate-900">
          {value}
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      </div>
    </section>
  );
}
