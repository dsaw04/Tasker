import { useQuery } from "@tanstack/react-query";
import Lottie from "lottie-react";

const getAnimationUrl = (streak: number) => {
  if (streak < 50) return "/animations/Streak.json";
  if (streak < 100) return "/animations/Streak-Orange.json";
  if (streak < 500) return "/animations/Streak-Red.json";
  return "/animations/Streak-Blue.json";
};

export default function StreakFlame({ streak }: { streak: number }) {
  const url = getAnimationUrl(streak);
  const { data } = useQuery({
    queryKey: ["animation", url],
    queryFn: async ({ signal }): Promise<unknown> => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(`Failed to load ${url}`);
      return response.json();
    },
    staleTime: Infinity,
  });

  return data ? <Lottie animationData={data} className="h-full" /> : null;
}
