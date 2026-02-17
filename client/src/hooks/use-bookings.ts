import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { apiRequest } from "@/lib/queryClient";

export function useBookings() {
  return useQuery({
    queryKey: [api.bookings.list.path],
    queryFn: async () => {
      const res = await fetch(api.bookings.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bookings");
      return res.json();
    },
  });
}

export function useAvailability(date: string | null) {
  return useQuery({
    queryKey: [api.bookings.availability.path, date],
    queryFn: async () => {
      if (!date) return [];
      const url = new URL(api.bookings.availability.path, window.location.origin);
      url.searchParams.append("date", date);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch availability");
      return res.json();
    },
    enabled: !!date,
  });
}

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, timeSlot }: { date: string; timeSlot: string }) => {
      const res = await apiRequest("POST", api.bookings.create.path, { date, timeSlot });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.bookings.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.bookings.availability.path] });
    },
  });
}
