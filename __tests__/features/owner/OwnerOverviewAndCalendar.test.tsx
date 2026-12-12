import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import * as Location from "expo-location";
import { OwnerOverviewScreen } from "@/features/owner/OwnerOverviewScreen";
import { SalonFormScreen } from "@/features/owner/SalonFormScreen";
import { OwnerCalendarScreen } from "@/features/owner/OwnerCalendarScreen";
import { authApi } from "@/api/auth";
import { ownerApi } from "@/api/owner";
import { getMockDb, resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { useOwnerStore } from "@/store/ownerStore";
import { renderWithProviders } from "../../test-utils";
import { mockRouter } from "../../../jest.setup";

describe("OwnerOverviewAndCalendar", () => {
  beforeEach(async () => {
    resetMockDb();
    useOwnerStore.getState().setSelectedSalonId(null);
    await useAuthStore.getState().clearSession();
    jest.clearAllMocks();
  });

  it("shows Register Salon CTA when owner has 0 salons and navigates to salon-form", async () => {
    const reg = await authApi.register({
      full_name: "New Owner",
      email: "new.owner@bookmylook.az",
      phone: "+994503332211",
      password: "Password123!",
      role: "OWNER",
    });
    await useAuthStore.getState().setSession(reg);

    const { getByTestId, findByText } = await renderWithProviders(<OwnerOverviewScreen />);
    expect(await findByText(/No Salon Registered Yet/i)).toBeTruthy();

    await fireEvent.press(getByTestId("register-salon-btn"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(owner)/salon-form");
  });

  it("displays admin_note banner on CHANGES_REQUESTED and locks mutations on SUSPENDED", async () => {
    const db = getMockDb();
    db.salons[0].status = "CHANGES_REQUESTED";
    db.salons[0].admin_note = "Please upload a legible tax certificate";
    db.salons[1].status = "SUSPENDED";
    db.salons[1].admin_note = "Policy review hold";

    const auth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const { getByTestId, findByText } = await renderWithProviders(<OwnerOverviewScreen />);

    expect(await findByText(/Please upload a legible tax certificate/i)).toBeTruthy();

    await fireEvent.press(getByTestId("notifications-bell"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(owner)/notifications");

    await fireEvent.press(getByTestId("owner-profile-btn"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(owner)/profile");

    // Select salon #2 (SUSPENDED)
    await fireEvent.press(getByTestId("owner-salon-chip-2"));
    expect(await findByText(/This salon is suspended/i)).toBeTruthy();
    expect(getByTestId("edit-salon-btn").props.accessibilityState?.disabled).toBe(true);
  });

  it("validates SalonFormScreen and requests GPS only on tap", async () => {
    const auth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const createSpy = jest.spyOn(ownerApi, "createSalon");

    const { getByTestId, findByTestId, findByText } = await renderWithProviders(<SalonFormScreen />);

    // GPS must NOT be requested on mount (NFR-08)
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();

    // Blank submission triggers Zod errors and blocks submission
    await fireEvent.press(getByTestId("save-salon-btn"));
    expect(await findByTestId("salon-name-error")).toBeTruthy();
    expect(await findByText(/Enter a valid email address/i)).toBeTruthy();
    expect(createSpy).not.toHaveBeenCalled();

    // Tap Use Current GPS
    await fireEvent.press(getByTestId("use-current-gps-btn"));
    await waitFor(() => {
      expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    });
  });

  it("submits full onboarding with photos + 7-day hours cleanly", async () => {
    const auth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);

    const createSpy = jest.spyOn(ownerApi, "createSalon");
    const hoursSpy = jest.spyOn(ownerApi, "saveOperatingHours");
    const uploadPhotoSpy = jest.spyOn(ownerApi, "uploadPhoto");

    const { getByTestId, getAllByText } = await renderWithProviders(<SalonFormScreen />);

    await fireEvent.changeText(getByTestId("salon-name-input"), "Flame Towers Grooming");
    await fireEvent.changeText(getByTestId("salon-address-input"), "1A Mehdi Huseyn St");
    await fireEvent.changeText(getByTestId("salon-city-input"), "Baku");
    await fireEvent.changeText(getByTestId("salon-phone-input"), "+994505551122");
    await fireEvent.changeText(getByTestId("salon-email-input"), "flame@bookmylook.az");
    await fireEvent.changeText(getByTestId("salon-tax-input"), "1409988776");

    const pickButtons = getAllByText(/Choose from Library/i);
    await fireEvent.press(pickButtons[0]); // cert
    await fireEvent.press(pickButtons[1]); // cover
    await fireEvent.press(pickButtons[2]); // gallery

    await fireEvent.press(getByTestId("save-salon-btn"));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Flame Towers Grooming",
          tax_id: "1409988776",
          registration_certificate: expect.objectContaining({ uri: "file:///mock-photo.jpg" }),
          cover_photo: expect.objectContaining({ uri: "file:///mock-photo.jpg" }),
        }),
      );
      expect(hoursSpy).toHaveBeenCalled();
      expect(uploadPhotoSpy).toHaveBeenCalled();
    });
  });

  it("filters OwnerCalendarScreen by staff/status, confirms PENDING booking, and settles payment", async () => {
    const auth = await authApi.login({
      email: "owner@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    useOwnerStore.getState().setSelectedSalonId(1);

    const statusSpy = jest.spyOn(ownerApi, "updateAppointmentStatus");
    const paySpy = jest.spyOn(ownerApi, "settleAppointmentPayment");

    const { getByTestId, findByText, queryByText } = await renderWithProviders(
      <OwnerCalendarScreen />,
    );

    expect(await findByText(/BML-1001/)).toBeTruthy();
    expect(await findByText(/BML-1003/)).toBeTruthy();

    // Filter by status PENDING
    await fireEvent.press(getByTestId("owner-status-filter-PENDING"));
    await waitFor(() => {
      expect(queryByText(/BML-1001/)).toBeNull();
    });
    expect(await findByText(/BML-1003/)).toBeTruthy();

    // Confirm PENDING booking #3
    await fireEvent.press(getByTestId("owner-confirm-appt-3"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(1, 3, { status: "CONFIRMED" });
    });

    // Reset filter to ALL and settle UNPAID booking #1 with CASH
    await fireEvent.press(getByTestId("owner-status-filter-ALL"));
    expect(await findByText(/BML-1001/)).toBeTruthy();

    await fireEvent.press(getByTestId("owner-settle-appt-1"));
    await fireEvent.press(getByTestId("payment-method-CASH"));
    await fireEvent.press(getByTestId("confirm-settle-payment"));

    await waitFor(() => {
      expect(paySpy).toHaveBeenCalledWith(1, 1, "CASH");
    });

    // Owner can also cancel a CONFIRMED booking (#2)
    await fireEvent.press(getByTestId("owner-decline-appt-2"));
    await fireEvent.press(getByTestId("confirm-owner-decline-dialog"));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(1, 2, { status: "CANCELLED", reason: undefined });
    });
  });
});
