import React from "react";
import { GenderBadge } from "@/components/GenderBadge";
import { VoucherCard } from "@/components/VoucherCard";
import { SalonMapView } from "@/components/SalonMapView";
import type { Appointment, Salon } from "@/types/models";
import { renderWithProviders } from "../test-utils";

const sampleAppointment: Appointment = {
  id: 3,
  customer_id: 1,
  salon_id: 1,
  salon_name: "Nizami Gentleman's Club",
  salon_address: "42 Nizami Street, Sabail",
  staff_id: 1,
  staff_name: "Rashad Aliyev",
  confirmation_code: "BML-1003",
  start_datetime: new Date(Date.now() + 86400000).toISOString(),
  end_datetime: new Date(Date.now() + 86400000 + 3600000).toISOString(),
  status: "PENDING",
  any_staff_requested: true,
  total_duration_minutes: 60,
  estimated_total_price: "43.00",
  customer_note: "Gift booking",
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
      price_at_booking: "25.00",
      duration_at_booking: 30,
    },
    {
      id: 2,
      appointment_id: 3,
      service_id: 2,
      service_name: "Royal Hot Towel Beard Trim",
      price_at_booking: "18.00",
      duration_at_booking: 30,
    },
  ],
  payment: {
    id: 3,
    appointment_id: 3,
    amount: "43.00",
    method: null,
    status: "UNPAID",
    paid_at: null,
  },
};

describe("Shared MD3 Components", () => {
  it("renders distinct GenderBadge pills for MEN, WOMEN, UNISEX, ALL", async () => {
    const { getByText } = await renderWithProviders(
      <>
        <GenderBadge value="MEN" />
        <GenderBadge value="WOMEN" />
        <GenderBadge value="UNISEX" />
        <GenderBadge value="ALL" />
      </>,
    );

    expect(getByText("Men")).toBeTruthy();
    expect(getByText("Women")).toBeTruthy();
    expect(getByText("Unisex")).toBeTruthy();
    expect(getByText("All")).toBeTruthy();
  });

  it("renders VoucherCard with confirmation_code, PENDING status, UNPAID badge, and zero card inputs", async () => {
    const { getByText, queryByPlaceholderText } = await renderWithProviders(
      <VoucherCard appointment={sampleAppointment} />,
    );

    expect(getByText("BML-1003")).toBeTruthy();
    expect(getByText("Pending Confirmation")).toBeTruthy();
    expect(getByText("Signature Fade & Style")).toBeTruthy();
    expect(getByText("Royal Hot Towel Beard Trim")).toBeTruthy();
    expect(getByText("43.00 ₼")).toBeTruthy();
    expect(getByText("Unpaid (Pay at Salon)")).toBeTruthy();
    expect(queryByPlaceholderText(/card|cvv|iban/i)).toBeNull();
  });

  it("renders SalonMapView with markers for salons having GPS coordinates", async () => {
    const salons: Salon[] = [
      {
        id: 1,
        owner_id: 3,
        reviewed_by: 4,
        name: "Nizami Gentleman's Club",
        description: null,
        gender_type: "MEN",
        address: "42 Nizami Street",
        city: "Baku",
        latitude: 40.3777,
        longitude: 49.8519,
        phone: "+99412",
        email: "a@b.az",
        tax_id: "123",
        registration_certificate_url: null,
        cover_photo_url: null,
        status: "APPROVED",
        admin_note: null,
        reviewed_at: null,
        avg_rating: 4.9,
        created_at: "",
      },
    ];

    const { getByTestId, getByText } = await renderWithProviders(
      <SalonMapView salons={salons} onSelectSalon={jest.fn()} />,
    );

    expect(getByTestId("mock-map-view")).toBeTruthy();
    expect(getByText("Nizami Gentleman's Club")).toBeTruthy();
  });
});
