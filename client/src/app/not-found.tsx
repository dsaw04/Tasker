import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent } from "@/components/ui/empty";

export default function NotFoundPage() {
  return (
    <Empty className="h-svh">
      <img
        src="/assets/tasker-not-found.svg"
        alt="Page not found"
        className="w-full max-w-md"
      />
      <EmptyContent>
        <Button asChild>
          <Link to="/">Back to Tasker</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
