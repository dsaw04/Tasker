import { z } from "zod";
import { TASK_STATUSES } from "./types";

/**
 * @param unchangedDate Input value of the task being edited. An overdue task may
 * keep its date, but any newly picked date has to be in the future.
 */
export const createTaskFormSchema = (unchangedDate?: string) =>
  z.object({
    description: z.string().trim().min(1, "Description is required."),
    date: z
      .string()
      .min(1, "Date is required.")
      .refine(
        (value) => value === unchangedDate || new Date(value) >= new Date(),
        "Date cannot be in the past."
      ),
    status: z.enum(TASK_STATUSES),
  });

export type TaskFormValues = z.infer<ReturnType<typeof createTaskFormSchema>>;
