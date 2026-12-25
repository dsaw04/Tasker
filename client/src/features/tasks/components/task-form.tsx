import { zodResolver } from "@hookform/resolvers/zod";
import { addMinutes } from "date-fns";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { SegmentedControl } from "@/components/segmented-control";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { joinDateTime, toDayKey, toTimeInputValue } from "@/lib/dates";
import { getInitialDay } from "../calendar-days";
import { createTaskFormSchema } from "../schemas";
import {
  TASK_STATUS_LABELS,
  TASK_STATUSES,
  type Task,
  type TaskInput,
} from "../types";

const STATUS_OPTIONS = TASK_STATUSES.map((status) => ({
  value: status,
  label: TASK_STATUS_LABELS[status],
}));

const LABEL_CLASS = "text-[15px]/6 font-medium";
const INPUT_CLASS =
  "h-12 rounded-[10px] px-3.5 text-base transition-shadow focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:inset-ring-1 focus-visible:inset-ring-primary md:text-base";

const DEFAULT_TIME = "09:00";

/** Right now, or the morning of the selected day if that is still to come. */
const getNewTaskDate = (selectedDay: string | null) => {
  const soon = addMinutes(new Date(), 1);
  const day = toDayKey(getInitialDay(selectedDay));
  return day > toDayKey(soon) ? joinDateTime(day, DEFAULT_TIME) : soon;
};

interface TaskFormProps {
  /** The task being edited; omit it to create a new one. */
  task?: Task;
  /** The day that a new task starts out with, as `yyyy-MM-dd`. */
  selectedDay?: string | null;
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  onSubmit: (input: TaskInput) => void;
}

export function TaskForm({
  task,
  selectedDay = null,
  submitLabel,
  pendingLabel,
  isPending,
  onSubmit,
}: TaskFormProps) {
  // Fixed when the form opens, so a background refetch can't change it mid-edit.
  const [initial] = useState(() => {
    const date = task?.date ?? getNewTaskDate(selectedDay);
    return { task, day: toDayKey(date), time: toTimeInputValue(date) };
  });
  const initialDate = joinDateTime(initial.day, initial.time);
  const { control, register, handleSubmit, formState } = useForm({
    resolver: zodResolver(createTaskFormSchema(task && initialDate)),
    defaultValues: {
      description: initial.task?.description ?? "",
      day: initial.day,
      time: initial.time,
      status: initial.task?.status ?? "to-do",
    },
  });
  const { errors } = formState;

  const submit = handleSubmit(({ day, time, ...values }) => {
    const date = joinDateTime(day, time);
    // The inputs drop seconds, so an untouched date keeps its original value.
    const isDateUnchanged = initial.task && date === initialDate;
    onSubmit({
      ...values,
      date: isDateUnchanged ? initial.task!.date : new Date(date).toISOString(),
    });
  });

  return (
    <form noValidate onSubmit={submit} className="grid gap-5.5">
      <FieldGroup className="gap-5.5">
        <Field
          data-invalid={Boolean(errors.description)}
          className="gap-1.5"
        >
          <FieldLabel htmlFor="task-description" className={LABEL_CLASS}>
            Task description
          </FieldLabel>
          <Input
            className={INPUT_CLASS}
            id="task-description"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>

        <div className="grid grid-cols-[1.2fr_1fr] items-start gap-3 sm:grid-cols-[1.3fr_1fr]">
          <Field data-invalid={Boolean(errors.day)} className="gap-1.5">
            <FieldLabel htmlFor="task-day" className={LABEL_CLASS}>
              Date
            </FieldLabel>
            <Input
              className={INPUT_CLASS}
              id="task-day"
              type="date"
              min={toDayKey(new Date())}
              aria-invalid={Boolean(errors.day)}
              {...register("day")}
            />
            <FieldError errors={[errors.day]} />
          </Field>

          <Field data-invalid={Boolean(errors.time)} className="gap-1.5">
            <FieldLabel htmlFor="task-time" className={LABEL_CLASS}>
              Time
            </FieldLabel>
            <Input
              className={INPUT_CLASS}
              id="task-time"
              type="time"
              aria-invalid={Boolean(errors.time)}
              {...register("time")}
            />
            <FieldError errors={[errors.time]} />
          </Field>
        </div>

        <FieldSet className="gap-0">
          <FieldLegend className="text-[15px]/6 data-[variant=legend]:text-[15px]">
            Type
          </FieldLegend>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <SegmentedControl
                label="Type"
                options={STATUS_OPTIONS}
                value={field.value}
                onChange={field.onChange}
                className="bg-muted"
                itemClassName="h-10"
              />
            )}
          />
        </FieldSet>
      </FieldGroup>

      <DialogFooter>
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="border-border-strong hover:bg-surface max-sm:h-12"
          >
            Cancel
          </Button>
        </DialogClose>
        <Button
          type="submit"
          size="xl"
          className="hover:bg-primary-hover max-sm:h-13"
          disabled={isPending}
        >
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
