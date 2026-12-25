import { Spinner } from "@/components/ui/spinner";

/** Shown while the first page loads, which can take a while if the server is asleep. */
export function LoadingScreen() {
  return (
    <div className="flex h-svh items-center justify-center gap-2 text-sm">
      <Spinner className="text-primary" />
      Loading...
    </div>
  );
}
