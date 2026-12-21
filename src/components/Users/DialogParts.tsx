import { Loader2, UserCog } from "lucide-react";
import { DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";

// Potongan UI yang dipakai bersama oleh dialog Manajemen User.

export const FieldError = ({ id, message }: { id: string; message?: string }) =>
  message ? (
    <p id={id} className="text-xs font-medium text-[#B3261E] sm:text-sm">
      {message}
    </p>
  ) : null;

export function DialogHead({ title, description }: { title: string; description: string }) {
  return (
    <DialogHeader className="shrink-0 border-b border-[#BFCCE3] bg-[#DBE2EF] px-4 py-4 pr-12 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#112D4E] text-white">
          <UserCog className="h-5 w-5" />
        </div>
        <div className="min-w-0 text-left">
          <DialogTitle className="text-lg font-extrabold text-[#112D4E]">{title}</DialogTitle>
          <DialogDescription className="mt-0.5 text-sm text-[#50688C]">{description}</DialogDescription>
        </div>
      </div>
    </DialogHeader>
  );
}

export function DialogActions({ saving, submitLabel, onCancel }: { saving: boolean; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#DBE2EF] bg-[#F9F7F7] p-4 sm:flex-row sm:justify-end sm:px-6">
      <Button
        type="button"
        variant="outline"
        disabled={saving}
        onClick={onCancel}
        className="h-11 rounded-lg border-[#BFCCE3] bg-white font-semibold text-[#112D4E] hover:bg-[#DBE2EF]"
      >
        Cancel
      </Button>
      <Button
        type="submit"
        disabled={saving}
        className="h-11 gap-2 rounded-lg bg-[#112D4E] px-5 font-bold text-white hover:bg-[#0B2240]"
      >
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Saving...
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </div>
  );
}

export const Required = () => <span className="text-[#B3261E]">*</span>;
