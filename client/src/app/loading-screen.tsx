import { LeafLoader } from "@/components/leaf-loader";

/** Shown while the first page loads, which can take a while if the server is asleep. */
export function LoadingScreen() {
  return (
    // Fades in after a moment, so that it doesn't flash when loading is quick.
    <div
      role="status"
      className="flex h-svh animate-in flex-col items-center justify-center gap-6 text-xl font-semibold tracking-[-0.02em] delay-200 duration-300 fill-mode-both fade-in"
    >
      <LeafLoader />
      Loading...
    </div>
  );
}
