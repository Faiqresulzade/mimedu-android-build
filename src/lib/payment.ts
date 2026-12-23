import { ordersApi } from '../api';
import type { Order } from '../types';

/**
 * ⚠️ MAĞAZA SİYASƏTİ: Google Play və App Store rəqəmsal məzmunun (resurs, onlayn təlim, sınaq)
 * tətbiq daxilində satışı üçün IAP tələb edir. Real ödənişə keçəndə bu interfeysin
 * Play Billing / StoreKit implementasiyası yazılmalıdır — ekranlar dəyişməməlidir.
 */
export interface PaymentProvider {
  checkout(): Promise<Order>;
}

/**
 * Ödənişli məzmunun tətbiq daxilində satışı.
 * `false`: Play Billing yazılana qədər ödənişli məzmun tətbiqdə SATILMIR (Google Play Payments
 * siyasəti) — "Səbətə əlavə et" yalnız pulsuz məhsullarda görünür, checkout yalnız 0 ₼ səbəti
 * qəbul edir. Başqa yerdə alınmış məzmun (canAccess) tətbiqdə adi qaydada açılır.
 * Play Billing hazır olanda `true` edib `paymentProvider`-i onun implementasiyası ilə əvəz edin.
 */
export const IN_APP_PURCHASES_ENABLED = false;

/** Ödənişli məzmun üçün göstərilən neytral mətn (xarici ödənişə yönləndirmə YOXDUR — siyasət). */
export const PURCHASE_UNAVAILABLE_TEXT = 'Ödənişli məzmun hazırda tətbiqdə əldə edilə bilməz.';

/** Bu qiymətli məhsulu tətbiqdə səbətə atmaq/əldə etmək olarmı. */
export function canGetInApp(price: number): boolean {
  return IN_APP_PURCHASES_ENABLED || price <= 0;
}

/**
 * Satış söndürüləndə: yalnız pulsuz (0 ₼) sifarişlər — kart soruşulmur, sifariş dərhal tamamlanır.
 * Server ödənişli səbəti buradan onsuz da qəbul etmir (bank səhifəsi yalnız saytdadır).
 */
export class FreeOnlyProvider implements PaymentProvider {
  async checkout(): Promise<Order> {
    const { order } = await ordersApi.checkout({ acceptTerms: true });
    return order;
  }
}

export const paymentProvider: PaymentProvider = new FreeOnlyProvider();
