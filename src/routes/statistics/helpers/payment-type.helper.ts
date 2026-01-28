import { I18nContext } from 'nestjs-i18n';

export class PaymentTypeHelper {
  static normalizePaymentType(paymentType: string | null): string {
    if (!paymentType) {
      return 'unknown';
    }

    const normalized = paymentType.toLowerCase().trim();

    if (normalized === 'cash') {
      return 'cash';
    }

    if (normalized === 'visa' || normalized === 'credit' || normalized === 'card') {
      return 'credit';
    }

    if (
      normalized === 'mishloha-credit' ||
      normalized === 'mishloha-online' ||
      normalized === 'mishloha'
    ) {
      return 'mishloha';
    }

    if (normalized === 'wolt-online' || normalized === 'wolt') {
      return 'wolt';
    }

    return normalized;
  }

  static getDisplayName(paymentType: string, i18n?: I18nContext): string {
    const normalized = this.normalizePaymentType(paymentType);

    if (i18n) {
      return i18n.t(`statistics.payment_types.${normalized}`, {
        defaultValue: normalized,
      });
    }

    switch (normalized) {
      case 'cash':
        return 'Cash';
      case 'credit':
        return 'Credit';
      case 'mishloha':
        return 'Mishloha';
      case 'wolt':
        return 'Wolt';
      default:
        return normalized;
    }
  }
}
