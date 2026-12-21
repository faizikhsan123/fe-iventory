import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent } from "../ui/dialog";
import { Input } from "../ui/input";
import FormAlert from "../common/FormAlert";
import { dialogContentClass, inputClass, labelClass } from "@/lib/formStyles";
import { applyServerErrors } from "@/lib/formErrors";
import { toastSuccess } from "@/lib/toast";
import { useUserActions, type ManagedUser } from "@/hooks/Users/useUsers";
import { PASSWORD_MIN, passwordSchema, type PasswordForm } from "@/schemas/User";
import { DialogActions, DialogHead, FieldError, Required } from "./DialogParts";

const FIELDS = ["password", "password_confirmation"] as const;

function ResetPasswordBody({ user, onClose }: { user: ManagedUser; onClose: () => void }) {
  const { saving, resetPassword } = useUserActions();
  const [alert, setAlert] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", password_confirmation: "" },
  });

  const submit = async (values: PasswordForm) => {
    setAlert("");
    const res = await resetPassword(user.id, values);
    if (!res.ok) {
      setAlert(applyServerErrors(res, FIELDS, setError));
      return;
    }
    toastSuccess(`Password for ${user.name} has been changed`);
    onClose();
  };

  return (
    <>
      <DialogHead title="Reset Password" description={`${user.name} · ${user.email}`} />
      <form onSubmit={handleSubmit(submit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="space-y-2">
            <label htmlFor="reset-password" className={labelClass}>
              New Password <Required />
            </label>
            <Input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              className={inputClass}
              disabled={saving}
              aria-invalid={Boolean(errors.password)}
              aria-describedby="reset-password-error reset-password-hint"
              {...register("password")}
            />
            <p id="reset-password-hint" className="text-xs text-[#50688C]">
              At least {PASSWORD_MIN} characters
            </p>
            <FieldError id="reset-password-error" message={errors.password?.message} />
          </div>

          <div className="space-y-2">
            <label htmlFor="reset-password-confirmation" className={labelClass}>
              Confirm New Password <Required />
            </label>
            <Input
              id="reset-password-confirmation"
              type="password"
              autoComplete="new-password"
              className={inputClass}
              disabled={saving}
              aria-invalid={Boolean(errors.password_confirmation)}
              aria-describedby="reset-password-confirmation-error"
              {...register("password_confirmation")}
            />
            <FieldError id="reset-password-confirmation-error" message={errors.password_confirmation?.message} />
          </div>

          <FormAlert message={alert} />
        </div>

        <DialogActions saving={saving} submitLabel="Change Password" onCancel={onClose} />
      </form>
    </>
  );
}

type Props = { user: ManagedUser | null; onOpenChange: (open: boolean) => void };

const ResetPasswordDialog = ({ user, onOpenChange }: Props) => (
  <Dialog open={user !== null} onOpenChange={onOpenChange}>
    <DialogContent className={dialogContentClass}>
      {user && <ResetPasswordBody user={user} onClose={() => onOpenChange(false)} />}
    </DialogContent>
  </Dialog>
);

export default ResetPasswordDialog;
