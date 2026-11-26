import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { wardrobeApi } from "../services/apiClient";
import type { ItemInput } from "../types/api";

export function useWardrobe(userId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["wardrobe", userId] as const;
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const items = useQuery({ queryKey, queryFn: wardrobeApi.list });
  const save = useMutation({
    mutationFn: ({ id, item }: { id?: string; item: ItemInput }) =>
      id ? wardrobeApi.update(id, item) : wardrobeApi.create(item),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: wardrobeApi.remove, onSuccess: refresh });
  return { items, save, remove };
}
