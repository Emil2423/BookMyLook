import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { NotificationsInbox } from "@/features/notifications/NotificationsInbox";
import { authApi } from "@/api/auth";
import { notificationsApi } from "@/api/notifications";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { renderWithProviders } from "../../test-utils";

describe("NotificationsInbox", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("marks individual and all notifications as read", async () => {
    const markReadSpy = jest.spyOn(notificationsApi, "markRead");
    const markAllSpy = jest.spyOn(notificationsApi, "markAllRead");

    const { getByTestId, findByText } = await renderWithProviders(<NotificationsInbox />);

    expect(await findByText("Booking Confirmed")).toBeTruthy();
    await fireEvent.press(getByTestId("notification-item-1"));
    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith(1);
    });

    resetMockDb();
    const second = await renderWithProviders(<NotificationsInbox />);
    expect(await second.findByText("Booking Confirmed")).toBeTruthy();
    await fireEvent.press(second.getByTestId("mark-all-read-btn"));
    await waitFor(() => {
      expect(markAllSpy).toHaveBeenCalled();
    });
  });
});
