import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { BookingsHistoryScreen } from "@/features/booking/BookingsHistoryScreen";
import { appointmentsApi } from "@/api/appointments";
import { authApi } from "@/api/auth";
import { reviewsApi } from "@/api/reviews";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { renderWithProviders } from "../../test-utils";

describe("BookingsHistoryScreen", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("enforces 2h cutoff on upcoming appointments and cancels >2h bookings cleanly", async () => {
    const cancelSpy = jest.spyOn(appointmentsApi, "cancel");

    const { getByTestId, findByText } = await renderWithProviders(<BookingsHistoryScreen />);

    // Seed has #1 (<2h CONFIRMED BML-1001), #2 (>2h CONFIRMED BML-1002), #3 (tomorrow PENDING BML-1003)
    expect(await findByText(/BML-1001/)).toBeTruthy();
    expect(await findByText(/BML-1002/)).toBeTruthy();
    expect(await findByText(/BML-1003/)).toBeTruthy();

    // <2h appointment #1 has disabled cancel/reschedule buttons and policy notice
    const cancelSoonBtn = getByTestId("cancel-appt-1");
    expect(cancelSoonBtn.props.accessibilityState?.disabled).toBe(true);
    expect(await findByText(/at least 2 hours' notice/i)).toBeTruthy();

    // >2h appointment #2 cancels cleanly
    await fireEvent.press(getByTestId("cancel-appt-2"));
    await fireEvent.press(getByTestId("confirm-cancel-dialog"));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith(2, undefined);
    });
  });

  it("reschedules a >2h appointment via live slot picker", async () => {
    const rescheduleSpy = jest.spyOn(appointmentsApi, "reschedule");

    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <BookingsHistoryScreen />,
    );

    expect(await findByText(/BML-1002/)).toBeTruthy();
    await fireEvent.press(getByTestId("reschedule-appt-2"));

    const slotChips = await findAllByTestId(/^reschedule-slot-/);
    expect(slotChips.length).toBeGreaterThan(0);
    await fireEvent.press(slotChips[0]);
    await fireEvent.press(getByTestId("confirm-reschedule-btn"));

    await waitFor(() => {
      expect(rescheduleSpy).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ start_datetime: expect.any(String) }),
      );
    });
  });

  it("shows Leave Review strictly for unreviewed COMPLETED appointments and submits review with photo", async () => {
    const reviewSpy = jest.spyOn(reviewsApi, "create");

    const { getByTestId, getByText, queryByTestId, findByText } = await renderWithProviders(
      <BookingsHistoryScreen />,
    );

    await fireEvent.press(getByTestId("bookings-tab-COMPLETED"));
    expect(await findByText(/BML-1004/)).toBeTruthy();
    expect(await findByText(/BML-1005/)).toBeTruthy();

    // #4 is unreviewed COMPLETED, #5 is already reviewed COMPLETED
    expect(getByTestId("leave-review-4")).toBeTruthy();
    await waitFor(() => {
      expect(queryByTestId("leave-review-5")).toBeNull();
    });

    await fireEvent.press(getByTestId("leave-review-4"));
    await fireEvent.press(getByTestId("star-rate-5"));
    await fireEvent.changeText(getByTestId("review-comment-input"), "Amazing haircut and friendly staff!");
    await fireEvent.press(getByText(/Choose from Library/i));
    await fireEvent.press(getByTestId("submit-review-btn"));

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          appointment_id: 4,
          rating: 5,
          comment: "Amazing haircut and friendly staff!",
          photos: expect.arrayContaining([
            expect.objectContaining({ uri: "file:///mock-photo.jpg" }),
          ]),
        }),
      );
    });
  });
});
