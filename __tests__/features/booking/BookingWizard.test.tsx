import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { BookingWizardScreen } from "@/features/booking/BookingWizardScreen";
import { VoucherScreen } from "@/features/booking/VoucherScreen";
import { authApi } from "@/api/auth";
import { appointmentsApi } from "@/api/appointments";
import { salonsApi } from "@/api/salons";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { useBookingDraftStore } from "@/store/bookingDraftStore";
import { mockRouter } from "../../../jest.setup";
import { renderWithProviders } from "../../test-utils";

describe("BookingWizardScreen & VoucherScreen", () => {
  beforeEach(async () => {
    resetMockDb();
    useBookingDraftStore.getState().reset();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("completes <=4-step booking with Any Available Specialist into PENDING Digital Voucher", async () => {
    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <BookingWizardScreen salonId={1} />,
    );

    // Step 1: Select service
    expect(await findByText("Signature Fade & Style")).toBeTruthy();
    await fireEvent.press(getByTestId("service-row-1"));
    await fireEvent.press(getByTestId("wizard-next-step"));

    // Step 2: Pick Any Available Specialist
    await fireEvent.press(getByTestId("any-specialist-option"));
    await fireEvent.press(getByTestId("wizard-next-step"));

    // Step 3: Pick available time slot
    const slotChips = await findAllByTestId(/^slot-chip-/);
    expect(slotChips.length).toBeGreaterThan(0);
    await fireEvent.press(slotChips[0]);
    await fireEvent.press(getByTestId("wizard-next-step"));

    // Step 4: Add note & submit
    await fireEvent.changeText(getByTestId("booking-note-input"), "Please keep top long");
    await fireEvent.press(getByTestId("booking-submit-btn"));

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith(
        expect.stringMatching(/^\/\(customer\)\/voucher\/\d+$/),
      );
    });

    const routeArg = mockRouter.replace.mock.calls[0][0] as string;
    const createdId = Number(routeArg.split("/").pop());

    const voucher = await renderWithProviders(<VoucherScreen appointmentId={createdId} />);
    expect(await voucher.findByText(new RegExp(`BML-${createdId}`))).toBeTruthy();
    expect(voucher.getByText("Pending Confirmation")).toBeTruthy();
    expect(voucher.getByText("Unpaid (Pay at Salon)")).toBeTruthy();
    expect(voucher.queryByPlaceholderText(/card|cvv|iban/i)).toBeNull();
  });

  it("shows 409 Conflict alert and automatically refetches slots on double-booking", async () => {
    const getSlotsSpy = jest.spyOn(salonsApi, "getSlots");
    jest.spyOn(appointmentsApi, "create").mockRejectedValueOnce({
      status: 409,
      message: "Selected time slot is no longer available.",
      fieldErrors: {},
    });

    const { getByTestId, findByText, findAllByTestId } = await renderWithProviders(
      <BookingWizardScreen salonId={1} />,
    );

    expect(await findByText("Signature Fade & Style")).toBeTruthy();
    await fireEvent.press(getByTestId("service-row-1"));
    await fireEvent.press(getByTestId("wizard-next-step"));

    await fireEvent.press(getByTestId("any-specialist-option"));
    await fireEvent.press(getByTestId("wizard-next-step"));

    const slotChips = await findAllByTestId(/^slot-chip-/);
    await fireEvent.press(slotChips[0]);
    await fireEvent.press(getByTestId("wizard-next-step"));

    const callsBeforeSubmit = getSlotsSpy.mock.calls.length;
    await fireEvent.press(getByTestId("booking-submit-btn"));

    expect(await findByText(/slot was just taken/i)).toBeTruthy();
    await waitFor(() => {
      expect(getSlotsSpy.mock.calls.length).toBeGreaterThan(callsBeforeSubmit);
    });
  });
});
