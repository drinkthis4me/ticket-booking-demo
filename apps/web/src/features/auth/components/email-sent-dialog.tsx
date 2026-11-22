"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ticket-booking/ui/components/dialog";

interface EmailSentDialogProps {
  open: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

export function EmailSentDialog({ open, onOpenChange }: EmailSentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => onOpenChange?.(isOpen)}>
      <DialogContent>
        <DialogTitle>Sent.</DialogTitle>
        <DialogDescription className="mt-2">
          Check spam if you don't see it within a minute.
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
