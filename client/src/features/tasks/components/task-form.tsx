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
import { Textarea } from "@/components/ui/textarea";
import { joinDateTime, toDayKey, toTimeInputValue } from "@/lib/dates";
import { cn } from "@/lib/utils";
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

/** For focusing the notes when the form opens for them. */
export const NOTES_ID = "task-notes";

const LABEL_CLASS = "text-[15px]/6 font-medium";
const INPUT_CLASS = "h-12";
const BOX_CLASS =
  "rounded-[10px] px-3.5 text-base transition-shadow focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:inset-ring-1 focus-visible:inset-ring-primary md:text-base";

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
  const { control, register, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(createTaskFormSchema(task && initialDate)),
    defaultValues: {
      description: initial.task?.description ?? "",
      notes: initial.task?.notes ?? "",
      day: initial.day,
      time: initial.time,
      status: initial.task?.status ?? "to-do",
    },
  });
  const { errors } = formState;

  const submit = handleSubmit(({ day, time, ...values }) => {
    const pickedDate = joinDateTime(day, time);
    if (initial.task && pickedDate === initialDate) {
      // The inputs drop seconds, so an untouched date keeps its original value.
      onSubmit({ ...values, date: initial.task.date });
      return;
    }

    const now = new Date();
    let date = new Date(pickedDate);
    if (date < now) {
      // It was allowed, so it means "now", which is when it is saved.
      date = now;
      setValue("day", toDayKey(now));
      setValue("time", toTimeInputValue(now));
    }
    onSubmit({ ...values, date: date.toISOString() });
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
            className={cn(BOX_CLASS, INPUT_CLASS)}
            id="task-description"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          <FieldError errors={[errors.description]} />
        </Field>

        <Field data-invalid={Boolean(errors.notes)} className="gap-1.5">
          <FieldLabel htmlFor={NOTES_ID} className={cn(LABEL_CLASS, "gap-1")}>
            Notes{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Textarea
            className={cn(
              BOX_CLASS,
              "max-h-54 min-h-18 resize-none py-2.75 leading-6 max-sm:max-h-42"
            )}
            id={NOTES_ID}
            placeholder="Add details, links or a list"
            aria-invalid={Boolean(errors.notes)}
            {...register("notes")}
          />
          <FieldError errors={[errors.notes]} />
        </Field>

        <div className="grid grid-cols-[1.2fr_1fr] items-start gap-3 sm:grid-cols-[1.3fr_1fr]">
          <Field data-invalid={Boolean(errors.day)} className="gap-1.5">
            <FieldLabel htmlFor="task-day" className={LABEL_CLASS}>
              Date
            </FieldLabel>
            <Input
              className={cn(BOX_CLASS, INPUT_CLASS)}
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
              className={cn(BOX_CLASS, INPUT_CLASS)}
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

      {/* On phones it stays above the keyboard while the form scrolls. */}
      <DialogFooter className="max-sm:sticky max-sm:-bottom-5 max-sm:-mx-5 max-sm:-mb-5 max-sm:flex-row max-sm:border-t max-sm:bg-popover max-sm:px-5 max-sm:pt-3 max-sm:pb-4">
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="border-border-strong hover:bg-surface max-sm:flex-[3]"
          >
            Cancel
          </Button>
        </DialogClose>
        <Button
          type="submit"
          size="xl"
          className="hover:bg-primary-hover max-sm:flex-[5]"
          disabled={isPending}
        >
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
