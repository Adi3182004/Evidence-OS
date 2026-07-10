import { cn } from "@/lib/utils";
export function Avatar({
  initials,
  color,
  size = 28,
  className,
}: {
  initials: string;
  color: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-full font-medium text-background",
        className,
      )}
      style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}
    >
      {initials}
    </div>
  );
}
