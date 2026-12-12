import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { StaffScheduleScreen } from "@/features/staff/StaffScheduleScreen";
import { authApi } from "@/api/auth";
import { staffApi } from "@/api/staff";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { renderWithProviders } from "../../test-utils";
import { mockRouter } from "../../../jest.setup";

describe("StaffPortal - JoinSalon & Schedule", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("blocks unlinked STAFF with JoinSalonScreen, surfaces invalid code error, and unlocks schedule with valid invite code", async () => {
    const reg = await authApi.register({
      full_name: "New Stylist",
      email: "new.stylist@bookmylook.az",
      phone: "+994509998877",
      password: "Password123!",
      role: "STAFF",
    });
    await useAuthStore.getState().setSession(reg);
    expect(useAuthStore.getState().user?.staff_profile).toBeNull();

    const joinSpy = jest.spyOn(staffApi, "joinSalon");
    const { getByTestId, findByText } = await renderWithProviders(<StaffScheduleScreen />);

    expect(await findByText(/Pending Salon Assignment/i)).toBeTruthy();

    await fireEvent.changeText(getByTestId("invite-code-input"), "BAD-CODE");
    await fireEvent.press(getByTestId("join-salon-btn"));
    expect(await findByText(/Invalid salon invite code/i)).toBeTruthy();

    await fireEvent.changeText(getByTestId("invite-code-input"), "BML-NIZAMI-101");
    await fireEvent.changeText(getByTestId("join-specialization-input"), "Senior Barber");
    await fireEvent.press(getByTestId("join-salon-btn"));

    await waitFor(() => {
      expect(joinSpy).toHaveBeenCalledWith(
        expect.objectContaining({ invite_code: "BML-NIZAMI-101" }),
      );
      expect(useAuthStore.getState().user?.staff_profile?.salon_id).toBe(1);
    });

    // Newly joined staff has empty schedule for salon 1 -> schedule UI renders
    expect(await findByText(/Nizami Gentleman's Club/i)).toBeTruthy();
  });

  it("toggles Daily/Weekly schedule, confirms PENDING booking, updates status, and settles payment at salon", async () => {
    const auth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const statusSpy = jest.spyOn(staffApi, "updateAppointmentStatus");
    const paySpy = jest.spyOn(staffApi, "settlePayment");

    const { getByTestId, findByText, queryByText } = await renderWithProviders(
      <StaffScheduleScreen />,
    );

    // Daily shows today's items
    expect(await findByText(/BML-1001/)).toBeTruthy();
    expect(await findByText(/BML-1002/)).toBeTruthy();
    expect(queryByText(/BML-1003/)).toBeNull();

    // Notifications bell navigates to /(staff)/notifications
    await fireEvent.press(getByTestId("notifications-bell"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(staff)/notifications");

    // Weekly shows tomorrow's PENDING BML-1003
    await fireEvent.press(getByTestId("range-weekly"));
    expect(await findByText(/BML-1003/)).toBeTruthy();

    // Confirm PENDING booking #3
    await fireEvent.press(getByTestId("confirm-appt-3"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(3, { status: "CONFIRMED" });
    });

    // Advance CONFIRMED #1 -> IN_PROGRESS -> COMPLETED, and settle payment with CARD_AT_POS
    await fireEvent.press(getByTestId("start-appt-1"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(1, { status: "IN_PROGRESS" });
    });

    await fireEvent.press(getByTestId("settle-payment-appt-1"));
    await fireEvent.press(getByTestId("payment-method-CARD_AT_POS"));
    await fireEvent.press(getByTestId("confirm-settle-payment"));

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith(1, "CARD_AT_POS");
    });
  });
});
