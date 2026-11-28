import { AnimatePresence } from "framer-motion";
import { NanduTableRow } from "../../components/admin/NanduAnimatedRow.jsx";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import AdminHeader from "../../components/admin/AdminHeader.jsx";
import NanduAlert from "../../components/admin/NanduAlert.jsx";
import useAutoDismiss from "../../hooks/useAutoDismiss.js";
import NanduModal from "../../components/admin/NanduModal.jsx";
import NanduSelect from "../../components/admin/NanduSelect.jsx";

import { getAllBuildings } from "../../services/buildingService.js";
import {
  getAllRooms,
  createRoom,
  updateRoom,
  deleteRoom,
} from "../../services/roomService.js";
import { getAllTenants } from "../../services/tenantService.js";
import { getRole } from "../../services/authService.js";

import {
  buildOverview,
  idOf,
  roomAvailability,
  roomTypeLabel,
} from "../../utils/overviewMetrics.js";

const initialForm = {
  buildingId: "",
  roomNumber: "",
  sharingType: "DOUBLE",
  roomType: "NON_AC",
  roomStatus: "AVAILABLE",
};

const sharingOptions = ["SINGLE", "DOUBLE", "TRIPLE", "FOUR"];

const statusOptions = [
  "AVAILABLE",
  "OCCUPIED",
  "UNDER_REPAIR",
  "BLOCKED",
];

const fieldClass =
  "w-full min-h-11 rounded-xl border border-[var(--pg-border)] bg-white px-3 text-sm text-[#183B5B] outline-none focus:border-[#183B5B] focus:ring-2 focus:ring-[#183B5B]/10";

const primaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#183B5B] px-4 text-sm font-semibold text-white hover:bg-[#102F4B] disabled:opacity-50";

const secondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--pg-border)] bg-white px-4 text-sm font-semibold text-[#183B5B] hover:bg-[#E8F0F7] disabled:opacity-50";

function getError(error, fallback) {
  const data = error?.response?.data;

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (data && typeof data === "object") {
    const message = Object.values(data).find(
      (value) => typeof value === "string"
    );

    if (message) {
      return message;
    }
  }

  return error?.message || fallback;
}

function Status({ room }) {
  const status = roomAvailability(room);

  const color =
    status.tone === "available"
      ? "bg-emerald-50 text-emerald-800"
      : status.tone === "full"
        ? "bg-blue-50 text-blue-900"
        : status.tone === "unavailable"
          ? "bg-amber-50 text-amber-900"
          : "bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${color}`}
    >
      {status.label}
    </span>
  );
}

function MobileRoomDetails({ room, canManage, onEdit, onDelete }) {
  return (
    <div className="mt-3 rounded-xl bg-[var(--pg-surface-soft)] p-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-white px-2 py-2 text-center">
          <p className="text-[8px] font-medium text-[#78716C]">
            Capacity
          </p>

          <p className="mt-0.5 text-base font-bold text-[#183B5B]">
            {room.capacity || "—"}
          </p>
        </div>

        <div className="rounded-xl bg-white px-2 py-2 text-center">
          <p className="text-[8px] font-medium text-[#78716C]">
            Occupied
          </p>

          <p className="mt-0.5 text-base font-bold text-[#183B5B]">
            {room.occupied ?? "—"}
          </p>
        </div>

        <div className="rounded-xl bg-white px-2 py-2 text-center">
          <p className="text-[8px] font-medium text-[#78716C]">
            Free
          </p>

          <p className="mt-0.5 text-base font-bold text-[#183B5B]">
            {room.unavailable ? "—" : room.available}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#78716C]">
          Residents
        </p>

        {room.residents?.length ? (
          <div className="mt-2 space-y-2">
            {room.residents.map((resident) => (
              <div
                key={resident.tenantId}
                className="flex min-h-12 items-center justify-between gap-3 rounded-lg bg-white px-3 py-2"
              >
                <p className="min-w-0 truncate text-xs font-bold text-[#183B5B]">
                  {resident.name}
                </p>

                <span className="shrink-0 rounded-md bg-[#F7F5EF] px-2 py-1 text-[10px] font-semibold text-[#183B5B]">
                  {resident.mobileNumber || "No contact"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-[#78716C]">
            No active residents
          </p>
        )}
      </div>

      {canManage && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#183B5B] text-xs font-bold text-white"
          >
            <Pencil size={14} />
            Edit
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 text-xs font-bold text-rose-700"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default function Rooms() {
  const [buildings, setBuildings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [tenants, setTenants] = useState([]);

  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selectedRoomId, setSelectedRoomId] = useState("");

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");

  useAutoDismiss(
    error,
    useCallback(() => setError(""), []),
    4000
  );

  useAutoDismiss(
    message,
    useCallback(() => setMessage(""), []),
    4000
  );

  const role = String(getRole() || "")
    .replace(/^ROLE_/i, "")
    .toUpperCase();

  const canManage =
    role === "ADMIN" || role === "BUILDING_ADMIN";

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [b, r, t] = await Promise.all([
        getAllBuildings(),
        getAllRooms(),
        getAllTenants(),
      ]);

      setBuildings(Array.isArray(b) ? b : []);
      setRooms(Array.isArray(r) ? r : []);
      setTenants(Array.isArray(t) ? t : []);
    } catch (e) {
      setError(getError(e, "Unable to load room inventory."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const overview = useMemo(
    () => buildOverview(buildings, rooms, tenants),
    [buildings, rooms, tenants]
  );

  const visible = useMemo(
    () =>
      overview.rooms.filter((room) => {
        if (
          selectedBuilding &&
          idOf(room.buildingId) !== idOf(selectedBuilding)
        ) {
          return false;
        }

        const term = search.trim().toLowerCase();

        if (
          term &&
          ![
            room.roomNumber,
            room.buildingName,
            ...room.residents.map((r) => r.name),
            ...room.residents.map((r) => r.mobileNumber),
          ].some((value) =>
            String(value ?? "")
              .toLowerCase()
              .includes(term)
          )
        ) {
          return false;
        }

        const state = roomAvailability(room).key;

        if (filter === "AVAILABLE") {
          return state === "OPEN";
        }

        if (filter === "FULL") {
          return state === "FULL";
        }

        if (filter === "UNAVAILABLE") {
          return ["BLOCKED", "UNDER_REPAIR"].includes(state);
        }

        return true;
      }),
    [overview.rooms, selectedBuilding, search, filter]
  );

  const selectedRoom = overview.rooms.find(
    (room) => idOf(room.roomId) === idOf(selectedRoomId)
  );

  const countAvailable = visible.reduce(
    (sum, room) => sum + room.available,
    0
  );

  const openAdd = () => {
    setEditingId(null);

    setForm({
      ...initialForm,
      buildingId:
        selectedBuilding ||
        buildings[0]?.buildingId ||
        "",
    });

    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (room) => {
    setEditingId(room.roomId);

    setForm({
      buildingId: room.buildingId,
      roomNumber: room.roomNumber ?? "",
      sharingType: room.sharingType || "DOUBLE",
      roomType: room.roomType || "NON_AC",
      roomStatus: room.roomStatus || "AVAILABLE",
    });

    setFormError("");
    setFormOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();

    const payload = {
      ...form,
      buildingId: Number(form.buildingId),
      roomNumber: String(form.roomNumber).trim(),
    };

    if (!payload.buildingId || !payload.roomNumber) {
      setFormError("Building and room number are required.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      if (editingId != null) {
        await updateRoom(editingId, payload);
      } else {
        await createRoom(payload);
      }

      setFormOpen(false);

      setMessage(
        editingId != null
          ? "Room updated successfully."
          : "Room created successfully."
      );

      await load();
    } catch (e) {
      setFormError(getError(e, "Unable to save room."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;

    setSaving(true);

    try {
      await deleteRoom(deleteTarget.roomId);

      if (
        idOf(selectedRoomId) ===
        idOf(deleteTarget.roomId)
      ) {
        setSelectedRoomId("");
      }

      setDeleteTarget(null);
      setMessage("Room deleted successfully.");

      await load();
    } catch (e) {
      setError(getError(e, "Unable to delete room."));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--pg-bg)] px-4 py-5 text-[var(--pg-text)] sm:px-6 xl:px-8">
      <div className="mx-auto max-w-7xl">

        <AdminHeader title="Rooms" />

        {/* Summary */}
        <section className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--pg-border)] bg-white p-3">
            <p className="text-[10px] font-semibold text-[#78716C]">
              Rooms
            </p>

            <p className="mt-1 text-xl font-black text-[#183B5B]">
              {visible.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--pg-border)] bg-white p-3">
            <p className="text-[10px] font-semibold text-[#78716C]">
              Beds free
            </p>

            <p className="mt-1 text-xl font-black text-[#183B5B]">
              {countAvailable}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--pg-border)] bg-white p-3">
            <p className="text-[10px] font-semibold text-[#78716C]">
              Buildings
            </p>

            <p className="mt-1 text-xl font-black text-[#183B5B]">
              {buildings.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--pg-border)] bg-white p-3">
            <p className="text-[10px] font-semibold text-[#78716C]">
              Residents
            </p>

            <p className="mt-1 text-xl font-black text-[#183B5B]">
              {tenants.length}
            </p>
          </div>
        </section>

        {/* ================================================== */}
        {/* MOBILE TOOLBAR */}
        {/* ================================================== */}

        <section className="mt-4 md:hidden">

          {/* Search */}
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
              placeholder="Search room, building or resident"
              className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-[#183B5B] outline-none placeholder:text-[#78716C]"
            />
          </label>

          {/* Refresh + Add */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`${secondaryClass} h-10 min-h-10 w-full rounded-xl text-[13px]`}
              onClick={load}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                className={
                  loading ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                className={`${primaryClass} h-10 min-h-10 w-full rounded-xl text-[13px]`}
                onClick={openAdd}
                disabled={!buildings.length}
              >
                <Plus size={15} />
                Add room
              </button>
            )}
          </div>

          {/* Building */}
          <div className="mt-2.5">
            <NanduSelect
              placeholder="All buildings"
              value={selectedBuilding}
              options={[
                {
                  value: "",
                  label: "All buildings",
                },
                ...buildings.map((building) => ({
                  value: String(
                    building.buildingId
                  ),
                  label: building.buildingName,
                })),
              ]}
              onChange={(value) => {
                setSelectedBuilding(value);
                setSelectedRoomId("");
              }}
            />
          </div>

          {/* Mobile filters */}
          <div className="nandu-filter-scroll mt-2.5 flex gap-1.5 overflow-x-auto">
            {[
              ["ALL", "All rooms"],
              ["AVAILABLE", "Beds available"],
              ["FULL", "Full"],
              ["UNAVAILABLE", "Blocked / repair"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${filter === key
                    ? "bg-[#183B5B] text-white"
                    : "border border-[var(--pg-border)] bg-white text-[#183B5B]"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

        </section>

        {/* ================================================== */}
        {/* DESKTOP TOOLBAR — KEPT SEPARATE */}
        {/* ================================================== */}

        <section className="mt-4 hidden md:block">

          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-[var(--pg-border)] bg-white px-3 focus-within:border-[#183B5B]">
              <Search
                size={17}
                className="shrink-0 text-[#78716C]"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search room, building or resident"
                className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none placeholder:text-[#78716C]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                className={secondaryClass}
                onClick={load}
                disabled={loading}
              >
                <RefreshCw
                  size={15}
                  className={
                    loading ? "animate-spin" : ""
                  }
                />
                Refresh
              </button>

              {canManage && (
                <button
                  type="button"
                  className={primaryClass}
                  onClick={openAdd}
                  disabled={!buildings.length}
                >
                  <Plus size={16} />
                  Add room
                </button>
              )}
            </div>
          </div>

          <div className="mt-3">
            <NanduSelect
              placeholder="All buildings"
              value={selectedBuilding}
              options={[
                {
                  value: "",
                  label: "All buildings",
                },
                ...buildings.map((building) => ({
                  value: String(
                    building.buildingId
                  ),
                  label: building.buildingName,
                })),
              ]}
              onChange={(value) => {
                setSelectedBuilding(value);
                setSelectedRoomId("");
              }}
            />
          </div>

          <div className="nandu-filter-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
            {[
              ["ALL", "All rooms"],
              ["AVAILABLE", "Beds available"],
              ["FULL", "Full"],
              ["UNAVAILABLE", "Blocked / repair"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${filter === key
                    ? "bg-[#183B5B] text-white"
                    : "border border-[var(--pg-border)] bg-white text-[#183B5B]"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

        </section>

        <NanduAlert
          type="error"
          message={error}
          onDismiss={() => setError("")}
          actionLabel="Retry"
          onAction={load}
          className="mt-4"
        />

        <NanduAlert
          type="success"
          message={message}
          onDismiss={() => setMessage("")}
          className="mt-4"
        />

        {/* ================================================== */}
        {/* MOBILE ROOMS */}
        {/* ================================================== */}

        <section className="mt-4 md:hidden">
          {loading ? (
            <div className="flex min-h-32 items-center justify-center rounded-2xl border border-[var(--pg-border)] bg-white text-sm text-[#78716C]">
              <LoaderCircle
                size={18}
                className="mr-2 animate-spin"
              />
              Loading rooms...
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-[var(--pg-border)] bg-white p-8 text-center text-sm text-[#78716C]">
              No rooms match these filters.
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {visible.map((room) => {
                  const expanded =
                    idOf(room.roomId) ===
                    idOf(selectedRoomId);

                  const buildingName =
                    room.buildingName ||
                    buildings.find(
                      (building) =>
                        idOf(
                          building.buildingId
                        ) ===
                        idOf(
                          room.buildingId
                        )
                    )?.buildingName ||
                    "—";

                  return (
                    <div
                      key={room.roomId}
                      className="rounded-2xl border border-[var(--pg-border)] bg-white p-4"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedRoomId(
                            expanded
                              ? ""
                              : room.roomId
                          )
                        }
                        className="w-full text-left"
                      >
                        <div className="flex items-start gap-3">

                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--pg-surface-soft)] text-[#183B5B]">
                            <Building2 size={19} />
                          </div>

                          <div className="min-w-0 flex-1">

                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-black text-[#183B5B]">
                                  Room{" "}
                                  {room.roomNumber}
                                </p>

                                <p className="mt-1 truncate text-xs text-[#78716C]">
                                  {buildingName}
                                </p>
                              </div>

                              <Status room={room} />
                            </div>

                            <div className="mt-3 grid grid-cols-3 gap-2">

                              <div className="rounded-lg bg-[#F7F5EF] px-2 py-2 text-center">
                                <p className="text-[8px] text-[#78716C]">
                                  Type
                                </p>

                                <p className="mt-0.5 text-[10px] font-bold text-[#183B5B]">
                                  {room.sharingType}
                                </p>
                              </div>

                              <div className="rounded-lg bg-[#F7F5EF] px-2 py-2 text-center">
                                <p className="text-[8px] text-[#78716C]">
                                  Occupied
                                </p>

                                <p className="mt-0.5 text-sm font-bold text-[#183B5B]">
                                  {room.occupied}
                                </p>
                              </div>

                              <div className="rounded-lg bg-[#F7F5EF] px-2 py-2 text-center">
                                <p className="text-[8px] text-[#78716C]">
                                  Free
                                </p>

                                <p className="mt-0.5 text-sm font-bold text-[#183B5B]">
                                  {room.unavailable
                                    ? "—"
                                    : room.available}
                                </p>
                              </div>

                            </div>

                            <div className="mt-3 flex items-center justify-between">
                              <span className="text-[10px] text-[#78716C]">
                                {roomTypeLabel(
                                  room.roomType
                                )}
                              </span>

                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#183B5B]">
                                {expanded
                                  ? "Close"
                                  : "Inspect"}

                                {expanded ? (
                                  <ChevronUp
                                    size={14}
                                  />
                                ) : (
                                  <ChevronDown
                                    size={14}
                                  />
                                )}
                              </span>
                            </div>

                          </div>
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {expanded && (
                          <MobileRoomDetails
                            room={room}
                            canManage={canManage}
                            onEdit={() =>
                              openEdit(room)
                            }
                            onDelete={() =>
                              setDeleteTarget(
                                room
                              )
                            }
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* ================================================== */}
        {/* DESKTOP ROOM INVENTORY */}
        {/* ================================================== */}

        <section className="mt-4 hidden overflow-hidden rounded-2xl border border-[var(--pg-border)] bg-white md:block">
          <div className="flex items-center justify-between border-b border-[var(--pg-border)] px-5 py-4">
            <div>
              <h2 className="text-sm font-black text-[#183B5B]">
                Room inventory
              </h2>

              <p className="mt-1 text-xs text-[#78716C]">
                {visible.length} rooms ·{" "}
                {countAvailable} beds available
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-[var(--pg-surface-soft)] text-[10px] font-bold uppercase tracking-wide text-[#183B5B]">
                <tr>
                  {[
                    "Room",
                    "Building",
                    "Configuration",
                    "Occupied",
                    "Beds free",
                    "Status",
                    "Action",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EDF1F5]">
                <AnimatePresence initial={false}>
                  {!loading &&
                    visible.map((room) => (
                      <NanduTableRow
                        key={room.roomId}
                        className="hover:bg-[#F5F8FB]"
                      >
                        <td className="px-4 py-3 font-bold text-[#183B5B]">
                          {room.roomNumber}
                        </td>

                        <td className="px-4 py-3">
                          {room.buildingName ||
                            buildings.find(
                              (building) =>
                                idOf(
                                  building.buildingId
                                ) ===
                                idOf(
                                  room.buildingId
                                )
                            )?.buildingName ||
                            "—"}
                        </td>

                        <td className="px-4 py-3">
                          {room.sharingType} ·{" "}
                          {roomTypeLabel(
                            room.roomType
                          )}
                        </td>

                        <td className="px-4 py-3 tabular-nums">
                          {room.occupied}/
                          {room.capacity || "—"}
                        </td>

                        <td className="px-4 py-3 tabular-nums">
                          {room.unavailable
                            ? "—"
                            : room.available}
                        </td>

                        <td className="px-4 py-3">
                          <Status room={room} />
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="font-semibold text-[#183B5B] underline-offset-4 hover:underline"
                            onClick={() =>
                              setSelectedRoomId(
                                idOf(
                                  room.roomId
                                ) ===
                                  idOf(
                                    selectedRoomId
                                  )
                                  ? ""
                                  : room.roomId
                              )
                            }
                          >
                            {idOf(
                              room.roomId
                            ) ===
                              idOf(
                                selectedRoomId
                              )
                              ? "Close"
                              : "Inspect →"}
                          </button>
                        </td>
                      </NanduTableRow>
                    ))}
                </AnimatePresence>
              </tbody>
            </table>

            {loading && (
              <div className="flex min-h-32 items-center justify-center text-sm text-[#78716C]">
                <LoaderCircle
                  size={18}
                  className="mr-2 animate-spin"
                />
                Loading rooms...
              </div>
            )}

            {!loading &&
              visible.length === 0 && (
                <div className="p-8 text-center text-sm text-[#78716C]">
                  No rooms match these filters.
                </div>
              )}
          </div>
        </section>

        {/* ================================================== */}
        {/* DESKTOP SELECTED ROOM */}
        {/* ================================================== */}

        {selectedRoom && (
          <section className="mt-4 hidden rounded-2xl border border-[var(--pg-border)] bg-white p-5 md:block">
            <div className="flex flex-wrap items-start justify-between gap-3">

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#78716C]">
                  Room details
                </p>

                <div className="mt-1 flex items-center gap-2">
                  <h2 className="text-xl font-black text-[#183B5B]">
                    Room {selectedRoom.roomNumber}
                  </h2>

                  <Status room={selectedRoom} />
                </div>

                <p className="mt-1 text-sm text-[#78716C]">
                  {selectedRoom.buildingName} ·{" "}
                  {selectedRoom.sharingType} ·{" "}
                  {roomTypeLabel(
                    selectedRoom.roomType
                  )}
                </p>
              </div>

              <button
                type="button"
                className={secondaryClass}
                onClick={() =>
                  setSelectedRoomId("")
                }
              >
                <X size={15} />
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                [
                  "Capacity",
                  selectedRoom.capacity,
                ],
                [
                  "Active residents",
                  selectedRoom.occupied,
                ],
                [
                  "Beds available",
                  selectedRoom.unavailable
                    ? "Unavailable"
                    : selectedRoom.available,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-[var(--pg-surface-soft)] p-3"
                >
                  <p className="text-[10px] text-[#78716C]">
                    {label}
                  </p>

                  <p className="mt-1 text-lg font-black text-[#183B5B]">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <h3 className="mt-5 text-sm font-bold text-[#183B5B]">
              Assigned residents
            </h3>

            <div className="mt-2 space-y-2">
              {selectedRoom.residents.length ? (
                selectedRoom.residents.map(
                  (resident) => (
                    <div
                      key={
                        resident.tenantId
                      }
                      className="flex items-center justify-between gap-3 rounded-xl bg-[var(--pg-surface-soft)] px-3 py-2.5"
                    >
                      <strong className="text-xs text-[#183B5B]">
                        {resident.name}
                      </strong>

                      <span className="rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-[#183B5B]">
                        {resident.mobileNumber ||
                          "No contact"}
                      </span>
                    </div>
                  )
                )
              ) : (
                <p className="rounded-xl bg-[var(--pg-surface-soft)] px-3 py-3 text-xs text-[#78716C]">
                  No active residents assigned.
                </p>
              )}
            </div>

            {canManage && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className={primaryClass}
                  onClick={() =>
                    openEdit(selectedRoom)
                  }
                >
                  <Pencil size={15} />
                  Edit room
                </button>

                <button
                  type="button"
                  className={secondaryClass}
                  onClick={() =>
                    setDeleteTarget(
                      selectedRoom
                    )
                  }
                >
                  <Trash2 size={15} />
                  Delete room
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {/* ================================================== */}
      {/* ADD / EDIT MODAL */}
      {/* ================================================== */}

      <NanduModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        disableClose={saving}
        ariaLabel={
          editingId != null
            ? "Edit room"
            : "Add room"
        }
        size="md"
        panelClassName="
          w-[calc(100vw-24px)]
          max-w-[430px]
          max-h-[calc(100vh-32px)]
          overflow-y-auto
          rounded-2xl
          p-4
          sm:p-6
        "
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#183B5B]">
            {editingId != null
              ? "Edit room"
              : "Add room"}
          </h2>

          <button
            type="button"
            aria-label="Close"
            onClick={() =>
              !saving &&
              setFormOpen(false)
            }
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#78716C] hover:bg-[#F7F5EF]"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={save}
          className="mt-5 grid gap-4"
        >
          {[
            [
              "Building",
              "buildingId",
              buildings.map((b) => [
                b.buildingId,
                b.buildingName,
              ]),
            ],
            [
              "Sharing type",
              "sharingType",
              sharingOptions.map((v) => [
                v,
                v,
              ]),
            ],
            [
              "Room type",
              "roomType",
              [
                ["AC", "AC"],
                ["NON_AC", "Non-AC"],
              ],
            ],
            [
              "Recorded status",
              "roomStatus",
              statusOptions.map((v) => [
                v,
                v.replaceAll(
                  "_",
                  " "
                ),
              ]),
            ],
          ].map(
            ([label, name, options]) => (
              <NanduSelect
                key={name}
                label={`${label} *`}
                placeholder={
                  name ===
                    "buildingId"
                    ? "Select building"
                    : `Select ${label.toLowerCase()}`
                }
                value={form[name]}
                options={[
                  ...(name ===
                    "buildingId"
                    ? [
                      {
                        value: "",
                        label: "Select building",
                      },
                    ]
                    : []),
                  ...options.map(
                    ([
                      value,
                      text,
                    ]) => ({
                      value:
                        String(
                          value
                        ),
                      label:
                        text,
                    })
                  ),
                ]}
                onChange={(
                  value
                ) =>
                  setForm(
                    (
                      current
                    ) => ({
                      ...current,
                      [name]:
                        value,
                    })
                  )
                }
              />
            )
          )}

          <label className="block text-sm font-semibold text-[#183B5B]">
            Room number

            <input
              className={`mt-1.5 ${fieldClass} min-h-11`}
              value={form.roomNumber}
              onChange={(e) =>
                setForm(
                  (current) => ({
                    ...current,
                    roomNumber:
                      e.target
                        .value,
                  })
                )
              }
              placeholder="For example, 101A"
              required
            />
          </label>

          {formError && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          <div className="mt-1 grid grid-cols-2 gap-3">
            <button
              type="button"
              className={`${secondaryClass} min-h-11 w-full`}
              disabled={saving}
              onClick={() =>
                setFormOpen(
                  false
                )
              }
            >
              Cancel
            </button>

            <button
              type="submit"
              className={`${primaryClass} min-h-11 w-full`}
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : editingId != null
                  ? "Save changes"
                  : "Create room"}
            </button>
          </div>
        </form>
      </NanduModal>

      {/* ================================================== */}
      {/* DELETE MODAL */}
      {/* ================================================== */}

      <NanduModal
        open={Boolean(
          deleteTarget
        )}
        onClose={() =>
          setDeleteTarget(null)
        }
        disableClose={saving}
        ariaLabel="Confirm room deletion"
        role="alertdialog"
        size="sm"
        zIndex={110}
        closeOnBackdrop={false}
        panelClassName="rounded-2xl p-6"
      >
        <h2 className="text-lg font-black text-[#183B5B]">
          Delete room{" "}
          {deleteTarget?.roomNumber}?
        </h2>

        <p className="mt-2 text-sm text-[#78716C]">
          This action removes the room
          record. The server will reject
          deletion if it is not permitted.
        </p>

        <div className="mt-5 flex gap-2">
          <button
            className={secondaryClass}
            onClick={() =>
              setDeleteTarget(null)
            }
            disabled={saving}
          >
            Cancel
          </button>

          <button
            className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 text-sm font-bold text-white disabled:opacity-50"
            disabled={saving}
            onClick={remove}
          >
            {saving
              ? "Deleting..."
              : "Delete room"}
          </button>
        </div>
      </NanduModal>
    </main>
  );
}