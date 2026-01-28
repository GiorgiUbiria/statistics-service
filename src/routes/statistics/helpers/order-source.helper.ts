import { I18nContext } from 'nestjs-i18n';

export class OrderSourceHelper {
  static mapOrderSource(orderAddedBy: number | null): string | null {
    switch (orderAddedBy) {
      case 1:
        return 'website';
      case 2:
        return 'mobile';
      case 3:
        return 'pos';
      case 4:
        return 'digital_menu';
      case 5:
        return 'mishloha';
      case 7:
        return 'wolt';
      default:
        return null;
    }
  }

  static getDisplayName(source: string, i18n?: I18nContext): string {
    if (i18n) {
      return i18n.t(`statistics.order_sources.${source}`, {
        defaultValue: source,
      });
    }

    switch (source) {
      case 'website':
        return 'Website';
      case 'mobile':
        return 'Mobile apps';
      case 'pos':
        return 'POS';
      case 'digital_menu':
        return 'Digital menu';
      case 'mishloha':
        return 'Mishloha';
      case 'wolt':
        return 'Wolt';
      default:
        return source;
    }
  }

  static getValidSources(): string[] {
    return ['website', 'mobile', 'pos', 'digital_menu', 'mishloha', 'wolt'];
  }
}
