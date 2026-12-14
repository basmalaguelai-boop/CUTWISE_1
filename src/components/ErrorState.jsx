import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorState({
  title = "This page could not load",
  message,
  onRetry,
  className,
}) {
  return (
    <div
      className={`rounded-[2px] border border-destructive/30 bg-destructive/5 px-6 py-10 text-center ${
        className || ""
      }`}
    >
      <TriangleAlert className="mx-auto h-5 w-5 text-destructive" strokeWidth={1.75} />
      <h2 className="mt-3 text-sm font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">
        {message || "Something went wrong while loading. Try again."}
      </p>
      {onRetry && (
        <Button size="sm" variant="outline" className="mt-4 rounded-[2px]" onClick={onRetry}>
          <RotateCw className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
          Retry
        </Button>
      )}
    </div>
  );
}