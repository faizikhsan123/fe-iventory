import { memo, useState } from "react";
import { KeyRound, SquarePen, Trash2, UsersRound } from "lucide-react";
import { Button } from "../ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import SearchBar from "../common/SearchBar";
import Pagination from "../common/Pagination";
import { ListEmpty, ListError, ListSkeleton } from "../common/ListStates";
import { primaryRole, roleLabel, useUserList, type ManagedUser, type RoleOption } from "@/hooks/Users/useUsers";
import { formatServerDate } from "@/lib/tanggal";
import { dangerIconButtonClass, iconButtonClass, selectClass } from "@/lib/formStyles";

type Props = {
  refreshKey: number;
  roles: RoleOption[];
  currentUserId: number | null;
  onEdit: (u: ManagedUser) => void;
  onResetPassword: (u: ManagedUser) => void;
  onDelete: (u: ManagedUser) => void;
};

const th = "px-4 font-bold text-[#112D4E]";
const td = "px-4 py-3 align-middle";

const ROLE_BADGE: Record<string, string> = {
  admin: "border-[#112D4E] bg-[#112D4E] text-white",
  office: "border-[#BFCCE3] bg-[#DBE2EF] text-[#112D4E]",
  service: "border-[#A8D5BA] bg-[#E6F4EA] text-[#1E6B3A]",
  sales: "border-[#F3D19C] bg-[#FFF4E0] text-[#7A4B00]",
};

function RoleBadge({ user, roles }: { user: ManagedUser; roles: RoleOption[] }) {
  const role = primaryRole(user);
  return (
    <span
      className={`inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-bold ${
        ROLE_BADGE[role ?? ""] ?? "border-[#BFCCE3] bg-white text-[#50688C]"
      }`}
    >
      {roleLabel(role, roles)}
    </span>
  );
}

const fmtDate = (d: string | null) => (d ? formatServerDate(d) : "-");

function Actions({ user, isSelf, onEdit, onResetPassword, onDelete }: { user: ManagedUser; isSelf: boolean } & Pick<
  Props,
  "onEdit" | "onResetPassword" | "onDelete"
>) {
  return (
    <div className="flex items-center gap-2">
      <Button
        size="icon"
        variant="outline"
        className={iconButtonClass}
        aria-label={`Edit user ${user.name}`}
        title="Edit"
        onClick={() => onEdit(user)}
      >
        <SquarePen size={16} />
      </Button>
      <Button
        size="icon"
        variant="outline"
        className={iconButtonClass}
        // reset akun sendiri mencabut token sendiri (ikut logout): pakai "Change Password" di menu profil
        aria-label={isSelf ? "Use Change Password in your profile menu" : `Reset password of ${user.name}`}
        title={isSelf ? "Use Change Password in your profile menu" : "Reset password"}
        disabled={isSelf}
        onClick={() => onResetPassword(user)}
      >
        <KeyRound size={16} />
      </Button>
      <Button
        size="icon"
        variant="outline"
        className={dangerIconButtonClass}
        aria-label={isSelf ? "You cannot delete your own account" : `Delete user ${user.name}`}
        title={isSelf ? "You cannot delete your own account" : "Delete"}
        disabled={isSelf}
        onClick={() => onDelete(user)}
      >
        <Trash2 size={16} className="text-[#B3261E]" />
      </Button>
    </div>
  );
}

const UserRow = memo(function UserRow({
  user,
  number,
  isSelf,
  roles,
  onEdit,
  onResetPassword,
  onDelete,
}: { user: ManagedUser; number: number; isSelf: boolean } & Omit<Props, "refreshKey" | "currentUserId">) {
  return (
    <TableRow className="border-[#DBE2EF] text-[#112D4E] transition-colors hover:bg-[#F9F7F7]">
      <TableCell className={`${td} text-center text-[#50688C]`}>{number}</TableCell>
      <TableCell className={td}>
        <span className="font-medium">{user.name}</span>
        {isSelf && <span className="ml-2 text-xs font-semibold text-[#3F72AF]">(you)</span>}
      </TableCell>
      <TableCell className={td}>{user.email}</TableCell>
      <TableCell className={td}>
        <RoleBadge user={user} roles={roles} />
      </TableCell>
      <TableCell className={td}>{fmtDate(user.created_at)}</TableCell>
      <TableCell className={td}>
        <Actions user={user} isSelf={isSelf} onEdit={onEdit} onResetPassword={onResetPassword} onDelete={onDelete} />
      </TableCell>
    </TableRow>
  );
});

const TableUsers = ({ refreshKey, roles, currentUserId, onEdit, onResetPassword, onDelete }: Props) => {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, isFetching } = useUserList({ search, role, page }, refreshKey);
  const offset = ((meta?.current_page ?? 1) - 1) * (meta?.per_page ?? 10);
  const filtered = Boolean(search || role);

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-[#DBE2EF] bg-white shadow-[0_2px_10px_rgb(17,45,78,0.06)] sm:rounded-xl">
      <div className="flex flex-col gap-3 border-b border-[#BFCCE3] bg-[#DBE2EF] p-4 md:flex-row md:items-center md:justify-between">
        <SearchBar
          placeholder="Search name or email..."
          busy={isFetching}
          onSearch={(keyword) => {
            setSearch(keyword);
            setPage(1);
          }}
        />
        <label className="flex items-center gap-2 md:w-56">
          <span className="sr-only">Filter by role</span>
          <select
            className={selectClass}
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {roles.map((r) => (
              <option key={r.name} value={r.name}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <ListSkeleton />}
      {error && <ListError message={error} />}

      {!loading && !error && data.length === 0 && (
        <ListEmpty
          icon={<UsersRound size={28} />}
          title="No users found"
          hint={filtered ? "Try another keyword or role filter" : "Add the first user account"}
        />
      )}

      {!loading && !error && data.length > 0 && (
        <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
          {/* Mobile: kartu */}
          <ul className="divide-y divide-[#DBE2EF] md:hidden">
            {data.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <li key={u.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-[#112D4E]">
                        {u.name}
                        {isSelf && <span className="ml-2 text-xs font-semibold text-[#3F72AF]">(you)</span>}
                      </p>
                      <p className="break-all text-xs text-[#50688C]">{u.email}</p>
                      <p className="mt-1 text-xs text-[#50688C]">Created: {fmtDate(u.created_at)}</p>
                    </div>
                    <RoleBadge user={u} roles={roles} />
                  </div>
                  <div className="mt-3 flex">
                    <Actions
                      user={u}
                      isSelf={isSelf}
                      onEdit={onEdit}
                      onResetPassword={onResetPassword}
                      onDelete={onDelete}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablet & desktop: tabel */}
          <div className="hidden w-full overflow-x-auto md:block">
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow className="bg-[#DBE2EF] hover:bg-[#DBE2EF]">
                  <TableHead className={`${th} w-12 text-center`}>No</TableHead>
                  <TableHead className={th}>Name</TableHead>
                  <TableHead className={th}>Email</TableHead>
                  <TableHead className={th}>Role</TableHead>
                  <TableHead className={th}>Created</TableHead>
                  <TableHead className={th}>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((u, i) => (
                  <UserRow
                    key={u.id}
                    user={u}
                    number={offset + i + 1}
                    isSelf={u.id === currentUserId}
                    roles={roles}
                    onEdit={onEdit}
                    onResetPassword={onResetPassword}
                    onDelete={onDelete}
                  />
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination meta={meta} unit="users" onChange={setPage} />
        </div>
      )}
    </div>
  );
};

export default TableUsers;
