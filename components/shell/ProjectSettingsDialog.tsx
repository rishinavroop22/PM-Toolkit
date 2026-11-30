"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { todayISODate } from "@/lib/defaults";
import type { Project } from "@/lib/types";

const formSchema = z.object({
  name: z.string().trim().min(1, "Give the project a name."),
  client: z.string().trim(),
  description: z.string(),
  type: z.enum(["web", "mobile", "desktop", "embedded", "other"]),
  currency: z.enum(["INR", "USD"]),
  laborRatePerPM: z
    .number({ error: "Enter a number." })
    .min(0, "Labour rate can't be negative.")
    .refine((v) => v > 0, "Labour rate must be above zero."),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a start date."),
  durationUnit: z.enum(["days", "weeks"]),
});

export type ProjectFormValues = z.infer<typeof formSchema>;

const TYPE_LABELS: Record<Project["type"], string> = {
  web: "Web app",
  mobile: "Mobile app",
  desktop: "Desktop app",
  embedded: "Embedded system",
  other: "Other",
};

function toValues(p?: Project): ProjectFormValues {
  return {
    name: p?.name ?? "",
    client: p?.client ?? "",
    description: p?.description ?? "",
    type: p?.type ?? "web",
    currency: p?.currency ?? "INR",
    laborRatePerPM: p?.laborRatePerPM ?? 60000,
    startDate: p?.startDate?.slice(0, 10) ?? todayISODate(),
    durationUnit: p?.durationUnit ?? "weeks",
  };
}

export function ProjectSettingsDialog({
  open,
  onOpenChange,
  project,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  project?: Project; // undefined → create mode
  onSubmit: (values: ProjectFormValues) => void;
}) {
  const isCreate = !project;
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProjectFormValues>({ resolver: zodResolver(formSchema), defaultValues: toValues(project) });

  useEffect(() => {
    if (open) reset(toValues(project));
  }, [open, project, reset]);

  const currency = watch("currency");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isCreate ? "New project" : "Project settings"}</DialogTitle>
          <DialogDescription>
            {isCreate
              ? "The basics. You can change any of this later."
              : "Currency, labour rate and start date feed every cost and calendar date in the toolkit."}
          </DialogDescription>
        </DialogHeader>

        <form
          id="project-form"
          onSubmit={handleSubmit((v) => {
            onSubmit(v);
            onOpenChange(false);
          })}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          noValidate
        >
          <Field label="Project name" htmlFor="pf-name" error={errors.name?.message} className="sm:col-span-2">
            <Input id="pf-name" autoFocus aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Client (optional)" htmlFor="pf-client">
            <Input id="pf-client" {...register("client")} />
          </Field>
          <Field label="Project type" htmlFor="pf-type">
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="pf-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_LABELS).map(([v, l]) => (
                      <SelectItem key={v} value={v}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            label="Description"
            htmlFor="pf-desc"
            hint="Used by the AI assistant to suggest function points and risks."
            className="sm:col-span-2"
          >
            <Textarea id="pf-desc" rows={3} {...register("description")} />
          </Field>
          <Field label="Currency" htmlFor="pf-currency">
            <Controller
              control={control}
              name="currency"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="pf-currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INR">INR — ₹ (lakh/crore)</SelectItem>
                    <SelectItem value="USD">USD — $</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            label={`Labour rate per person-month (${currency === "INR" ? "₹" : "$"})`}
            htmlFor="pf-rate"
            hint="Burdened cost: salary plus overheads."
            error={errors.laborRatePerPM?.message}
          >
            <Input
              id="pf-rate"
              type="number"
              min={0}
              step={1000}
              aria-invalid={!!errors.laborRatePerPM}
              {...register("laborRatePerPM", { valueAsNumber: true })}
            />
          </Field>
          <Field label="Start date" htmlFor="pf-start" error={errors.startDate?.message}>
            <Input id="pf-start" type="date" className="font-mono" {...register("startDate")} />
          </Field>
          <Field label="Task duration unit" htmlFor="pf-unit">
            <Controller
              control={control}
              name="durationUnit"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="pf-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weeks">Weeks</SelectItem>
                    <SelectItem value="days">Days</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="project-form">
            {isCreate ? "Create project" : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
