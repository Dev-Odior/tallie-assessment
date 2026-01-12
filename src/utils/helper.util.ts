class HelperUtil {
  public asyncForEach = async (array: Array<any>, callback) => {
    for (let index = 0; index < array.length; index++) {
      await callback(array[index], index, array);
    }
  };

  public timeToSeconds(time: string) {
    const [h, m, s = 0] = time.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  }

  public timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  public toStartOfDay(dateInput: string | Date): string {
    const date = new Date(dateInput);
    const utcDate = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
    return utcDate.toISOString();
  }
}

export default new HelperUtil();
