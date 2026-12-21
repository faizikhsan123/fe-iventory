import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent } from "../ui/dialog";
import { Input } from "../ui/input";
import FormAlert from "../common/FormAlert";
import { dialogContentClass, inputClass, labelClass, selectClass } from "@/lib/formStyles";
import { applyServerErrors } from "@/lib/formErrors";
import { DialogActions, DialogHead, FieldError, Required } from "./DialogParts";
import { toastSuccess } from "@/lib/toast";
import {
  primaryRole,
  roleLabel,
  useUserActions,
  type ManagedUser,
  type RoleOption,
} from "@/hooks/Users/useUsers";
import {
  PASSWORD_MIN,
  userCreateSchema,
  userUpdateSchema,
  type UserCreateForm,
  type UserUpdateForm,
} from "@/schemas/User";

type BodyProps = { roles: RoleOption[]; onClose: () => void; onSuccess: () => void };

// ---------- tambah akun ----------
const CREATE_FIELDS = ["name", "email", "password", "password_confirmation", "role"] as const;

function CreateUserBody({ roles, onClose, onSuccess }: BodyProps) {
  const { saving, create } = useUserActions();
  const [alert, setAlert] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UserCreateForm>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: { name: "", email: "", password: "", password_confirmation: "", role: "" },
  });

  const submit = async (values: UserCreateForm) => {
    setAlert("");
    const res = await create(values);
    if (!res.ok) {
      setAlert(applyServerErrors(res, CREATE_FIELDS, setError));
      return;
    }
    toastSuccess("User created successfully");
    onClose();
    onSuccess();
  };

  return (
    <>
      <DialogHead title="Add User" description="Create a new account and assign its role" />
      <form onSubmit={handleSubmit(submit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="user-name" className={labelClass}>
                Name <Required />
              </label>
              <Input
                id="user-name"
                autoComplete="off"
                className={inputClass}
                disabled={saving}
                aria-invalid={Boolean(errors.name)}
                aria-describedby="user-name-error"
                {...register("name")}
              />
              <FieldError id="user-name-error" message={errors.name?.message} />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="user-email" className={labelClass}>
                Email <Required />
              </label>
              <Input
                id="user-email"
                type="email"
                autoComplete="off"
                className={inputClass}
                disabled={saving}
                aria-invalid={Boolean(errors.email)}
                aria-describedby="user-email-error"
                {...register("email")}
              />
              <FieldError id="user-email-error" message={errors.email?.message} />
            </div>

            <div className="space-y-2">
              <label htmlFor="user-password" className={labelClass}>
                Password <Required />
              </label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                disabled={saving}
                aria-invalid={Boolean(errors.password)}
                aria-describedby="user-password-error user-password-hint"
                {...register("password")}
              />
              <p id="user-password-hint" className="text-xs text-[#50688C]">
                At least {PASSWORD_MIN} characters
              </p>
              <FieldError id="user-password-error" message={errors.password?.message} />
            </div>

            <div className="space-y-2">
              <label htmlFor="user-password-confirmation" className={labelClass}>
                Confirm Password <Required />
              </label>
              <Input
                id="user-password-confirmation"
                type="password"
                autoComplete="new-password"
                className={inputClass}
                disabled={saving}
                aria-invalid={Boolean(errors.password_confirmation)}
                aria-describedby="user-password-confirmation-error"
                {...register("password_confirmation")}
              />
              <FieldError id="user-password-confirmation-error" message={errors.password_confirmation?.message} />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="user-role" className={labelClass}>
                Role <Required />
              </label>
              <select
                id="user-role"
                className={selectClass}
                disabled={saving}
                aria-invalid={Boolean(errors.role)}
                aria-describedby="user-role-error"
                {...register("role")}
              >
                <option value="">-- Select Role --</option>
                {roles.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.label}
                  </option>
                ))}
              </select>
              <FieldError id="user-role-error" message={errors.role?.message} />
            </div>
          </div>

          <FormAlert message={alert} />
        </div>

        <DialogActions saving={saving} submitLabel="Add User" onCancel={onClose} />
      </form>
    </>
  );
}

// ---------- ubah akun ----------
// "role" sengaja tidak dipetakan ke field: errors.role saat edit = pelanggaran aturan
// (turunkan role sendiri / admin terakhir) -> tampil sebagai alert + toast.
const UPDATE_FIELDS = ["name", "email"] as const;

function EditUserBody({ user, isSelf, roles, onClose, onSuccess }: BodyProps & { user: ManagedUser; isSelf: boolean }) {
  const { saving, update } = useUserActions();
  const [alert, setAlert] = useState("");
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UserUpdateForm>({
    resolver: zodResolver(userUpdateSchema),
    // role tetap ikut terkirim walau field-nya tidak dirender (akun sendiri)
    defaultValues: { name: user.name, email: user.email, role: primaryRole(user) ?? "" },
  });

  const submit = async (values: UserUpdateForm) => {
    setAlert("");
    const res = await update(user.id, values);
    if (!res.ok) {
      setAlert(applyServerErrors(res, UPDATE_FIELDS, setError));
      return;
    }
    if (isSelf) {
      // segarkan nama/email di sidebar untuk akun yang sedang login
      try {
        const stored = JSON.parse(localStorage.getItem("user") ?? "null");
        if (stored) localStorage.setItem("user", JSON.stringify({ ...stored, name: values.name, email: values.email }));
      } catch {
        // data user lokal rusak: abaikan, akan terisi ulang saat login berikutnya
      }
    }
    toastSuccess("User updated successfully");
    onClose();
    onSuccess();
  };

  return (
    <>
      <DialogHead title="Edit User" description={user.email} />
      <form onSubmit={handleSubmit(submit)} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="space-y-2">
            <label htmlFor="edit-user-name" className={labelClass}>
              Name <Required />
            </label>
            <Input
              id="edit-user-name"
              className={inputClass}
              disabled={saving}
              aria-invalid={Boolean(errors.name)}
              aria-describedby="edit-user-name-error"
              {...register("name")}
            />
            <FieldError id="edit-user-name-error" message={errors.name?.message} />
          </div>

          <div className="space-y-2">
            <label htmlFor="edit-user-email" className={labelClass}>
              Email <Required />
            </label>
            <Input
              id="edit-user-email"
              type="email"
              className={inputClass}
              disabled={saving}
              aria-invalid={Boolean(errors.email)}
              aria-describedby="edit-user-email-error"
              {...register("email")}
            />
            <FieldError id="edit-user-email-error" message={errors.email?.message} />
          </div>

          <div className="space-y-2">
            {isSelf ? (
              <>
                <p className={labelClass}>Role</p>
                <p className="flex h-11 items-center rounded-lg border border-[#BFCCE3] bg-[#DBE2EF] px-3 text-sm text-[#112D4E]">
                  {roleLabel(primaryRole(user), roles)}
                </p>
                <p className="text-xs text-[#50688C]">You cannot change the role of your own account.</p>
              </>
            ) : (
              <>
                <label htmlFor="edit-user-role" className={labelClass}>
                  Role <Required />
                </label>
                <select
                  id="edit-user-role"
                  className={selectClass}
                  disabled={saving}
                  aria-invalid={Boolean(errors.role)}
                  aria-describedby="edit-user-role-error"
                  {...register("role")}
                >
                  <option value="">-- Select Role --</option>
                  {roles.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </>
            )}
            <FieldError id="edit-user-role-error" message={errors.role?.message} />
          </div>

          <FormAlert message={alert} />
        </div>

        <DialogActions saving={saving} submitLabel="Save Changes" onCancel={onClose} />
      </form>
    </>
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ManagedUser | null; // null = tambah
  isSelf: boolean;
  roles: RoleOption[];
  onSuccess: () => void;
};

// Body dipasang di dalam DialogContent: state form selalu segar tiap dialog dibuka (tanpa effect reset).
const UserFormDialog = ({ open, onOpenChange, user, isSelf, roles, onSuccess }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={dialogContentClass}>
      {user ? (
        <EditUserBody
          user={user}
          isSelf={isSelf}
          roles={roles}
          onClose={() => onOpenChange(false)}
          onSuccess={onSuccess}
        />
      ) : (
        <CreateUserBody roles={roles} onClose={() => onOpenChange(false)} onSuccess={onSuccess} />
      )}
    </DialogContent>
  </Dialog>
);

export default UserFormDialog;
