import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { SalonProfileScreen } from "@/features/salons/SalonProfileScreen";
import { resetMockDb } from "@/api/mock/db";
import { authApi } from "@/api/auth";
import { setMockSessionToken } from "@/api/mock/adapter";
import { mockRouter } from "../../../jest.setup";
import { renderWithProviders } from "../../test-utils";

describe("SalonProfileScreen", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("displays salon hours, services, staff portfolios, reviews, and computes booking CTA totals", async () => {
    const { getByTestId, findByText, getByText } = await renderWithProviders(
      <SalonProfileScreen salonId={1} />,
    );

    expect(await findByText("Nizami Gentleman's Club")).toBeTruthy();
    expect(getByText("Signature Fade & Style")).toBeTruthy();
    expect(getByText("Royal Hot Towel Beard Trim")).toBeTruthy();
    expect(getByText("Rashad Aliyev")).toBeTruthy();
    expect(getByText(/Spotless studio/i)).toBeTruthy();

    await fireEvent.press(getByTestId("staff-card-1"));
    expect(await findByText(/Low taper fade/i)).toBeTruthy();
    await fireEvent.press(getByTestId("close-portfolio-modal"));

    await fireEvent.press(getByTestId("service-row-1"));
    await fireEvent.press(getByTestId("service-row-2"));

    await waitFor(() => {
      expect(getByText(/43\.00 ₼/)).toBeTruthy();
    });

    await fireEvent.press(getByTestId("salon-book-cta"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(customer)/booking/1");
  });
});
