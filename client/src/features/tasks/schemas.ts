import { startOfMinute, subMinutes } from "date-fns";
import { z } from "zod";
import { joinDateTime } from "@/lib/dates";
import { TASK_STATUSES } from "./types";

const MAX_NOTES_LENGTH = 5000;

/**
 * The inputs have no seconds, so the current minute has always begun already.
 * That one and the minute before it, in case the form was open for a while,
 * mean "now".
 */
const getEarliestDate = () => subMinutes(startOfMinute(new Date()), 1);

/**
 * @param unchangedDate Day and time of the task being edited. An overdue task
 * may keep its date, but any newly picked date has to be now or in the future.
 */
export const createTaskFormSchema = (unchangedDate?: string) =>
  z
    .object({
      description: z.string().trim().min(1, "Description is required."),
      notes: z
        .string()
        .trim()
        .max(MAX_NOTES_LENGTH, "Notes can be up to 5,000 characters."),
      day: z.string().min(1, "Date is required."),
      time: z.string().min(1, "Time is required."),
      status: z.enum(TASK_STATUSES),
    })
    .refine(
      ({ day, time }) => {
        const date = joinDateTime(day, time);
        return date === unchangedDate || new Date(date) >= getEarliestDate();
      },
      { path: ["day"], message: "Date cannot be in the past." }
    );

export type TaskFormValues = z.infer<ReturnType<typeof createTaskFormSchema>>;
