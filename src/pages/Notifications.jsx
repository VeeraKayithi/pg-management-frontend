import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  RefreshCw,
  ArrowLeft,
  ArrowUpRight,
  Archive,
  CircleAlert,
  MoreVertical,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  dismissNotification,
  getMyDismissedNotifications,
  getMyNotifications,
  getMyUnreadNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService.js";
import { getRole } from "../services/authService.js";

const TABS = [
  { value: "all", label: "All" },
  { value: "dismissed", label: "Dismissed" },
];

const PAGE_VARIANTS = {
  hidden: { opacity: 0, y: 18, scale: 0.995 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

function formatDate(value) {
  if (!value) return "Unknown time";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getSeverityPresentation(severity) {
  switch (severity?.toUpperCase()) {
    case "WARNING":
      return {
        label: "Attention",
        card: "border-amber-200 bg-amber-50/40",
        badge: "border-amber-300 bg-amber-100 text-amber-800",
        iconBox: "bg-amber-100 text-amber-700",
        icon: "!",
      };

    case "URGENT":
      return {
        label: "Urgent",
        card: "border-orange-300 bg-orange-50/50",
        badge: "border-orange-300 bg-orange-100 text-orange-800",
        iconBox: "bg-orange-100 text-orange-700",
        icon: "!",
      };

    case "ERROR":
      return {
        label: "Error",
        card: "border-rose-300 bg-rose-50/50",
        badge: "border-rose-300 bg-rose-100 text-rose-800",
        iconBox: "bg-rose-100 text-rose-700",
        icon: "×",
      };

    default:
      return {
        label: "Information",
        card: "border-slate-200 bg-white",
        badge: "border-slate-200 bg-slate-50 text-slate-700",
        iconBox: "bg-slate-100 text-slate-600",
        icon: "i",
      };
  }
}

function getErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (typeof data?.message === "string") {
    return data.message;
  }

  if (data && typeof data === "object") {
    const messages = Object.values(data).filter(
      (value) => typeof value === "string"
    );

    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  return fallback;
}

export default function Notifications() {
  const navigate = useNavigate();

  const hasInitialized = useRef(false);
  const skipNextTabLoad = useRef(true);

  const role = getRole()
    ?.replace("ROLE_", "")
    ?.toUpperCase();

  const managementRoles = [
    "ADMIN",
    "BUILDING_ADMIN",
    "SUPERVISOR",
  ];

  const dashboardPath = managementRoles.includes(role)
    ? "/admin/dashboard"
    : "/tenant/dashboard";

  const [activeTab, setActiveTab] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [mobileActionId, setMobileActionId] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      let response;

      if (activeTab === "unread") {
        response = await getMyUnreadNotifications();
      } else if (activeTab === "dismissed") {
        response = await getMyDismissedNotifications();
      } else {
        response = await getMyNotifications();
      }

      setNotifications(
        Array.isArray(response) ? response : []
      );
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to load notifications."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (hasInitialized.current) return;

    hasInitialized.current = true;

    const initialize = async () => {
      try {
        setLoading(true);
        setError("");

        await markAllNotificationsAsRead();

        window.dispatchEvent(
          new CustomEvent("notifications:updated")
        );

        const response = await getMyNotifications();

        setNotifications(
          Array.isArray(response) ? response : []
        );
      } catch (requestError) {
        setError(
          getErrorMessage(
            requestError,
            "Unable to open the Notification Center."
          )
        );
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    if (!hasInitialized.current) return;

    if (skipNextTabLoad.current) {
      skipNextTabLoad.current = false;
      return;
    }

    loadNotifications();
  }, [activeTab, loadNotifications]);

  const returnToDashboard = () => {
    navigate(dashboardPath);
  };

  const openNotification = async (notification) => {
    try {
      setProcessingId(notification.notificationId);
      setError("");

      setMobileActionId(null);

      if (!notification.read) {
        await markNotificationAsRead(
          notification.notificationId
        );

        window.dispatchEvent(
          new CustomEvent("notifications:updated")
        );
      }

      if (notification.deepLink) {
        navigate(notification.deepLink);
      } else {
        await loadNotifications();
      }
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          "Unable to open the notification."
        )
      );
    } finally {
      setProcessingId(null);
    }
  };

  const dismiss = async (notificationId) => {
    const previousNotifications = notifications;

    try {
      setProcessingId(notificationId);
      setError("");
      setMobileActionId(null);

      setNotifications((current) =>
        current.filter(
          (notification) =>
            notification.notificationId !== notificationId
        )
      );

      await dismissNotification(notificationId);

      window.dispatchEvent(
        new CustomEvent("notifications:updated")
      );
    } catch (requestError) {
      setNotifications(previousNotifications);

      setError(
        getErrorMessage(
          requestError,
          "Unable to dismiss the notification."
        )
      );
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <motion.main
      variants={PAGE_VARIANTS}
      initial="hidden"
      animate="visible"
      className="min-h-screen bg-[var(--pg-bg)] px-4 py-5 text-[var(--pg-text)] sm:px-6 sm:py-7 xl:px-8"
    >
      <div className="mx-auto max-w-7xl">

        {/* ==============================
            PAGE HEADER
        ============================== */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#B33A3A]">
              Management workspace
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[var(--pg-heading)]">
              Notifications
            </h1>

            <p className="mt-1 text-sm text-[var(--pg-text-muted)]">
              Messages and updates for your account.
            </p>
          </div>

          <button
            type="button"
            onClick={returnToDashboard}
            className="hidden min-h-10 items-center gap-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-surface)] px-4 text-sm font-semibold text-[var(--pg-heading)] md:inline-flex"
          >
            <ArrowLeft size={16} />
            Overview
          </button>
        </div>

        {/* ==============================
            MOBILE
        ============================== */}

        <section className="mt-4 md:hidden">

          {/* Filter toolbar */}

          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-2.5">
            <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
              {TABS.map((tab) => (
                <button
                  type="button"
                  key={tab.value}
                  aria-pressed={
                    activeTab === tab.value
                  }
                  onClick={() => {
                    setMobileActionId(null);
                    setActiveTab(tab.value);
                  }}
                  className={`h-10 rounded-xl text-[11px] font-bold ${activeTab === tab.value
                      ? "bg-[#183B5B] text-white"
                      : "border border-[#E7E2D8] bg-white text-[#183B5B]"
                    }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                aria-label="Refresh notifications"
                onClick={loadNotifications}
                disabled={loading}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E2D8] bg-white text-[#183B5B]"
              >
                <RefreshCw
                  size={15}
                  className={
                    loading ? "animate-spin" : ""
                  }
                />
              </button>
            </div>
          </div>

          {/* Error */}

          {error && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[10px] leading-4 text-red-800"
            >
              <CircleAlert
                size={14}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          {/* Loading */}

          {loading ? (
            <div className="mt-3 flex min-h-32 items-center justify-center rounded-2xl border border-[#E7E2D8] bg-white text-[11px] text-[#78716C]">
              <RefreshCw
                size={16}
                className="mr-2 animate-spin"
              />
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-[#E7E2D8] bg-white p-8 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#E8F0F7] text-[#183B5B]">
                <Bell size={19} />
              </div>

              <p className="mt-3 text-[12px] font-bold text-[#183B5B]">
                No notifications
              </p>

              <p className="mt-1 text-[9px] text-[#78716C]">
                {activeTab === "dismissed"
                  ? "No dismissed notifications found."
                  : "You are all caught up."}
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">

              <AnimatePresence>
                {notifications.map((notification) => {
                  const style =
                    getSeverityPresentation(
                      notification.severity
                    );

                  const expanded =
                    mobileActionId ===
                    notification.notificationId;

                  const processing =
                    processingId ===
                    notification.notificationId;

                  return (
                    <motion.article
                      layout
                      initial={{
                        opacity: 0,
                        y: 8,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      exit={{
                        opacity: 0,
                        y: -8,
                      }}
                      key={notification.notificationId}
                      className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.03)]"
                    >

                      {/* Header */}

                      <div className="px-4 pt-4">
                        <div className="flex items-center gap-3">

                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.iconBox}`}
                          >
                            <Bell
                              size={18}
                              strokeWidth={1.8}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-[13px] font-bold leading-5 text-[#183B5B]">
                                {notification.title}
                              </p>

                              {!notification.read && (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B33A3A]" />
                              )}
                            </div>

                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[8px] font-bold ${style.badge
                                  }`}
                              >
                                {style.label}
                              </span>

                              {notification.sourceModule && (
                                <span className="inline-flex items-center rounded-full bg-[#F7F5EF] px-2 py-0.5 text-[8px] font-semibold text-[#78716C]">
                                  {notification.sourceModule}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`More actions for ${notification.title}`}
                            onClick={() =>
                              setMobileActionId(
                                expanded
                                  ? null
                                  : notification.notificationId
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

                      {/* Message */}

                      <div className="mx-4 mt-3 rounded-xl bg-[#F7F5EF] px-3 py-3">
                        <p className="text-[10px] leading-4 text-[#1C1917]">
                          {notification.message}
                        </p>
                      </div>

                      {/* Created */}

                      <div className="mx-4 mt-2 rounded-xl bg-[#F7F5EF] px-3 py-2.5">
                        <p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#78716C]">
                          Received
                        </p>

                        <p className="mt-1 text-[10px] font-semibold text-[#183B5B]">
                          {formatDate(
                            notification.createdAt
                          )}
                        </p>
                      </div>

                      {/* Primary action */}

                      <div className="grid grid-cols-2 gap-2 px-4 pb-4 pt-3">
                        {notification.deepLink ? (
                          <button
                            type="button"
                            disabled={processing}
                            onClick={() =>
                              openNotification(
                                notification
                              )
                            }
                            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#183B5B] text-[11px] font-bold text-white disabled:opacity-50"
                          >
                            <ArrowUpRight
                              size={14}
                              strokeWidth={1.8}
                            />
                            Open
                          </button>
                        ) : (
                          <div className="flex h-10 items-center justify-center rounded-xl bg-[#F7F5EF] text-[10px] font-semibold text-[#78716C]">
                            No action
                          </div>
                        )}

                        <button
                          type="button"
                          disabled={processing}
                          onClick={() =>
                            dismiss(
                              notification.notificationId
                            )
                          }
                          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E7E2D8] bg-white text-[11px] font-semibold text-[#183B5B] disabled:opacity-50"
                        >
                          <Archive
                            size={14}
                            strokeWidth={1.8}
                          />
                          Dismiss
                        </button>
                      </div>

                      {/* Secondary information */}

                      {expanded && (
                        <div className="border-t border-[#E7E2D8] bg-[#FCFBF8]">

                          <div className="px-4 py-3">
                            <p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#78716C]">
                              Notification ID
                            </p>

                            <p className="mt-1 break-all text-[9px] font-semibold text-[#183B5B]">
                              {notification.notificationId}
                            </p>
                          </div>

                          {notification.read && (
                            <div className="border-t border-[#E7E2D8] px-4 py-3">
                              <p className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#78716C]">
                                Status
                              </p>

                              <p className="mt-1 text-[9px] font-semibold text-emerald-700">
                                Read
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </AnimatePresence>

            </div>
          )}
        </section>

        {/* ==============================
            DESKTOP
        ============================== */}

        <section className="mt-6 hidden overflow-hidden rounded-xl border border-[var(--pg-border)] bg-[var(--pg-surface)] md:block">

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pg-border)] px-5 py-4">

            <div
              className="flex gap-2"
              role="group"
              aria-label="Notification filters"
            >
              {TABS.map((tab) => (
                <button
                  type="button"
                  key={tab.value}
                  aria-pressed={
                    activeTab === tab.value
                  }
                  onClick={() =>
                    setActiveTab(tab.value)
                  }
                  className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${activeTab === tab.value
                      ? "bg-[#183B5B] text-white"
                      : "bg-[var(--pg-bg)] text-[var(--pg-heading)] hover:bg-[#E8F0F7]"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadNotifications}
              disabled={loading}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--pg-border)] px-4 text-sm font-semibold text-[var(--pg-heading)] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />
              Refresh
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="m-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <CircleAlert size={17} />
              {error}
            </div>
          )}

          {loading ? (
            <div className="p-6 text-sm text-[var(--pg-text-muted)]">
              Loading notifications…
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-[var(--pg-text-muted)]">
              <Bell size={27} />

              <p className="font-semibold">
                No{" "}
                {activeTab === "dismissed"
                  ? "dismissed"
                  : "current"}{" "}
                notifications
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--pg-border)]">
              <AnimatePresence>
                {notifications.map(
                  (notification) => {
                    const style =
                      getSeverityPresentation(
                        notification.severity
                      );

                    return (
                      <motion.article
                        layout
                        initial={{
                          opacity: 0,
                        }}
                        animate={{
                          opacity: 1,
                        }}
                        exit={{
                          opacity: 0,
                        }}
                        key={
                          notification.notificationId
                        }
                        className="flex flex-col gap-4 p-5 hover:bg-[var(--pg-bg)] sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="flex min-w-0 gap-3">

                          <span
                            className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.iconBox}`}
                          >
                            <Bell size={18} />
                          </span>

                          <div className="min-w-0">

                            <div className="flex flex-wrap items-center gap-2">

                              <span
                                className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${style.badge}`}
                              >
                                {style.label}
                              </span>

                              {notification.sourceModule && (
                                <span className="text-xs text-[var(--pg-text-muted)]">
                                  {notification.sourceModule}
                                </span>
                              )}

                              {!notification.read && (
                                <span className="text-xs font-bold text-[#183B5B]">
                                  Unread
                                </span>
                              )}
                            </div>

                            <h2 className="mt-2 text-sm font-bold text-[var(--pg-heading)]">
                              {notification.title}
                            </h2>

                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[var(--pg-text)]">
                              {notification.message}
                            </p>

                            <p className="mt-2 text-xs text-[var(--pg-text-muted)]">
                              {formatDate(
                                notification.createdAt
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">

                          {notification.deepLink && (
                            <button
                              type="button"
                              disabled={
                                processingId ===
                                notification.notificationId
                              }
                              onClick={() =>
                                openNotification(
                                  notification
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#183B5B] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              Open
                              <ArrowUpRight size={14} />
                            </button>
                          )}

                          {!notification.dismissed && (
                            <button
                              type="button"
                              disabled={
                                processingId ===
                                notification.notificationId
                              }
                              onClick={() =>
                                dismiss(
                                  notification.notificationId
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--pg-border)] px-3 py-2 text-xs font-semibold text-[var(--pg-heading)] disabled:opacity-50"
                            >
                              <Archive size={14} />
                              Dismiss
                            </button>
                          )}
                        </div>
                      </motion.article>
                    );
                  }
                )}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </motion.main>
  );
}