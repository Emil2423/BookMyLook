import React from "react";
import { ScrollView } from "react-native";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { SalonProfileScreen } from "@/features/salons/SalonProfileScreen";
import { resetMockDb } from "@/api/mock/db";
import { authApi } from "@/api/auth";
import { reviewsApi } from "@/api/reviews";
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

  it("displays salon hours, services, staff portfolios, reviews, AI highlights, and computes booking CTA totals", async () => {
    const { getByTestId, findByTestId, findByText, getByText } = await renderWithProviders(
      <SalonProfileScreen salonId={1} />,
    );

    expect(await findByText("Nizami Gentleman's Club")).toBeTruthy();
    expect(await findByTestId("ai-review-summary-card")).toBeTruthy();
    expect(getByText(/Clients consistently praise the clean workspace/i)).toBeTruthy();
    expect(getByText("100% positive")).toBeTruthy();
    expect(getByText("Precision fades")).toBeTruthy();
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

  it("scrolls to non-zero section offsets when quick-jump pills are tapped", async () => {
    const scrollToSpy = jest
      .spyOn(ScrollView.prototype as unknown as { scrollTo: (opts: unknown) => void }, "scrollTo")
      .mockImplementation(() => {});

    try {
      const { getByTestId, findByText } = await renderWithProviders(<SalonProfileScreen salonId={1} />);
      expect(await findByText("Nizami Gentleman's Club")).toBeTruthy();

      await fireEvent(getByTestId("salon-section-services"), "layout", {
        nativeEvent: { layout: { y: 480 } },
      });
      await fireEvent(getByTestId("salon-section-specialists"), "layout", {
        nativeEvent: { layout: { y: 780 } },
      });
      await fireEvent(getByTestId("salon-section-hours"), "layout", {
        nativeEvent: { layout: { y: 1060 } },
      });
      await fireEvent(getByTestId("salon-section-reviews"), "layout", {
        nativeEvent: { layout: { y: 1340 } },
      });

      await fireEvent.press(getByTestId("section-tab-reviews"));
      expect(scrollToSpy).toHaveBeenCalledWith({ y: 1328, animated: true });

      await fireEvent.press(getByTestId("section-tab-hours"));
      expect(scrollToSpy).toHaveBeenCalledWith({ y: 1048, animated: true });
    } finally {
      scrollToSpy.mockRestore();
    }
  });

  it("hides the AI summary card when a salon has no generated review summary yet", async () => {
    const summarySpy = jest.spyOn(reviewsApi, "getSalonSummary");
    const { findByText, queryByTestId } = await renderWithProviders(
      <SalonProfileScreen salonId={2} />,
    );

    expect(await findByText("Ganjlik Silk & Beauty Studio")).toBeTruthy();
    await waitFor(() => {
      expect(summarySpy).toHaveBeenCalledWith(2);
    });
    expect(queryByTestId("ai-review-summary-card")).toBeNull();
  });
});
