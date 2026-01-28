export class DateHelpers {
  static getLast30Days(): [Date, Date] {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 30);
    startDate.setHours(0, 0, 0, 0);

    return [startDate, endDate];
  }

  static getPrevious30Days(): [Date, Date] {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 31);
    endDate.setHours(23, 59, 59, 999);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 30);
    startDate.setHours(0, 0, 0, 0);

    return [startDate, endDate];
  }

  static normalizeDateRange(startDate: Date, endDate: Date): [Date, Date] {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    return [start, end];
  }

  static calculatePercentageRatio(current: number, previous: number): number {
    if (previous === 0) {
      return current === 0 ? 0 : 100;
    }
    return Math.round(((current - previous) / previous) * 100 * 10) / 10;
  }

  static getPreviousPeriod(startDate: Date, endDate: Date): [Date, Date] {
    const periodLength = endDate.getTime() - startDate.getTime();

    const previousEndDate = new Date(startDate);
    previousEndDate.setDate(previousEndDate.getDate() - 1);
    previousEndDate.setHours(23, 59, 59, 999);

    const previousStartDate = new Date(previousEndDate.getTime() - periodLength);
    previousStartDate.setHours(0, 0, 0, 0);

    return [previousStartDate, previousEndDate];
  }

  static roundToTwoDecimals(value: number): number {
    return Math.round(value * 100) / 100;
  }

  static formatLocalDateToISO(date: Date, isEndDate = false): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    if (isEndDate) {
      return `${year}-${month}-${day}T23:59:59.999Z`;
    } else {
      return `${year}-${month}-${day}T00:00:00.000Z`;
    }
  }
}
