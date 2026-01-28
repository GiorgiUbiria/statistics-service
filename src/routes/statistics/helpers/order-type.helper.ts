import { I18nContext } from 'nestjs-i18n';

export class OrderTypeHelper {
  static mapOrderType(
    orderDeliveryOption: string | null,
    orderIsDelivery: boolean | null,
    orderTableId: number | null
  ): 'table' | 'pickup' | 'delivery' {
    const option = orderDeliveryOption?.toLowerCase().trim() ?? '';

    if (orderTableId && orderTableId > 0) {
      return 'table';
    }
    if (option === 'table') {
      return 'table';
    }

    if (orderIsDelivery === true) {
      return 'delivery';
    }
    if (option === 'delivery') {
      return 'delivery';
    }

    return 'pickup';
  }

  static getDisplayName(orderType: 'table' | 'pickup' | 'delivery', i18n?: I18nContext): string {
    if (i18n) {
      return i18n.t(`statistics.order_types.${orderType}`, {
        defaultValue: orderType,
      });
    }

    switch (orderType) {
      case 'table':
        return 'Table orders';
      case 'pickup':
        return 'Pickup orders';
      case 'delivery':
        return 'Delivery orders';
    }
  }
}
