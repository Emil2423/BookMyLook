import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { FavoritesScreen } from "@/features/salons/FavoritesScreen";
import { FilterSheet } from "@/features/salons/FilterSheet";
import { authApi } from "@/api/auth";
import { favoritesApi } from "@/api/favorites";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { renderWithProviders } from "../../test-utils";
import { mockRouter } from "../../../jest.setup";

describe("FavoritesScreen & FilterSheet", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("lists saved favorite salons, navigates to profile, and removes favorites", async () => {
    const removeSpy = jest.spyOn(favoritesApi, "remove");
    const { getByText, getByTestId, findByText } = await renderWithProviders(<FavoritesScreen />);

    expect(await findByText(/Nizami Gentleman's Club/i)).toBeTruthy();
    await fireEvent.press(getByText(/Nizami Gentleman's Club/i));
    expect(mockRouter.push).toHaveBeenCalledWith("/(customer)/salon/1");

    await fireEvent.press(getByTestId("fav-toggle-1"));
    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(1);
    });
  });

  it("applies numeric/city filter values and clears filters in FilterSheet", async () => {
    const onApply = jest.fn();
    const onClear = jest.fn();
    const onDismiss = jest.fn();

    const { getByTestId, getByText } = await renderWithProviders(
      <FilterSheet
        visible
        filters={{ gender_type: "ALL" }}
        onApply={onApply}
        onClear={onClear}
        onDismiss={onDismiss}
      />,
    );

    await fireEvent.changeText(getByTestId("filter-city-input"), "Baku");
    await fireEvent.changeText(getByTestId("filter-min-price-input"), "15");
    await fireEvent.changeText(getByTestId("filter-max-price-input"), "50");
    await fireEvent.changeText(getByTestId("filter-min-rating-input"), "4.5");
    await fireEvent.changeText(getByTestId("filter-radius-input"), "10");
    await fireEvent.press(getByText("Apply"));

    expect(onApply).toHaveBeenCalledWith({
      city: "Baku",
      min_price: 15,
      max_price: 50,
      min_rating: 4.5,
      radius_km: 10,
    });

    await fireEvent.press(getByText("Clear"));
    expect(onClear).toHaveBeenCalled();
  });
});
