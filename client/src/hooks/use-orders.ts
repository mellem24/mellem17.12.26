import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

export function useOrders(role?: 'buyer' | 'supplier' | 'admin') {
  return useQuery({
    queryKey: [api.orders.list.path, role],
    queryFn: async () => {
      const url = new URL(api.orders.list.path, window.location.origin);
      if (role) url.searchParams.append("role", role);
      
      const res = await fetch(url.toString(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      return api.orders.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: z.infer<typeof api.orders.create.input>) => {
      const res = await fetch(api.orders.create.path, {
        method: api.orders.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create order");
      return api.orders.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const url = buildUrl(api.orders.updateStatus.path, { id });
      const res = await fetch(url, {
        method: api.orders.updateStatus.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update order status");
      return api.orders.updateStatus.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
    },
  });
}

export function useApproveDesign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.orders.approveDesign.path, { id });
      const res = await fetch(url, {
        method: api.orders.approveDesign.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to approve design");
      return api.orders.approveDesign.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
    },
  });
}

export function useAddOrderMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ orderId, content, attachments }: { orderId: number; content: string; attachments?: string[] }) => {
      const url = buildUrl(api.orders.addMessage.path, { id: orderId });
      const res = await fetch(url, {
        method: api.orders.addMessage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, attachments }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to add message");
      return api.orders.addMessage.responses[201].parse(await res.json());
    },
    onSuccess: (_, { orderId }) => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
    },
  });
}
