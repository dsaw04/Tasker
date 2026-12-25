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
  const inputProps = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? errorId : undefined,
    ...props,
  };

  return (
    <Field data-invalid={Boolean(error)}>
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAction}
      </div>
      {type === "password" ? (
        <InputGroup className="bg-white">
          <InputGroupInput
            type={isRevealed ? "text" : "password"}
            {...inputProps}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={isRevealed ? "Hide password" : "Show password"}
              onClick={() => setIsRevealed((revealed) => !revealed)}
            >
              {isRevealed ? <EyeOff /> : <Eye />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      ) : (
        <Input type={type} className="bg-white" {...inputProps} />
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
}
