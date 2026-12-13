import React from "react";
import { fireEvent, waitFor } from "@testing-library/react-native";
import { ApprovalsScreen } from "@/features/admin/ApprovalsScreen";
import { ModerationScreen } from "@/features/admin/ModerationScreen";
import { CategoriesScreen } from "@/features/admin/CategoriesScreen";
import { AuditLogsScreen } from "@/features/admin/AuditLogsScreen";
import { adminApi } from "@/api/admin";
import { authApi } from "@/api/auth";
import { resetMockDb } from "@/api/mock/db";
import { useAuthStore } from "@/store/authStore";
import { renderWithProviders } from "../../test-utils";
import { mockRouter } from "../../../jest.setup";

describe("AdminPortal", () => {
  beforeEach(async () => {
    resetMockDb();
    await useAuthStore.getState().clearSession();
    const auth = await authApi.login({
      email: "admin@bookmylook.az",
      password: "Password123!",
    });
    await useAuthStore.getState().setSession(auth);
    jest.clearAllMocks();
  });

  it("reviews pending salons with certificate preview, enforces mandatory admin_note on reject/changes requested, and approves cleanly", async () => {
    const reviewSpy = jest.spyOn(adminApi, "reviewSalon");

    const { getByTestId, findByTestId, findByText } = await renderWithProviders(
      <ApprovalsScreen />,
    );

    expect(await findByText(/Icherisheher Heritage Spa/i)).toBeTruthy();
    expect(await findByTestId("admin-cert-preview-5")).toBeTruthy();

    await fireEvent.press(getByTestId("admin-profile-btn"));
    expect(mockRouter.push).toHaveBeenCalledWith("/(admin)/profile");

    // Reject with blank note must block submission and render adminNoteRequired
    await fireEvent.press(getByTestId("admin-reject-salon-5"));
    await fireEvent.press(getByTestId("confirm-admin-review-btn"));
    expect(await findByTestId("admin-note-error")).toBeTruthy();
    expect(await findByText(/required when rejecting or requesting changes/i)).toBeTruthy();
    expect(reviewSpy).not.toHaveBeenCalled();

    // Provide note for CHANGES_REQUESTED -> calls adminApi.reviewSalon
    await fireEvent.changeText(
      getByTestId("admin-review-note-input"),
      "Upload notarized VOEN certificate scan",
    );
    await fireEvent.press(getByTestId("confirm-admin-review-btn"));

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(5, {
        status: "REJECTED",
        admin_note: "Upload notarized VOEN certificate scan",
      });
    });

    // Switch filter to REJECTED or approve another pending item via REQUEST CHANGES / APPROVE
    await fireEvent.press(getByTestId("admin-filter-REJECTED"));
    expect(await findByText(/Icherisheher Heritage Spa/i)).toBeTruthy();
    await fireEvent.press(getByTestId("admin-approve-salon-5"));

    await waitFor(() => {
      expect(reviewSpy).toHaveBeenCalledWith(5, { status: "APPROVED" });
    });
  });

  it("suspends and reactivates users and salons from ModerationScreen", async () => {
    const modUserSpy = jest.spyOn(adminApi, "moderateUser");
    const reviewSalonSpy = jest.spyOn(adminApi, "reviewSalon");

    const { getByTestId, findByText } = await renderWithProviders(<ModerationScreen />);

    expect(await findByText(/Aysel Mammadova/i)).toBeTruthy();
    await fireEvent.press(getByTestId("moderate-user-1"));
    await fireEvent.changeText(getByTestId("moderation-reason-input"), "Repeated no-shows");
    await fireEvent.press(getByTestId("confirm-moderation-btn"));

    await waitFor(() => {
      expect(modUserSpy).toHaveBeenCalledWith(1, {
        is_active: false,
        reason: "Repeated no-shows",
      });
    });

    // Switch to Salons tab and suspend salon #1
    await fireEvent.press(getByTestId("admin-mod-tab-salons"));
    expect(await findByText(/Nizami Gentleman's Club/i)).toBeTruthy();
    await fireEvent.press(getByTestId("suspend-salon-1"));
    await fireEvent.changeText(getByTestId("moderation-reason-input"), "License expired");
    await fireEvent.press(getByTestId("confirm-moderation-btn"));

    await waitFor(() => {
      expect(reviewSalonSpy).toHaveBeenCalledWith(1, {
        status: "SUSPENDED",
        admin_note: "License expired",
      });
    });

    // Reactivate suspended salon #1
    await fireEvent.press(getByTestId("reactivate-salon-1"));
    await fireEvent.press(getByTestId("confirm-moderation-btn"));

    await waitFor(() => {
      expect(reviewSalonSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ status: "APPROVED" }),
      );
    });
  });

  it("performs CRUD on service categories and renders platform audit logs", async () => {
    const createCatSpy = jest.spyOn(adminApi, "createCategory");
    const updateCatSpy = jest.spyOn(adminApi, "updateCategory");
    const deleteCatSpy = jest.spyOn(adminApi, "deleteCategory");

    const { getByTestId, findByText } = await renderWithProviders(<CategoriesScreen />);

    expect(await findByText(/Beard Grooming/i)).toBeTruthy();
    await fireEvent.press(getByTestId("add-category-btn"));
    await fireEvent.changeText(getByTestId("category-name-input"), "Massage & Hammam");
    await fireEvent.press(getByTestId("save-category-btn"));

    await waitFor(() => {
      expect(createCatSpy).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Massage & Hammam" }),
      );
    });

    await fireEvent.press(getByTestId("edit-category-1"));
    await fireEvent.changeText(getByTestId("category-name-input"), "Haircuts & Fades");
    await fireEvent.press(getByTestId("save-category-btn"));
    await waitFor(() => {
      expect(updateCatSpy).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ name: "Haircuts & Fades" }),
      );
    });

    await fireEvent.press(getByTestId("delete-category-1"));
    await waitFor(() => {
      expect(deleteCatSpy).toHaveBeenCalledWith(1);
    });

    // AuditLogsScreen displays the recorded actions
    const { findByText: findAuditText } = await renderWithProviders(<AuditLogsScreen />);
    expect(await findAuditText(/CATEGORY_CREATED/)).toBeTruthy();
  });

  it("reviews, hides, filters, and restores AI-flagged reviews in ModerationScreen", async () => {
    const moderateReviewSpy = jest.spyOn(adminApi, "moderateFlaggedReview");

    const { getByTestId, findByTestId, findByText } = await renderWithProviders(
      <ModerationScreen />,
    );

    await fireEvent.press(getByTestId("admin-mod-tab-reviews"));
    expect(await findByTestId("admin-flagged-review-901")).toBeTruthy();
    expect(await findByText(/promo-cuts\.example/i)).toBeTruthy();
    expect(await findByText(/Promotional spam link/i)).toBeTruthy();

    await fireEvent.press(getByTestId("hide-review-901"));
    await fireEvent.changeText(
      getByTestId("moderation-reason-input"),
      "Confirmed promotional spam",
    );
    await fireEvent.press(getByTestId("confirm-moderation-btn"));

    await waitFor(() => {
      expect(moderateReviewSpy).toHaveBeenCalledWith(901, {
        moderation_status: "HIDDEN",
        note: "Confirmed promotional spam",
      });
    });

    await fireEvent.press(getByTestId("flagged-filter-HIDDEN"));
    expect(await findByTestId("admin-flagged-review-901")).toBeTruthy();

    await fireEvent.press(getByTestId("approve-review-901"));
    await fireEvent.press(getByTestId("confirm-moderation-btn"));

    await waitFor(() => {
      expect(moderateReviewSpy).toHaveBeenCalledWith(901, {
        moderation_status: "OK",
        note: undefined,
      });
    });
  });
});
