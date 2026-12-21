import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent } from "../ui/dialog";
import { Input } from "../ui/input";
import FormAlert from "../common/FormAlert";
import { dialogContentClass, inputClass, labelClass } from "@/lib/formStyles";
import { applyServerErrors } from "@/lib/formErrors";
import { toastSuccess } from "@/lib/toast";
import { useUserActions } from "@/hooks/Users/useUsers";
import { PASSWORD_MIN, ownPasswordSchema, type OwnPasswordForm } from "@/schemas/User";
import { DialogActions, DialogHead, FieldError, Required } from "./DialogParts";

// Ganti password akun sendiri (semua role) -> PUT /me/password. 422 per field, 429 (throttle) jadi pesan umum.
const FIELDS = ["current_password", "password", "password_confirmation"] as const;

const PASSWORD_FIELDS: { name: (typeof FIELDS)[number]; label: string; autoComplete: string }[] = [
  { name: "current_password", label: "Current Password", autoComplete: "current-password" },
  { name: "password", label: "New Password", autoComplete: "new-password" },
  { name: "password_confirmation", label: "Confirm New Password", autoComplete: "new-password" },
];

function ChangePasswordBody({ onClose }: { onClose: () => void }) {
  const { saving, changeOwnPassword } = useUserActions();
  const [alert, setAlert] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<OwnPasswordForm>({
    resolver: zodResolver(ownPasswordSchema),
    defaultValues: { current_password: "", password: "", password_confirmation: "" },
  });

  const submit = async (values: OwnPasswordForm) => {
    setAlert("");
    const res = await changeOwnPassword(values);
    if (!res.ok) {
      setAlert(applyServerErrors(res, FIELDS, setError));
      return;
    }
    toastSuccess("Your password has been changed");
    onClose();
  };

  return (
    <>
      <DialogHead title="Change Password" description="Update the password of your own account" />
      <form onSubmit={handleSubmit(submit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {PASSWORD_FIELDS.map((f) => {
            const id = `own-${f.name}`;
            return (
              <div key={f.name} className="space-y-2">
                <label htmlFor={id} className={labelClass}>
                  {f.label} <Required />
                </label>
                <Input
                  id={id}
                  type="password"
                  autoComplete={f.autoComplete}
                  className={inputClass}
                  disabled={saving}
                  aria-invalid={Boolean(errors[f.name])}
                  aria-describedby={`${id}-error`}
                  {...register(f.name)}
                />
                {f.name === "password" && (
                  <p className="text-xs text-[#50688C]">At least {PASSWORD_MIN} characters</p>
                )}
                <FieldError id={`${id}-error`} message={errors[f.name]?.message} />
              </div>
            );
          })}

          <FormAlert message={alert} />
        </div>

        <DialogActions saving={saving} submitLabel="Change Password" onCancel={onClose} />
      </form>
    </>
  );
}

const ChangePasswordDialog = ({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={dialogContentClass}>
      {open && <ChangePasswordBody onClose={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>
);

export default ChangePasswordDialog;
