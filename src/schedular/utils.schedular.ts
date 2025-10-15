import { Injectable } from '@nestjs/common';
import { ScheduleDayEnum } from 'src/common/enums/scheduleDay.enum';

@Injectable()
export class SchedulerUtils {
    getDayNumberFromEnum = (day: ScheduleDayEnum): number => {
        switch (day) {
            case ScheduleDayEnum.SUNDAY:
                return 0;
            case ScheduleDayEnum.MONDAY:
                return 1;
            case ScheduleDayEnum.TUESDAY:
                return 2;
            case ScheduleDayEnum.WEDNESDAY:
                return 3;
            case ScheduleDayEnum.THURSDAY:
                return 4;
            case ScheduleDayEnum.FRIDAY:
                return 5;
            case ScheduleDayEnum.SATURDAY:
                return 6;
        }
    };

    getInfoFromSchedule(postingSchedule) {
        const postingScheduleDayNumbers: number[] = [];
        const postingScheduleTimesObject: { [key: number]: string[] } = {};

        postingSchedule.forEach((item) => {
            const dayNumber = this.getDayNumberFromEnum(
                item.day as ScheduleDayEnum,
            );
            postingScheduleDayNumbers.push(dayNumber);
            postingScheduleTimesObject[dayNumber] = item.times;
        });

        return { postingScheduleDayNumbers, postingScheduleTimesObject };
    }

    getOneMonthLater(date) {
        const newDate = new Date(date);
        newDate.setMonth(newDate.getUTCMonth() + 1);
        return newDate;
    }

    getStartOfToday(): Date {
        const now = new Date();
        return new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
        );
    }

    get1MonthStartAndEndDate(baseDate = new Date()) {
        const start = new Date(baseDate);
        start.setHours(0, 0, 0, 0); // Beginning of today

        const end = new Date(start);
        end.setMonth(end.getMonth() + 1); // Add 1 month
        end.setDate(end.getDate() - 1); // Go back one day
        end.setHours(23, 59, 59, 999); // End of day

        return { startDate: start, endDate: end };
    }

    getWeekdaysInRange(startDate, endDate, targetDayNumbers) {
        const weekdays = [];
        const current = new Date(startDate);

        while (current <= endDate) {
            if (targetDayNumbers.includes(current.getDay())) {
                weekdays.push(new Date(current).setHours(0, 0, 0, 0));
            }
            current.setDate(current.getUTCDate() + 1);
        }
        return weekdays;
    }

    getDayNumber(date: string | Date) {
        const dayNumber = new Date(date).getUTCDay();
        return dayNumber;
    }

    isWithinFirstWeek(
        targetDate: string | Date,
        startDate: string | Date,
        endDate: string | Date,
    ) {
        const target = new Date(targetDate);
        const start = new Date(startDate);
        const end = new Date(endDate);

        //console.log(`target date :`, target.getDate());

        // Strip time from all dates
        target.setHours(0, 0, 0, 0);
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        // Calculate the end of the first 7-day period
        const firstWeekEnd = new Date(start);
        firstWeekEnd.setDate(start.getUTCDate() + 7); // 7-day window
        if (firstWeekEnd > end) {
            firstWeekEnd.setTime(end.getTime()); // Clamp to actual end date
        }

        return target >= start && target <= firstWeekEnd;
    }

    isToday(dateInput: string | Date) {
        const inputDate = new Date(dateInput);
        const today = new Date();

        return (
            inputDate.getDate() === today.getDate() &&
            inputDate.getMonth() === today.getMonth() &&
            inputDate.getFullYear() === today.getFullYear()
        );
    }

    filterPastTimes(dateString: string | Date, timeArray: string[]) {
        const now = new Date();

        return timeArray.filter((timeStr) => {
            const [hours, minutes] = timeStr.split(':').map(Number);

            // Combine the base date with this time
            const combinedDateTime = new Date(dateString);
            combinedDateTime.setHours(hours, minutes, 0, 0);

            return combinedDateTime > now;
        });
    }

    createDateTimesFromTimeArray(
        baseDateString: string | Date,
        timeArray: string[],
    ) {
        return timeArray.map((timeStr) => {
            const [hours, minutes] = timeStr.split(':').map(Number);

            const date = new Date(baseDateString);
            date.setUTCHours(hours, minutes, 0, 0); // Use setUTCHours to respect 'Z' (UTC)

            return date;
        });
    }

    getNextTitleGenerationDateAfterOnboard(
        dateStr: string | Date,
        targetDay: number,
        timeStr: string,
    ) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const inputDate = new Date(dateStr);

        // Start from the next day
        const nextDate = new Date(inputDate);
        nextDate.setUTCDate(inputDate.getUTCDate() + 1);

        while (nextDate.getUTCDay() !== targetDay) {
            nextDate.setUTCDate(nextDate.getUTCDate() + 1);
        }

        nextDate.setUTCHours(hours, minutes, 0, 0); // Set time and reset seconds and milliseconds
        nextDate.setMonth(nextDate.getMonth() - 1); // subtract 1 month

        return nextDate;
    }

    getUtcDayAndTime(dateInput: string | Date) {
        const date = new Date(dateInput);

        const dayNumber = date.getUTCDay(); // 0 (Sunday) to 6 (Saturday)
        const hours = String(date.getUTCHours()).padStart(2, '0');
        const minutes = String(date.getUTCMinutes()).padStart(2, '0');
        const time = `${hours}:${minutes}`;

        return { dayNumber, time };
    }

    getNextOccurrence(
        schedule: { day: string; times: string[] }[],
        currentDay: number,
        currentTime: string,
    ) {
        for (let offset = 0; offset <= 7; offset++) {
            const nextDay = (currentDay + offset) % 7;

            const entry = schedule.find(
                (item) =>
                    this.getDayNumberFromEnum(item.day as ScheduleDayEnum) ===
                    nextDay,
            );
            if (!entry) continue;

            const times = entry.times;

            // If same day, filter to next times
            if (offset === 0) {
                const nextTime = times.find((t) => t > currentTime);
                if (nextTime) return { day: nextDay, time: nextTime };
            } else {
                // For future days, return the first time
                if (times.length > 0) return { day: nextDay, time: times[0] };
            }
        }

        return null; // no occurrence found
    }
}
