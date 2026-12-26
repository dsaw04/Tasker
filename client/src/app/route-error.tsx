import { TriangleAlert } from "lucide-react";
import { useRevalidator, useRouteError } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getErrorMessage } from "@/lib/api-error";
import { PageLoadError } from "./lazy-page";

/** Fallback for a route whose loader or component threw. */
export function RouteError() {
  const error = useRouteError();
  const { revalidate, state } = useRevalidator();
  const isRetrying = state === "loading";

  const retry = () => {
    if (error instanceof PageLoadError) window.location.reload();
    else void revalidate();
  };

  return (
    <Empty className="h-svh">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TriangleAlert />
        </EmptyMedia>
        <EmptyTitle>This page couldn't load</EmptyTitle>
        <EmptyDescription>{getErrorMessage(error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button disabled={isRetrying} onClick={retry}>
          {isRetrying ? "Retrying..." : "Try again"}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
