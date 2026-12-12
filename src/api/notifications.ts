import type { NotificationItem, PaginatedResponse } from "@/types/models";
import { apiClient } from "./client";
import { unwrapList } from "./unwrap";

export const notificationsApi = {
  async list(): Promise<NotificationItem[]> {
    const { data } = await apiClient.get<NotificationItem[] | PaginatedResponse<NotificationItem>>(
      "/notifications/",
    );
    return unwrapList(data);
  },

  async markRead(notificationId: number): Promise<NotificationItem> {
    const { data } = await apiClient.patch<NotificationItem>(
      `/notifications/${notificationId}/read/`,
    );
    return data;
  },

  async markAllRead(): Promise<void> {
    await apiClient.post("/notifications/read-all/");
  },
};
