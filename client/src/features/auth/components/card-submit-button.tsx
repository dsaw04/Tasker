import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

export function CardSubmitButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      type="submit"
      className="w-full bg-linear-to-r from-secondary to-primary hover:from-primary hover:to-forest-green dark:hover:to-primary-hover"
      {...props}
    />
  );
}
