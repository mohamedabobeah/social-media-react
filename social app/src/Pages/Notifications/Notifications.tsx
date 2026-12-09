


import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FaBell, FaCheckDouble } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/api";
import type { NotificationType } from "../../Types/Notification.type";

interface PaginationType {
  currentPage: number;
  limit: number;
  nextPage: number | null;
  numberOfPages: number;
  total: number;
}

interface NotificationsResponse {
  notifications: NotificationType[];
  pagination: PaginationType;
}

export default function Notifications() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);

  // Get notifications
  const {
    data,
    isLoading,
    isError,
  } = useQuery<NotificationsResponse, Error>({
    queryKey: ["notifications", page, 10],
    queryFn: async () => {
      const res = await api.get(
        `/notifications?page=${page}&limit=10`
      );

      return {
        notifications: res.data.data.notifications,
        pagination: res.data.meta.pagination,
      };
    },
  });

  const notifications = data?.notifications ?? [];
  const pagination = data?.pagination;

  // Mark one notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await api.patch(
        `/notifications/${notificationId}/read`
      );

      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["unreadNotificationsCount"],
      });
    },
    onError: (err) => {
      const error = err as {
        response?: { data?: { message?: string } };
      };

      toast.error(
        error.response?.data?.message || "Something went wrong"
      );
    },
  });

  // Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch("/notifications/read-all");

      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["unreadNotificationsCount"],
      });
    },
    onError: (err) => {
      const error = err as {
        response?: { data?: { message?: string } };
      };

      toast.error(
        error.response?.data?.message || "Something went wrong"
      );
    },
  });

  // Notification message
  function getNotificationMessage(type: string) {
    switch (type) {
      case "like_post":
        return "liked your post";
      case "follow_user":
        return "started following you";
      case "comment_post":
        return "commented on your post";
      case "reply_comment":
        return "replied to your comment";
      case "like_comment":
        return "liked your comment";
      case "share_post":
        return "shared your post";
      default:
        return "interacted with you";
    }
  }

  // Navigate to related page
  async function handleNotificationClick(
    notification: NotificationType
  ) {
    if (!notification.isRead) {
      try {
        await markAsReadMutation.mutateAsync(notification._id);
      } catch {
        return;
      }
    }

    if (notification.entityType === "post" && notification.entityId) {
      navigate(`/postdetails/${notification.entityId}`);
      return;
    }

    if (notification.actor?._id) {
      navigate(`/profile/${notification.actor._id}`);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="size-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto mt-10 max-w-3xl rounded-xl bg-white p-6 text-center shadow">
        <p className="text-red-500">
          Failed to load notifications. Please try again.
        </p>
      </div>
    );
  }

  return (
    <section className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-800">
            <FaBell className="text-indigo-600" />
            Notifications
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            You have {unreadCount} unread notifications on this page.
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Total notifications: {pagination?.total ?? 0}
          </p>
        </div>

        <button
          type="button"
          onClick={() => markAllAsReadMutation.mutate()}
          disabled={markAllAsReadMutation.isPending}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FaCheckDouble />

          {markAllAsReadMutation.isPending
            ? "Please wait..."
            : "Mark all as read"}
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <FaBell className="mb-4 text-4xl text-slate-300" />

            <h2 className="text-lg font-semibold text-slate-700">
              No notifications yet
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              When someone interacts with you, you'll see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((notification) => (
              <button
                key={notification._id}
                type="button"
                onClick={() => handleNotificationClick(notification)}
                className={`flex w-full cursor-pointer items-center gap-4 p-4 text-left transition hover:bg-indigo-50 ${
                  notification.isRead ? "bg-white" : "bg-indigo-50/70"
                }`}
              >
                <img
                  src={notification.actor.photo}
                  alt={notification.actor.name}
                  className="size-12 shrink-0 rounded-full border border-slate-200 object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700">
                    <span className="font-bold text-slate-900">
                      {notification.actor.name}
                    </span>{" "}
                    {getNotificationMessage(notification.type)}
                  </p>

                  {notification.entity?.body && (
                    <p className="mt-1 truncate text-sm text-slate-500">
                      {notification.entity.body}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-slate-400">
                    {formatDate(notification.createdAt)}
                  </p>
                </div>

                {!notification.isRead && (
                  <span className="size-3 shrink-0 rounded-full bg-indigo-600" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.numberOfPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((prev) => prev - 1)}
            disabled={page === 1}
            className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm font-medium text-slate-700">
            Page {pagination.currentPage} of {pagination.numberOfPages}
          </span>

          <button
            type="button"
            onClick={() => setPage((prev) => prev + 1)}
            disabled={page === pagination.numberOfPages}
            className="cursor-pointer rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
