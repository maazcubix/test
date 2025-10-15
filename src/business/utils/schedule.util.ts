import { ScheduleDayEnum } from 'src/common/enums/scheduleDay.enum';

export const ScheduleDayArray: ReadonlyArray<ScheduleDayEnum> = Object.freeze([
    ScheduleDayEnum.SUNDAY,
    ScheduleDayEnum.MONDAY,
    ScheduleDayEnum.TUESDAY,
    ScheduleDayEnum.WEDNESDAY,
    ScheduleDayEnum.THURSDAY,
    ScheduleDayEnum.FRIDAY,
    ScheduleDayEnum.SATURDAY,
]);

export const ScheduleTimeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const ValidateScheduleTime = (time: string): boolean => {
    return ScheduleTimeRegex.test(time);
};

export const HasUniqueTimesPerDay = (
    schedule: { day: string; times: string[] }[],
): boolean => {
    const days = schedule.map((entry) => entry.day);
    if (new Set(days).size !== days.length) {
        return false;
    }

    for (const entry of schedule) {
        const { times } = entry;
        if (new Set(times).size !== times?.length) {
            return false;
        }
    }
    return true;
};
