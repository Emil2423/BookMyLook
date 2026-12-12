import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { AvailabilityScreen } from "@/features/staff/AvailabilityScreen";
import { PortfolioScreen } from "@/features/staff/PortfolioScreen";
import { authApi } from "@/api/auth";
import { staffApi } from "@/api/staff";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { renderWithProviders } from "../../test-utils";

describe("StaffAvailabilityAndPortfolio", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    const auth = await authApi.login({
      email: "staff@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    jest.clearAllMocks();
  });

  it("validates shift time ranges, creates and deletes shifts and time-off", async () => {
    const createShiftSpy = jest.spyOn(staffApi, "createShift");
    const deleteShiftSpy = jest.spyOn(staffApi, "deleteShift");
    const createTimeOffSpy = jest.spyOn(staffApi, "createTimeOff");
    const deleteTimeOffSpy = jest.spyOn(staffApi, "deleteTimeOff");

    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <AvailabilityScreen />,
    );

    const existingShifts = await findAllByTestId(/^staff-shift-/);
    expect(existingShifts.length).toBeGreaterThan(0);

    // Reject invalid end_time <= start_time
    await fireEvent.press(getByTestId("shift-day-1"));
    await fireEvent.changeText(getByTestId("shift-start-input"), "18:00");
    await fireEvent.changeText(getByTestId("shift-end-input"), "10:00");
    await fireEvent.press(getByTestId("add-shift-btn"));

    expect(await findByText(/End time must be after start time/i)).toBeTruthy();
    expect(createShiftSpy).not.toHaveBeenCalled();

    // Valid shift creates cleanly
    await fireEvent.changeText(getByTestId("shift-start-input"), "10:00");
    await fireEvent.changeText(getByTestId("shift-end-input"), "18:00");
    await fireEvent.press(getByTestId("add-shift-btn"));

    await waitFor(() => {
      expect(createShiftSpy).toHaveBeenCalledWith({
        day_of_week: 1,
        start_time: "10:00",
        end_time: "18:00",
      });
    });

    // Delete first existing shift
    await fireEvent.press(getByTestId("delete-shift-1"));
    await waitFor(() => {
      expect(deleteShiftSpy).toHaveBeenCalledWith(1);
    });

    // Create time-off and delete seeded time-off #1
    await fireEvent.press(getByTestId("timeoff-type-BREAK"));
    await fireEvent.changeText(getByTestId("timeoff-reason-input"), "Medical appointment");
    await fireEvent.press(getByTestId("add-timeoff-btn"));

    await waitFor(() => {
      expect(createTimeOffSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "BREAK",
          reason: "Medical appointment",
        }),
      );
    });

    await fireEvent.press(getByTestId("delete-timeoff-1"));
    await waitFor(() => {
      expect(deleteTimeOffSpy).toHaveBeenCalledWith(1);
    });
  });

  it("uploads a multipart portfolio photo with caption and deletes portfolio photo", async () => {
    const uploadSpy = jest.spyOn(staffApi, "uploadPortfolioPhoto");
    const deleteSpy = jest.spyOn(staffApi, "deletePortfolioPhoto");

    const { getByTestId, getByText, findAllByTestId } = await renderWithProviders(
      <PortfolioScreen />,
    );

    const existingPhotos = await findAllByTestId(/^portfolio-photo-/);
    expect(existingPhotos.length).toBeGreaterThan(0);

    await fireEvent.press(getByText(/Choose from Library/i));
    await fireEvent.changeText(getByTestId("portfolio-caption-input"), "Skin fade transformation");
    await fireEvent.press(getByTestId("upload-portfolio-btn"));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        expect.objectContaining({ uri: "file:///mock-photo.jpg" }),
        "Skin fade transformation",
      );
    });

    await fireEvent.press(getByTestId("delete-portfolio-1"));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(1);
    });
  });
});
