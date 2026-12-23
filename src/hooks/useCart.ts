import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '../api';
import { paymentProvider } from '../lib/payment';
import { queryKeys } from '../lib/queryKeys';
import type { Cart, ItemType } from '../types';
import { useAuth } from './useAuth';

const EMPTY: Cart['items'] = [];

/** Səbət serverdə saxlanılır — react-query keşi səbət sayının tək mənbəyidir. */
export function useCart() {
  const { isAuthenticated } = useAuth();
  const client = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.cart,
    queryFn: cartApi.get,
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const setCart = (cart: Cart) => client.setQueryData(queryKeys.cart, cart);

  const add = useMutation({
    mutationFn: ({ itemType, itemId }: { itemType: ItemType; itemId: string }) =>
      cartApi.addItem(itemType, itemId),
    onSuccess: setCart,
  });

  const remove = useMutation({
    mutationFn: (cartItemId: string) => cartApi.removeItem(cartItemId),
    onSuccess: setCart,
  });

  const checkout = useMutation({
    mutationFn: () => paymentProvider.checkout(),
    onSuccess: () => {
      // Backend checkout-dan sonra səbəti boşaldır; alınmış məhsulların statusu dəyişir.
      client.setQueryData<Cart | undefined>(queryKeys.cart, current =>
        current ? { ...current, items: [], total: 0 } : current,
      );
      client.invalidateQueries({ queryKey: queryKeys.orders });
      client.invalidateQueries({ queryKey: queryKeys.resourcesAll });
      client.invalidateQueries({ queryKey: queryKeys.examsAll });
      client.invalidateQueries({ queryKey: queryKeys.trainings });
      client.invalidateQueries({ queryKey: queryKeys.myCertificates });
    },
  });

  const items = isAuthenticated ? query.data?.items ?? EMPTY : EMPTY;

  return {
    query,
    items,
    count: items.length,
    total: isAuthenticated ? query.data?.total ?? 0 : 0,
    add,
    remove,
    checkout,
  };
}
