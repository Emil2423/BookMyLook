import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { ExploreScreen } from "@/features/salons/ExploreScreen";
import { salonsApi } from "@/api/salons";
import { resetMockDb } from "@/api/mock/db";
import { setMockSessionToken } from "@/api/mock/adapter";
import { authApi } from "@/api/auth";
import { renderWithProviders } from "../../test-utils";

describe("ExploreScreen", () => {
  beforeEach(async () => {
    resetMockDb();
    const auth = await authApi.login({
      email: "customer@bookmylook.az",
      password: "Password123!",
    });
    setMockSessionToken(auth.access);
    jest.clearAllMocks();
  });

  it("serializes search + gender filters to /salons/ and toggles List/Map view", async () => {
    const listSpy = jest.spyOn(salonsApi, "list");

    const { getByTestId, findByText, queryByText } = await renderWithProviders(<ExploreScreen />);

    expect(await findByText("Nizami Gentleman's Club")).toBeTruthy();
    expect(await findByText("Ganjlik Silk & Beauty Studio")).toBeTruthy();

    await fireEvent.press(getByTestId("gender-filter-MEN"));
    await fireEvent.changeText(getByTestId("explore-search-input"), "Nizami");

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        expect.objectContaining({ gender_type: "MEN", search: "Nizami" }),
      );
    });

    await waitFor(() => {
      expect(queryByText("Ganjlik Silk & Beauty Studio")).toBeNull();
    });
    expect(await findByText("Nizami Gentleman's Club")).toBeTruthy();

    await fireEvent.press(getByTestId("toggle-map-view"));
    expect(getByTestId("mock-map-view")).toBeTruthy();
  });
});
