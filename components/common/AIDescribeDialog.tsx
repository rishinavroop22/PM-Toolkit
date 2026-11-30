"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";

const MIN = 20;

/**
 * Confirms the project description sent to the assistant (SPEC §6.1: textarea prefilled from the project).
 * The text is editable; if `onSaveDescription` is given, an edited text can be kept as the project description.
 */
export function AIDescribeDialog({
  open,
  onOpenChange,
  title,
  explainer,
  initial,
  submitLabel,
  loading,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  explainer: React.ReactNode;
  initial: string;
  submitLabel: string;
  loading: boolean;
  onSubmit: (description: string) => void;
}) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (open) setText(initial);
  }, [open, initial]);
  const tooShort = text.trim().length < MIN;

  return (
    <Dialog open={open} onOpenChange={(o) => !loading && onOpenChange(o)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-ai" /> {title}
          </DialogTitle>
          <DialogDescription>{explainer}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tooShort && !loading) onSubmit(text.trim());
          }}
        >
          <Field label="Project description" htmlFor="ai-desc" hint="Prefilled from project settings. The more specific, the better the suggestions." error={text && tooShort ? "Add a little more detail (a sentence or two)." : undefined}>
            <Textarea id="ai-desc" rows={7} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          </Field>
          <p className="mt-3 text-small font-normal text-muted">
            Suggestions arrive as drafts marked <span className="text-ai">AI</span>. Nothing counts until you approve it.
          </p>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={loading} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={tooShort || loading}>
              {loading ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
              {loading ? "Thinking…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
