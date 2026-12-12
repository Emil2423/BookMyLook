import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { PaperProvider, Text } from "react-native-paper";
import { I18nextProvider } from "react-i18next";
import i18n from "@/i18n";
import { LOGIN_EDITORIAL_IMAGE, resolveImageSource } from "@/assets/salonImages";
import { darkTheme } from "@/theme/paperTheme";
import { getGenderBadgeTone, getStatusBadgeTone } from "@/theme/tokens";
import { AvatarBadge } from "@/components/AvatarBadge";
import { MetricTile } from "@/components/MetricTile";
import { SectionHeader } from "@/components/SectionHeader";
import { ErrorBanner } from "@/components/ErrorBanner";
import { EmptyState } from "@/components/EmptyState";
import { SalonCard } from "@/components/SalonCard";
import { ServiceRow } from "@/components/ServiceRow";
import { StatusChip } from "@/components/StatusChip";
import { GenderBadge } from "@/components/GenderBadge";
import { VoucherCard } from "@/components/VoucherCard";
import type { Appointment, Salon, Service } from "@/types/models";

const sampleSalon: Salon = {
  id: 1,
  owner_id: 3,
  reviewed_by: 4,
  name: "Nizami Gentleman's Club",
  description: "Atelier grooming",
  gender_type: "MEN",
  address: "42 Nizami Street",
  city: "Baku",
  latitude: 40.3777,
  longitude: 49.8519,
  phone: "+994124930101",
  email: "hello@nizamigent.az",
  tax_id: "1401122331",
  registration_certificate_url: null,
  cover_photo_url: "local://nizami-barber",
  status: "APPROVED",
  admin_note: null,
  reviewed_at: null,
  avg_rating: 4.9,
  min_price: 25,
  distance_km: 1.2,
  is_favorite: false,
  created_at: new Date().toISOString(),
};

const sampleService: Service = {
  id: 1,
  salon_id: 1,
  category_id: 1,
  name: "Signature Fade & Style",
  description: "Precision cut with hot towel finish",
  gender_applicability: "MEN",
  price: 25,
  duration_minutes: 30,
  is_active: true,
};

const sampleAppt: Appointment = {
  id: 3,
  customer_id: 1,
  salon_id: 1,
  salon_name: "Nizami Gentleman's Club",
  salon_address: "42 Nizami Street",
  staff_id: 1,
  staff_name: "Rashad Aliyev",
  confirmation_code: "BML-1003",
  start_datetime: new Date(Date.now() + 86400000).toISOString(),
  end_datetime: new Date(Date.now() + 86400000 + 1800000).toISOString(),
  status: "CONFIRMED",
  any_staff_requested: false,
  total_duration_minutes: 30,
  estimated_total_price: 25,
  customer_note: null,
  cancellation_reason: null,
  cancelled_at: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  services: [
    {
      id: 1,
      appointment_id: 3,
      service_id: 1,
      service_name: "Signature Fade & Style",
      price_at_booking: 25,
      duration_at_booking: 30,
    },
  ],
  payment: { id: 1, appointment_id: 3, amount: 25, method: null, status: "UNPAID", paid_at: null },
};

describe("Baku Atelier UI Primitives & Dark Theme Contrast", () => {
  it("provides dedicated high-contrast light and dark badge palettes", () => {
    const lightMen = getGenderBadgeTone("MEN", false);
    const darkMen = getGenderBadgeTone("MEN", true);
    expect(lightMen.background).not.toBe(darkMen.background);
    expect(lightMen.text).not.toBe(darkMen.text);

    const lightPending = getStatusBadgeTone("PENDING", false);
    const darkPending = getStatusBadgeTone("PENDING", true);
    expect(lightPending.background).not.toBe(darkPending.background);
  });

  it("renders AvatarBadge initials, MetricTile, SectionHeader, EmptyState with icon, and ErrorBanner with a single Retry button", async () => {
    const onRetry = jest.fn();
    const { getByText, getAllByText } = await render(
      <I18nextProvider i18n={i18n}>
        <PaperProvider theme={darkTheme}>
          <AvatarBadge name="Rashad Aliyev" testID="avatar-rashad" />
          <MetricTile icon="calendar-clock" label="Pending" value="4" tone="warning" />
          <SectionHeader
            title="Operating Hours"
            subtitle="Sabail · Baku"
            action={<Text>Edit</Text>}
          />
          <EmptyState icon="scissors-cutting" title="No appointments" />
          <ErrorBanner message="Network timeout" onRetry={onRetry} />
          <SalonCard salon={sampleSalon} onPress={jest.fn()} onToggleFavorite={jest.fn()} />
          <ServiceRow service={sampleService} selected onToggle={jest.fn()} />
          <StatusChip status="PENDING" domain="appointment" />
          <GenderBadge value="WOMEN" />
          <VoucherCard appointment={sampleAppt} />
        </PaperProvider>
      </I18nextProvider>,
    );

    expect(getByText("RA")).toBeTruthy();
    expect(getByText("Operating Hours")).toBeTruthy();
    expect(getByText("Sabail · Baku")).toBeTruthy();
    expect(getByText("4")).toBeTruthy();
    expect(getByText("BML-1003")).toBeTruthy();

    const retryButtons = getAllByText("Retry");
    expect(retryButtons).toHaveLength(1);
    await fireEvent.press(retryButtons[0]);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("resolves local bundled salon imagery, external URLs, and null URIs cleanly", () => {
    expect(LOGIN_EDITORIAL_IMAGE).toBeTruthy();
    expect(resolveImageSource("local://nizami-barber")).toBeTruthy();
    expect(resolveImageSource("https://example.com/studio.jpg")).toEqual({
      uri: "https://example.com/studio.jpg",
    });
    expect(resolveImageSource(null)).toBeUndefined();
    expect(resolveImageSource("  ")).toBeUndefined();
  });
});
