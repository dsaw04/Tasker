import { zodResolver } from "@hookform/resolvers/zod";
import { addMinutes } from "date-fns";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { toDateTimeInputValue } from "@/lib/dates";
import { createTaskFormSchema } from "../schemas";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskInput,
} from "../types";

interface TaskFormProps {
  /** The task being edited; omit it to create a new one. */
  task?: Task;
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  onSubmit: (input: TaskInput) => void;
}

export function TaskForm({
  task,
  submitLabel,
  pendingLabel,
  isPending,
  onSubmit,
}: TaskFormProps) {
  // Fixed when the form opens, so a background refetch can't change it mid-edit.
  const [initial] = useState(() => ({
    task,
    date: toDateTimeInputValue(task?.date ?? addMinutes(new Date(), 1)),
  }));
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(createTaskFormSchema(task && initial.date)),
    defaultValues: {
      description: initial.task?.description ?? "",
      date: initial.date,
      status: initial.task?.status ?? "to-do",
    },
  });
  const { errors } = formState;

  const submit = handleSubmit(({ date, ...values }) => {
    // The input drops seconds, so an untouched date keeps its original value.
    const isDateUnchanged = initial.task && date === initial.date;
    onSubmit({
      ...values,
      date: isDateUnchanged ? initial.task!.date : new Date(date).toISOString(),
    });
  });

  return (
    <form noValidate onSubmit={submit} className="grid gap-4">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.description)}>
          <FieldLabel htmlFor="task-description">Task Description</FieldLabel>
          <Input
            id="task-description"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>

        <Field data-invalid={Boolean(errors.date)}>
          <FieldLabel htmlFor="task-date">Date and Time</FieldLabel>
          <Input
            id="task-date"
            type="datetime-local"
            min={toDateTimeInputValue(new Date())}
            aria-invalid={Boolean(errors.date)}
            {...register("date")}
          />
          <FieldError errors={[errors.date]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="task-status">Nature of the Task</FieldLabel>
          <NativeSelect
            id="task-status"
            className="w-full"
            {...register("status")}
          >
            {TASK_STATUSES.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
