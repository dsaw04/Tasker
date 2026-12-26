import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

interface TextFieldProps extends ComponentProps<typeof Input> {
  label: string;
  /** Shown at the end of the label's row, e.g. a link. */
  labelAction?: ReactNode;
  /** Validation message; also marks the input as invalid. */
  error?: string;
}

/** Labelled input for the auth forms. Password inputs get a visibility toggle. */
export function TextField({
  label,
  labelAction,
  error,
  type = "text",
  ...props
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [isRevealed, setIsRevealed] = useState(false);
  const Icon = isRevealed ? EyeOff : Eye;
  const inputProps = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    ...props,
  };

  return (
    <Field data-invalid={Boolean(error)} className="gap-1.5">
      <div className="flex min-h-6 items-center justify-between">
        <FieldLabel htmlFor={id} className="text-[15px]/6 font-medium">
          {label}
        </FieldLabel>
        {labelAction}
      </div>
      {type === "password" ? (
        <InputGroup className="h-12 rounded-[10px]">
          <InputGroupInput
            type={isRevealed ? "text" : "password"}
            className="h-full px-3.5 md:text-base"
            {...inputProps}
          />
          <InputGroupAddon
            align="inline-end"
            className="py-0 pr-0.5 has-[>button]:mr-0"
          >
            <InputGroupButton
              className="size-10.5 rounded-lg"
              aria-label={`${isRevealed ? "Hide" : "Show"} ${label.toLowerCase()}`}
              onClick={() => setIsRevealed((revealed) => !revealed)}
            >
              <Icon className="size-5" strokeWidth={1.75} />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      ) : (
        <Input
          type={type}
          className="h-12 rounded-[10px] px-3.5 md:text-base"
          {...inputProps}
        />
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
}
