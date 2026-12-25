interface AuthHeadingProps {
  title: string;
  description: string;
}

export function AuthHeading({ title, description }: AuthHeadingProps) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-3xl/[1.15] font-semibold tracking-[-0.03em] md:text-[34px]/[1.15]">
        {title}
      </h1>
      <p className="text-pretty text-muted-foreground">{description}</p>
    </div>
  );
}
