export class TimePeriodHelper {
  static getPeriodType(startDate: Date, endDate: Date): 'hour' | 'day' | 'month' | 'year' {
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays <= 1) {
      return 'hour';
    } else if (diffDays <= 31) {
      return 'day';
    } else if (diffDays <= 365) {
      return 'month';
    } else {
      return 'year';
    }
  }

  static getDateFormatSql(
    tableAlias: string,
    periodType: 'hour' | 'day' | 'month' | 'year'
  ): string {
    const dateField = `${tableAlias}.${tableAlias === 'p' ? 'payment_time' : 'order_time'}`;
    switch (periodType) {
      case 'hour':
        return `DATE_FORMAT(${dateField}, '%Y-%m-%d %H:00:00')`;
      case 'day':
        return `DATE_FORMAT(${dateField}, '%Y-%m-%d')`;
      case 'month':
        return `DATE_FORMAT(${dateField}, '%Y-%m')`;
      case 'year':
        return `DATE_FORMAT(${dateField}, '%Y')`;
    }
  }

  static formatLabel(dateString: string, periodType: 'hour' | 'day' | 'month' | 'year'): string {
    let date: Date;
    if (periodType === 'year') {
      date = new Date(`${dateString}-01-01`);
    } else if (periodType === 'month') {
      date = new Date(`${dateString}-01`);
    } else if (periodType === 'hour') {
      date = new Date(dateString.replace(' ', 'T'));
    } else {
      date = new Date(dateString);
    }

    switch (periodType) {
      case 'hour': {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hour = String(date.getHours()).padStart(2, '0');
        return `${month}.${day} ${hour}`;
      }
      case 'day': {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${month}.${day}`;
      }
      case 'month':
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      case 'year':
        return date.getFullYear().toString();
    }
  }

  static generateLabels(
    startDate: Date,
    endDate: Date,
    periodType: 'hour' | 'day' | 'month' | 'year'
  ): string[] {
    const labels: string[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      let dateString: string;
      switch (periodType) {
        case 'hour': {
          const year = current.getFullYear();
          const month = String(current.getMonth() + 1).padStart(2, '0');
          const day = String(current.getDate()).padStart(2, '0');
          const hour = String(current.getHours()).padStart(2, '0');
          dateString = `${year}-${month}-${day} ${hour}:00:00`;
          break;
        }
        case 'day': {
          const year = current.getFullYear();
          const month = String(current.getMonth() + 1).padStart(2, '0');
          const day = String(current.getDate()).padStart(2, '0');
          dateString = `${year}-${month}-${day}`;
          break;
        }
        case 'month': {
          const year = current.getFullYear();
          const month = String(current.getMonth() + 1).padStart(2, '0');
          dateString = `${year}-${month}`;
          break;
        }
        case 'year': {
          dateString = current.getFullYear().toString();
          break;
        }
      }
      labels.push(this.formatLabel(dateString, periodType));

      switch (periodType) {
        case 'hour':
          current.setHours(current.getHours() + 1);
          break;
        case 'day':
          current.setDate(current.getDate() + 1);
          break;
        case 'month':
          current.setMonth(current.getMonth() + 1);
          break;
        case 'year':
          current.setFullYear(current.getFullYear() + 1);
          break;
      }
    }

    return labels;
  }
}
