import { AnimatePresence } from "framer-motion";
import { NanduTableRow } from "../../components/admin/NanduAnimatedRow.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
  MoreVertical,
  RefreshCw,
  Power,
  Edit2,
} from "lucide-react";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import NanduAlert from "../../components/admin/NanduAlert.jsx";
import useAutoDismiss from "../../hooks/useAutoDismiss.js";
import NanduModal from "../../components/admin/NanduModal.jsx";
import NanduSelect from "../../components/admin/NanduSelect.jsx";
import { getAllBuildings } from "../../services/buildingService.js";
import {
  createStaffAccount,
  getStaffAccounts,
  updateStaffAccount,
  updateStaffAccountStatus,
} from "../../services/userService.js";
import { getRole } from "../../services/authService.js";

const EMPTY = {
  username: "",
  password: "",
  role: "BUILDING_ADMIN",
  buildingIds: [],
};

const ROLES = [
  { value: "BUILDING_ADMIN", label: "Building Admin" },
  { value: "SUPERVISOR", label: "Supervisor" },
];

const fieldStyle =
  "w-full min-h-11 rounded-lg border border-[#D9E3EA] bg-white px-3.5 py-2.5 text-sm text-[#183B5B] outline-none transition focus:border-[#183B5B] focus:ring-2 focus:ring-[#183B5B]/15";

const primaryStyle =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#183B5B] px-4 text-sm font-semibold text-white transition hover:bg-[#102F4B] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryStyle =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D9E3EA] bg-white px-4 text-sm font-semibold text-[#183B5B] transition hover:bg-[#E8F0F7] disabled:opacity-50";

const errorText = (error, fallback) => {
  const data = error?.response?.data;

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (data && typeof data === "object") {
    const messages = Object.values(data).filter(
      (value) => typeof value === "string"
    );

    if (messages.length) {
      return messages.join(" ");
    }
  }

  return fallback;
};

const roleName = (role) =>
  role === "BUILDING_ADMIN"
    ? "Building Admin"
    : role === "SUPERVISOR"
      ? "Supervisor"
      : role || "—";

export default function StaffAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const [confirmAccount, setConfirmAccount] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  const [mobileActionId, setMobileActionId] = useState(null);

  useAutoDismiss(
    error,
    useCallback(() => setError(""), []),
    4000
  );

  useAutoDismiss(
    success,
    useCallback(() => setSuccess(""), []),
    4000
  );

  const isAdmin =
    getRole()?.replace(/^ROLE_/i, "").toUpperCase() === "ADMIN";

  const loadData = useCallback(async (initial = false) => {
    if (initial) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const [staff, properties] = await Promise.all([
        getStaffAccounts(),
        getAllBuildings(),
      ]);

      setAccounts(Array.isArray(staff) ? staff : []);
      setBuildings(
        Array.isArray(properties) ? properties : []
      );

      setError("");
      return true;
    } catch (err) {
      setError(
        errorText(
          err,
          "Unable to load staff accounts. Please retry."
        )
      );

      return false;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);



  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const statusMatch =
        status === "ALL" ||
        (status === "ACTIVE"
          ? account.active
          : !account.active);

      const assignedBuildings = (account.buildingNames || []).join(", ");

      const textMatch = !term || [
        account.username,
        account.role,
        assignedBuildings,
      ].some((value) => String(value ?? "").toLowerCase().includes(term));

      return statusMatch && textMatch;
    });
  }, [accounts, search, status]);

  const openCreate = () => {
    setEditingAccount(null);
    setForm({
      ...EMPTY,
      buildingIds: [],
    });
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (account) => {
    setEditingAccount(account);

    setForm({
      username: account.username || "",
      password: "",
      role: account.role,
      buildingIds: (account.buildingIds || []).map(Number),
    });

    setFormError("");
    setMobileActionId(null);
    setFormOpen(true);
  };

  const toggleBuilding = (buildingId) => {
    setForm((old) => {
      const id = Number(buildingId);
      const selected = old.buildingIds.includes(id);

      return {
        ...old,
        buildingIds: selected
          ? old.buildingIds.filter((item) => item !== id)
          : [...old.buildingIds, id],
      };
    });
  };

  const submit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const payload = {
      username: form.username.trim(),
      role: form.role,
      buildingIds: form.buildingIds.map(Number),
    };

    if (
      !payload.username ||
      payload.buildingIds.length === 0
    ) {
      setFormError(
        "Please enter a username and select at least one building."
      );
      return;
    }

    if (!editingAccount && !form.password) {
      setFormError("Password is required.");
      return;
    }

    if (!editingAccount) {
      payload.password = form.password;
    }

    setSaving(true);
    setFormError("");

    try {
      if (editingAccount) {
        await updateStaffAccount(
          editingAccount.userId,
          payload
        );

        setSuccess("Staff account updated successfully.");
      } else {
        await createStaffAccount(payload);

        setSuccess("Staff account created successfully.");
      }

      setFormOpen(false);
      setForm(EMPTY);
      setEditingAccount(null);

      await loadData();
    } catch (err) {
      setFormError(
        errorText(
          err,
          editingAccount
            ? "Unable to update staff account."
            : "Unable to create staff account."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async () => {
    if (
      !confirmAccount ||
      processingId !== null
    ) {
      return;
    }

    const account = confirmAccount;
    const next = !account.active;

    setProcessingId(account.userId);
    setConfirmError("");

    try {
      await updateStaffAccountStatus(
        account.userId,
        next
      );

      setAccounts((list) =>
        list.map((entry) =>
          entry.userId === account.userId
            ? {
              ...entry,
              active: next,
            }
            : entry
        )
      );

      setConfirmAccount(null);
      setMobileActionId(null);

      setSuccess(
        `Account ${next ? "activated" : "deactivated"
        } successfully.`
      );
    } catch (err) {
      setConfirmError(
        errorText(
          err,
          "Unable to update account status."
        )
      );
    } finally {
      setProcessingId(null);
    }
  };

  const openStatusConfirmation = (account) => {
    setConfirmError("");
    setMobileActionId(null);
    setConfirmAccount(account);
  };

  return (
    <main className="min-h-screen bg-[var(--pg-bg)] px-4 py-5 text-[var(--pg-text)] sm:px-6 sm:py-7 xl:px-8">
      <div className="mx-auto max-w-7xl">

        <AdminHeader
          title="Staff Accounts"
        />

        {!isAdmin ? (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            Only Super Admin can manage staff accounts.
          </div>
        ) : (
          <>
            {/* ==============================
                DESKTOP HEADER
            ============================== */}

            <div className="mt-6 hidden flex-col gap-3 sm:flex sm:flex-row sm:items-center sm:justify-between md:flex">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B33A3A]">
                  Access management
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#183B5B]">
                  Staff directory{" "}
                  <span className="text-base font-medium text-[#64748B]">
                    ({accounts.length})
                  </span>
                </h2>
              </div>

              <button
                type="button"
                onClick={openCreate}
                disabled={
                  loading || !buildings.length
                }
                className={primaryStyle}
              >
                <Plus size={17} />
                Add staff account
              </button>
            </div>

            {/* ==============================
                MOBILE HEADER
            ============================== */}

            <div className="mt-4 md:hidden">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#B33A3A]">
                    Access management
                  </p>

                  <h2 className="mt-1 text-lg font-bold text-[#183B5B]">
                    Staff directory{" "}
                    <span className="text-sm font-medium text-[#78716C]">
                      ({accounts.length})
                    </span>
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={openCreate}
                  disabled={
                    loading ||
                    !buildings.length
                  }
                  aria-label="Add staff account"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183B5B] text-white disabled:opacity-50"
                >
                  <Plus size={17} />
                </button>
              </div>
            </div>

            {/* ==============================
                ALERTS
            ============================== */}

            <NanduAlert
              type="error"
              message={error}
              onDismiss={() => setError("")}
              actionLabel="Retry"
              onAction={() => loadData()}
              className="mt-4"
            />

            <NanduAlert
              type="success"
              message={success}
              onDismiss={() => setSuccess("")}
              className="mt-4"
            />

            {/* ==============================
                MOBILE FILTERS
            ============================== */}

            <section className="mt-4 md:hidden">
              <label className="flex h-11 w-full items-center gap-2 rounded-xl border border-[var(--pg-border)] bg-white px-3">
                <Search
                  size={16}
                  className="shrink-0 text-[#78716C]"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search username or building"
                  className="min-w-0 flex-1 border-0 bg-transparent text-[12px] text-[#183B5B] outline-none placeholder:text-[#78716C]"
                />
              </label>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {[
                  ["ALL", "All"],
                  ["ACTIVE", "Active"],
                  ["INACTIVE", "Inactive"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setStatus(key);
                      setMobileActionId(null);
                    }}
                    aria-pressed={
                      status === key
                    }
                    className={`h-10 rounded-xl text-[10px] font-bold ${status === key
                      ? "bg-[#183B5B] text-white"
                      : "border border-[#E7E2D8] bg-white text-[#183B5B]"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => loadData()}
                disabled={refreshing}
                className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E7E2D8] bg-white text-[11px] font-semibold text-[#183B5B]"
              >
                <RefreshCw
                  size={14}
                  className={
                    refreshing
                      ? "animate-spin"
                      : ""
                  }
                />
                Refresh staff accounts
              </button>
            </section>

            {/* ==============================
                MOBILE STAFF CARDS
            ============================== */}

            <section className="mt-4 md:hidden">
              {loading ? (
                <div className="flex min-h-32 items-center justify-center rounded-2xl border border-[#E7E2D8] bg-white text-[11px] text-[#78716C]">
                  <RefreshCw
                    size={16}
                    className="mr-2 animate-spin"
                  />
                  Loading staff accounts...
                </div>
              ) : visible.length === 0 ? (
                <div className="rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#E8F0F7] text-[#183B5B]">
                    <UserRound size={19} />
                  </div>

                  <p className="mt-3 text-[12px] font-bold text-[#183B5B]">
                    No staff accounts found
                  </p>

                  <p className="mt-1 text-[9px] text-[#78716C]">
                    {accounts.length === 0
                      ? "Create a staff account to get started."
                      : "Try changing the search or status filter."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visible.map((account) => {
                    const expanded =
                      mobileActionId ===
                      account.userId;

                    const processing =
                      processingId ===
                      account.userId;

                    return (
                      <article
                        key={account.userId}
                        className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                      >
                        {/* Identity */}

                        <div className="px-4 pt-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F0F7] text-[#183B5B]">
                              <UserRound
                                size={18}
                                strokeWidth={1.8}
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14px] font-bold leading-5 text-[#183B5B]">
                                {account.username}
                              </p>

                              <div className="mt-1 flex flex-wrap gap-1.5">
                                <span className="inline-flex rounded-full bg-[#F7F5EF] px-2 py-0.5 text-[8px] font-bold text-[#78716C]">
                                  {roleName(account.role)}
                                </span>

                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[8px] font-bold ${account.active
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                  {account.active
                                    ? "Active"
                                    : "Inactive"}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              aria-label={`More actions for ${account.username}`}
                              onClick={() =>
                                setMobileActionId(
                                  expanded
                                    ? null
                                    : account.userId
                                )
                              }
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E7E2D8] bg-white text-[#183B5B]"
                            >
                              <MoreVertical
                                size={17}
                                strokeWidth={1.8}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Building + Status */}

                        <div className="grid grid-cols-2 gap-2 px-4 pt-3">
                          <div className="rounded-xl bg-[#F7F5EF] px-3 py-2.5">
                            <p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#78716C]">
                              Assigned building
                            </p>

                            <p className="mt-1 break-words text-[10px] font-bold text-[#183B5B]">
                              {account.buildingNames?.length
                                ? account.buildingNames.join(", ")
                                : account.buildingIds?.length
                                  ? account.buildingIds.map((id) => `Building #${id}`).join(", ")
                                  : "—"}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#F7F5EF] px-3 py-2.5">
                            <p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#78716C]">
                              Account status
                            </p>

                            <p
                              className={`mt-1 text-[10px] font-bold ${account.active
                                ? "text-emerald-700"
                                : "text-slate-600"
                                }`}
                            >
                              {account.active
                                ? "Active"
                                : "Inactive"}
                            </p>
                          </div>
                        </div>

                        {/* Primary action */}

                        <div className="px-4 pb-4 pt-3">
                          <button
                            type="button"
                            disabled={processing}
                            onClick={() =>
                              openStatusConfirmation(
                                account
                              )
                            }
                            className={`flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[11px] font-bold disabled:opacity-50 ${account.active
                              ? "border border-[#E7E2D8] bg-white text-[#B33A3A]"
                              : "bg-[#183B5B] text-white"
                              }`}
                          >
                            <Power
                              size={14}
                              strokeWidth={1.8}
                            />

                            {processing
                              ? "Updating..."
                              : account.active
                                ? "Deactivate account"
                                : "Activate account"}
                          </button>
                        </div>

                        {/* Secondary actions */}

                        {expanded && (
                          <div className="border-t border-[#E7E2D8] bg-[#FCFBF8]">

                            {/* Edit Staff Account */}
                            <button
                              type="button"
                              onClick={() => openEdit(account)}
                              className="flex w-full items-center gap-2 border-b border-[#E7E2D8] px-4 py-3 text-left text-xs font-bold text-[#183B5B] hover:bg-[#E8F0F7]"
                            >
                              <Edit2 size={15} />
                              Edit staff account
                            </button>

                            {/* Staff Access Information */}
                            <div className="flex items-start gap-3 px-4 py-3">
                              <ShieldCheck
                                size={16}
                                className="mt-0.5 shrink-0 text-[#183B5B]"
                                strokeWidth={1.8}
                              />

                              <div>
                                <p className="text-[10px] font-bold text-[#183B5B]">
                                  {roleName(account.role)}
                                </p>

                                <p className="mt-0.5 text-[9px] leading-4 text-[#78716C]">
                                  Access is assigned to{" "}
                                  {account.buildingNames?.length
                                    ? account.buildingNames.join(", ")
                                    : account.buildingIds?.length
                                      ? account.buildingIds.map(
                                        (id) => `Building #${id}`
                                      ).join(", ")
                                      : "—"}.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ==============================
                DESKTOP DIRECTORY
            ============================== */}

            <section className="mt-4 hidden overflow-visible rounded-xl border border-[#D9E3EA] bg-white shadow-[0_3px_12px_rgba(24,59,91,0.035)] md:block">
              <div className="flex flex-col gap-3 border-b border-[#E4EBF0] p-4 md:flex-row md:items-end md:justify-between">
                <label className="relative block w-full md:max-w-sm">
                  <span className="mb-1.5 block text-xs font-semibold text-[#64748B]">
                    Search staff
                  </span>

                  <Search
                    size={17}
                    className="pointer-events-none absolute bottom-3 left-3 text-[#7A93A8]"
                  />

                  <input
                    className={`${fieldStyle} pl-10`}
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Username or assigned building"
                  />
                </label>

                <div
                  role="group"
                  aria-label="Filter by account status"
                  className="flex flex-wrap gap-2"
                >
                  {[
                    ["ALL", "All"],
                    ["ACTIVE", "Active"],
                    ["INACTIVE", "Inactive"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setStatus(key)
                      }
                      aria-pressed={
                        status === key
                      }
                      className={`min-h-10 rounded-lg border px-4 text-sm font-semibold ${status === key
                        ? "border-[#183B5B] bg-[#183B5B] text-white"
                        : "border-[#D9E3EA] bg-white text-[#183B5B] hover:bg-[#E8F0F7]"
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                  <thead className="bg-[#E8F0F7] text-[11px] font-bold uppercase tracking-wider text-[#183B5B]">
                    <tr>
                      <th className="px-4 py-3">
                        Username
                      </th>

                      <th className="px-4 py-3">
                        Role
                      </th>

                      <th className="px-4 py-3">
                        Assigned building
                      </th>

                      <th className="px-4 py-3">
                        Status
                      </th>

                      <th className="px-4 py-3 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E4EBF0]">
                    <AnimatePresence initial={false}>
                      {loading ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-10 text-center text-[#64748B]"
                          >
                            Loading staff accounts…
                          </td>
                        </tr>
                      ) : visible.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-10 text-center text-[#64748B]"
                          >
                            {accounts.length === 0
                              ? "No staff accounts yet."
                              : "No accounts match your filters."}
                          </td>
                        </tr>
                      ) : (
                        visible.map(
                          (account) => (
                            <NanduTableRow
                              key={
                                account.userId
                              }
                              className="hover:bg-[#F7FAFC]"
                            >
                              <td className="px-4 py-3 font-semibold text-[#183B5B]">
                                <span className="inline-flex items-center gap-2">
                                  <UserRound
                                    size={16}
                                    className="text-[#63839A]"
                                  />

                                  {account.username}
                                </span>
                              </td>

                              <td className="px-4 py-3">
                                {roleName(
                                  account.role
                                )}
                              </td>

                              <td className="px-4 py-3">
                                {account.buildingNames?.length
                                  ? account.buildingNames.join(", ")
                                  : account.buildingIds?.length
                                    ? account.buildingIds.map((id) => `Building #${id}`).join(", ")
                                    : "—"}
                              </td>

                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex rounded-md px-2.5 py-1 text-xs font-bold ${account.active
                                    ? "bg-emerald-50 text-emerald-800"
                                    : "bg-slate-100 text-slate-600"
                                    }`}
                                >
                                  {account.active
                                    ? "Active"
                                    : "Inactive"}
                                </span>
                              </td>

                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-3">

                                  {/* Edit Staff Account */}
                                  <button
                                    type="button"
                                    onClick={() => openEdit(account)}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#183B5B] hover:underline"
                                  >
                                    <Edit2 size={14} />
                                    Edit
                                  </button>

                                  {/* Activate / Deactivate */}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openStatusConfirmation(account)
                                    }
                                    className="text-xs font-bold text-[#183B5B] underline-offset-4 hover:underline"
                                  >
                                    {account.active
                                      ? "Deactivate"
                                      : "Activate"}{" "}
                                    →
                                  </button>

                                </div>
                              </td>
                            </NanduTableRow>
                          )
                        )
                      )}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              {refreshing && (
                <p className="border-t border-[#E4EBF0] px-4 py-2 text-xs text-[#64748B]">
                  Refreshing records…
                </p>
              )}
            </section>
          </>
        )}
      </div>


      {/* ==============================
          CREATE / EDIT STAFF MODAL
      ============================== */}

      <NanduModal
        open={formOpen && isAdmin}
        onClose={() => {
          if (saving) return;
          setFormOpen(false);
          setEditingAccount(null);
          setForm(EMPTY);
          setFormError("");
        }}
        disableClose={saving}
        titleId="staff-form-title"
        size="md"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4EBF0] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#B33A3A]">
              Access management
            </p>

            <h2
              id="staff-form-title"
              className="mt-1 text-xl font-bold text-[#183B5B]"
            >
              {editingAccount
                ? "Edit staff account"
                : "Add staff account"}
            </h2>

            <p className="mt-1 text-xs text-[#64748B]">
              {editingAccount
                ? "Update username, role and building assignments."
                : "Create a staff account and assign building access."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormOpen(false);
              setEditingAccount(null);
              setForm(EMPTY);
              setFormError("");
            }}
            disabled={saving}
            aria-label="Close staff form"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D9E3EA] text-[#183B5B] hover:bg-[#E8F0F7] disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 p-5 sm:p-6"
        >
          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              {formError}
            </p>
          )}

          {/* Username */}
          <div>
            <label
              htmlFor="staff-username"
              className="mb-1.5 block text-sm font-semibold text-[#183B5B]"
            >
              Username *
            </label>

            <input
              id="staff-username"
              required
              minLength={4}
              maxLength={100}
              autoComplete="off"
              className={fieldStyle}
              value={form.username}
              onChange={(e) =>
                setForm((old) => ({
                  ...old,
                  username: e.target.value,
                }))
              }
            />
          </div>

          {/* Password - Create mode only */}
          {!editingAccount && (
            <div>
              <label
                htmlFor="staff-password"
                className="mb-1.5 block text-sm font-semibold text-[#183B5B]"
              >
                Password *
              </label>

              <input
                id="staff-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={fieldStyle}
                value={form.password}
                onChange={(e) =>
                  setForm((old) => ({
                    ...old,
                    password: e.target.value,
                  }))
                }
              />
            </div>
          )}

          {/* Role */}
          <NanduSelect
            label="Role *"
            value={form.role}
            options={ROLES}
            onChange={(value) =>
              setForm((old) => ({
                ...old,
                role: value,
              }))
            }
          />

          {/* Assigned Buildings */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#183B5B]">
              Assigned buildings *
            </label>

            <div className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-[#D9E3EA] bg-white p-3">
              {buildings.map((building) => (
                <label
                  key={building.buildingId}
                  className="flex cursor-pointer items-center gap-3 rounded-md p-2 text-sm text-[#183B5B] hover:bg-[#E8F0F7]"
                >
                  <input
                    type="checkbox"
                    checked={form.buildingIds.includes(
                      Number(building.buildingId)
                    )}
                    onChange={() =>
                      toggleBuilding(building.buildingId)
                    }
                    className="h-4 w-4 accent-[#183B5B]"
                  />

                  <span>{building.buildingName}</span>
                </label>
              ))}
            </div>

            <p className="mt-1 text-xs text-[#64748B]">
              Select one or more buildings for this staff account.
            </p>
          </div>

          {/* Access Information */}
          <div className="flex items-start gap-2 rounded-lg bg-[#E8F0F7] p-3 text-xs leading-relaxed text-[#33536C]">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0"
            />

            Building Admin can manage assigned properties.
            Supervisor has read-only access to assigned properties.
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E4EBF0] pt-4">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingAccount(null);
                setForm(EMPTY);
                setFormError("");
              }}
              disabled={saving}
              className={secondaryStyle}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className={primaryStyle}
            >
              {saving ? (
                editingAccount ? "Saving…" : "Creating…"
              ) : (
                <>
                  {editingAccount ? (
                    <Edit2 size={16} />
                  ) : (
                    <Plus size={16} />
                  )}

                  {editingAccount
                    ? "Save changes"
                    : "Create account"}
                </>
              )}
            </button>
          </div>
        </form>
      </NanduModal>


      {/* ==============================
          STATUS CONFIRMATION
      ============================== */}

      <NanduModal
        open={
          Boolean(confirmAccount) &&
          isAdmin
        }
        onClose={() =>
          setConfirmAccount(null)
        }
        disableClose={
          processingId !== null
        }
        titleId="staff-confirm-title"
        role="alertdialog"
        size="sm"
        zIndex={110}
        panelClassName="p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-2">
          <h2
            id="staff-confirm-title"
            className="text-xl font-bold text-[#183B5B]"
          >
            {confirmAccount?.active
              ? "Deactivate"
              : "Activate"}{" "}
            account?
          </h2>

          <button
            type="button"
            aria-label="Close confirmation"
            disabled={
              processingId !== null
            }
            onClick={() =>
              setConfirmAccount(null)
            }
            className="rounded-lg p-2 text-[#183B5B] hover:bg-[#E8F0F7]"
          >
            <X size={19} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
          <strong className="text-[#183B5B]">
            {confirmAccount?.username}
          </strong>{" "}
          ·{" "}
          {roleName(
            confirmAccount?.role
          )}{" "}
          ·{" "}
          {confirmAccount?.buildingNames?.join(", ") ||
            confirmAccount?.buildingIds?.map((id) => `Building #${id}`).join(", ") ||
            "No building assigned"}
        </p>

        <p className="mt-2 text-sm text-[#64748B]">
          {confirmAccount?.active
            ? "This user will no longer be able to access their account."
            : "This user will regain access under their existing role and building assignment."}
        </p>

        {confirmError && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800"
          >
            {confirmError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() =>
              setConfirmAccount(null)
            }
            disabled={
              processingId !== null
            }
            className={secondaryStyle}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={updateStatus}
            disabled={
              processingId !== null
            }
            className={
              confirmAccount?.active
                ? "inline-flex min-h-10 items-center rounded-lg bg-[#B33A3A] px-4 text-sm font-semibold text-white hover:bg-[#922D2D] disabled:opacity-50"
                : primaryStyle
            }
          >
            {processingId !== null
              ? "Updating…"
              : `Confirm ${confirmAccount?.active
                ? "deactivation"
                : "activation"
              }`}
          </button>
        </div>
      </NanduModal>
    </main>
  );
}