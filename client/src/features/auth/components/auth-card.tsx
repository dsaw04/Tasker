import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <Card className="w-full max-w-sm bg-gray-100 md:bg-gray-100/75 md:backdrop-blur-xl dark:bg-card md:dark:bg-card/75">
      <CardHeader className="text-center">
        <CardTitle
          role="heading"
          aria-level={1}
          className="bg-linear-to-r from-secondary to-primary bg-clip-text text-transparent"
        >
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
