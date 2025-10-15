import {
    BadRequestException,
    HttpException,
    NotFoundException,
} from '@nestjs/common';
import { randomBytes, scrypt as _scrypt } from 'crypto';
import mongoose from 'mongoose';
import { promisify } from 'util';
import { SortOrder } from '../enums/sortOrder.enum';
import { ScheduleDayEnum } from '../enums/scheduleDay.enum';
import { addDays, setHours, setMinutes, nextDay } from 'date-fns';
import { UserDocument } from 'src/users/user.schema';

const scrypt = promisify(_scrypt);

export const Helpers = {
    sendSuccessPaginationMessage: (msg, data, response) => {
        let response_to_send = {
            msg: '',
            data: {},
            page: {},
        };

        data = data.toJSON();

        response_to_send.msg = msg;

        response_to_send.page = data.meta;

        response_to_send.data = data.data;

        response.ok(response_to_send);
    },

    sendSuccessMessage: (msg, data, response, extraParams: any = {}) => {
        const { docs, ...rest } = data ?? {};
        const code = response.statusCode;
        const response_to_send =
            docs !== undefined
                ? {
                      message: msg ?? 'Success',
                      data: docs,
                      page: { ...rest, total: rest.totalDocs },
                      ...extraParams,
                  }
                : {
                      message: msg ?? 'Success',
                      data: data,
                      ...extraParams,
                  };
        response.status(code).send(response_to_send);
    },

    sendErrorMessage: (
        msg: string,
        data: any,
        response: HttpException['response'],
        code = 400,
        extra: Object = {},
    ) => {
        const response_to_send = {
            message: msg,
            data,
            ...extra,
        };

        // console.log(`code`, code);

        response.status(code).send(response_to_send);
    },

    generateUUID: () => {
        let d = new Date().getTime();

        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
            /[xy]/g,
            function (c) {
                let r = (d + Math.random() * 16) % 16 | 0;
                d = Math.floor(d / 16);
                return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
            },
        );
    },

    replaceAll: (str, find, replace) => {
        return str.replace(new RegExp(find, 'g'), replace);
    },

    async httpReqHandler(response: Response, successMessage: string, fn: any) {
        try {
            const data = await fn();
            if (data?.extraParams) {
                Helpers.sendSuccessMessage(
                    successMessage,
                    data.data,
                    response,
                    data.extraParams,
                );
            } else {
                Helpers.sendSuccessMessage(successMessage, data, response);
            }
        } catch (error) {
            console.log(`error`, error);
            Helpers.sendErrorMessage(
                error?.message ??
                    'An unexpected error occurred on the server. Please try again later.',
                error?.response?.data ?? {},
                response,
                error?.response?.statusCode ?? 400,
            );
        }
    },

    async hashPassword(unHashedPassword: string): Promise<string> {
        const salt = randomBytes(8).toString('hex');
        const hash = (await scrypt(unHashedPassword, salt, 32)) as Buffer;
        const hashedPassword = `${salt}.${hash.toString('hex')}`;
        return hashedPassword;
    },
    async verifyPassword(
        storedHashedPassword: string,
        inputPassword: string,
    ): Promise<boolean> {
        const [salt, storedHash] = storedHashedPassword.split('.');

        // Rehash the input password using the same salt
        const hash = (await scrypt(inputPassword, salt, 32)) as Buffer;

        // Compare the result with the stored hash
        return hash.toString('hex') === storedHash;
    },

    toFixedWithoutRounding(value: number, decimals = 2) {
        const [integerPart, decimalPart = ''] = value.toString().split('.');
        return `${integerPart}.${decimalPart.slice(0, decimals).padEnd(decimals, '0')}`;
    },

    // Encode cursor using Base64
    encodeStringBase64(data: string): string {
        return Buffer.from(data).toString('base64');
    },

    // Decode cursor using Base64
    decodeStringBase64(encodedData: string): string {
        return Buffer.from(encodedData, 'base64').toString('utf-8');
    },

    // set cursor in filters
    setNextCursorFilters(
        keyName: string,
        keyType: 'date' | 'number' | 'string',
        nextCursor: string,
        filters: any,
        sortOrder: SortOrder,
    ) {
        const nextCursorDecodedData = Helpers.decodeStringBase64(nextCursor);
        const nextCursorItems = nextCursorDecodedData.split('_');
        if (nextCursorItems.length == 2) {
            const [lastRecordId, lastRecordFieldData] = nextCursorItems;
            const lastRecordFieldDataUpdated =
                keyType === 'date'
                    ? new Date(lastRecordFieldData)
                    : keyType === 'number'
                      ? Number(lastRecordFieldData)
                      : lastRecordFieldData;
            if (lastRecordId && lastRecordFieldData) {
                filters.$or = [
                    {
                        [keyName]:
                            sortOrder == SortOrder.DESCENDING
                                ? { $lt: lastRecordFieldDataUpdated }
                                : { $gt: lastRecordFieldDataUpdated },
                    },
                    {
                        [keyName]: lastRecordFieldDataUpdated,
                        _id: { $lt: new mongoose.Types.ObjectId(lastRecordId) },
                    },
                ];
            }
        } else if (nextCursorItems.length == 1) {
            filters.$or = [
                {
                    _id: {
                        $lt: new mongoose.Types.ObjectId(nextCursorItems[0]),
                    },
                },
            ];
        }
    },

    // get next cursor filters
    getNextCursor(
        data: any,
        limit: number,
        keyName: string,
        keyType: 'date' | 'number' | 'string',
    ) {
        let newNextCursor = null;

        const lastRecord =
            data && data.length >= limit ? data[data.length - 1] : null;
        if (lastRecord) {
            const lastRecordField =
                keyType == 'date'
                    ? lastRecord[keyName]?.toISOString()
                    : lastRecord[keyName];
            if (lastRecordField) {
                newNextCursor = `${lastRecord._id}_${lastRecordField}`;
                newNextCursor = Helpers.encodeStringBase64(newNextCursor);
            } else {
                newNextCursor = `${lastRecord._id}`;
                newNextCursor = Helpers.encodeStringBase64(newNextCursor);
            }
        }

        return newNextCursor;
    },

    generateUserName(fullName: string): string {
        const firstName = fullName.split(' ')[0].toLowerCase();
        const randomDigits = Math.floor(1000 + Math.random() * 9000);
        const generatedUserName = `${firstName}_${randomDigits}`;
        return generatedUserName;
    },

    generateReferralCode(): string {
        return randomBytes(3).toString('hex').toUpperCase();
    },

    convertToSeconds(timeString: string): number {
        const unit = timeString.slice(-1); // Get the last character (s, m, h, d)
        const value = parseInt(timeString, 10); // Extract the numeric part

        if (isNaN(value)) {
            throw new Error('Invalid time format');
        }

        switch (unit) {
            case 's':
                return value; // Seconds
            case 'm':
                return value * 60; // Minutes to seconds
            case 'h':
                return value * 3600; // Hours to seconds
            case 'd':
                return value * 86400; // Days to seconds
            default:
                throw new Error('Unsupported time unit');
        }
    },

    generateKeywords(
        brandName: string,
        industry: string,
        extraText: string,
    ): string[] {
        console.log('static keywords applying=====>');

        const STOP_WORDS = new Set([
            'the',
            'and',
            'or',
            'for',
            'of',
            'in',
            'at',
            'with',
            'by',
            'all',
            'on',
            'to',
            'a',
            'an',
            'are',
            'is',
            'as',
            'we',
            'our',
            'you',
            'your',
            'this',
            'that',
            'these',
            'those',
            'it',
            'be',
            'from',
            'can',
            'have',
            'has',
            'will',
            'was',
        ]);

        // Combine and clean all text
        const raw = `${brandName} ${industry} ${extraText}`.toLowerCase();

        let words = raw
            .split(/\s+/)
            .map((word) => word.trim().replace(/[^\w\s]/gi, ''))
            .filter((word) => Boolean(word) && !STOP_WORDS.has(word));

        // Remove duplicates
        words = Array.from(new Set(words));

        const brandIndustryRaw = `${brandName} ${industry}`.toLowerCase();
        const priorityWords = words.filter((w) => brandIndustryRaw.includes(w));
        const descriptionWords = words.filter(
            (w) => !brandIndustryRaw.includes(w),
        );

        return [...priorityWords, ...descriptionWords];
    },

    getNextScheduledDate(day: ScheduleDayEnum, time: string): Date {
        const [hour, minute] = time.split(':').map(Number);

        const dayMap = {
            SUNDAY: 0,
            MONDAY: 1,
            TUESDAY: 2,
            WEDNESDAY: 3,
            THURSDAY: 4,
            FRIDAY: 5,
            SATURDAY: 6,
        };

        const targetDay = dayMap[day.toUpperCase()];
        const now = new Date();

        let next =
            now.getDay() === targetDay
                ? setHours(setMinutes(now, minute), hour)
                : nextDay(now, targetDay);

        if (next <= now) {
            next = addDays(next, 7);
        }

        return setHours(setMinutes(next, minute), hour);
    },

    getScheduledDateByOffset(
        day: ScheduleDayEnum,
        time: string,
        offset: number,
        fromDate: Date = new Date(),
    ): Date {
        const [hour, minute] = time.split(':').map(Number);

        // Get the first upcoming day/time based on a custom starting point
        const baseDate = Helpers.getNextScheduledDateFrom(day, time, fromDate);

        // Add offset in weeks
        const scheduledDate = addDays(baseDate, offset * 7);

        return setHours(setMinutes(scheduledDate, minute), hour);
    },
    getNextScheduledDateFrom(
        day: ScheduleDayEnum,
        time: string,
        fromDate: Date,
    ): Date {
        const daysMap = {
            SUNDAY: 0,
            MONDAY: 1,
            TUESDAY: 2,
            WEDNESDAY: 3,
            THURSDAY: 4,
            FRIDAY: 5,
            SATURDAY: 6,
        };

        const targetDay = daysMap[day.toLocaleUpperCase()];
        const [hour, minute] = time.split(':').map(Number);

        const currentDay = fromDate.getDay();
        const currentDate = new Date(fromDate);
        const diff = (targetDay + 7 - currentDay) % 7;

        const result = new Date(currentDate);
        result.setDate(currentDate.getDate() + diff);
        result.setHours(hour, minute, 0, 0);

        // If the result is still in the past for today, go to next week's same day
        if (result <= currentDate) {
            result.setDate(result.getDate() + 7);
        }

        return result;
    },
    calculateKeywordScore(
        volume: number,
        baseVolume: number,
        kd: number,
        volWeight = 0.6,
        diffWeight = 0.4,
    ): number {
        //normalize inputs
        const v = Number.isFinite(volume) ? Math.max(0, volume) : 0;
        const b =
            Number.isFinite(baseVolume) && baseVolume > 0 ? baseVolume : 1; // guard
        const kdClamped = Number.isFinite(kd)
            ? Math.min(100, Math.max(0, kd))
            : 0;

        const volumeRatio = v / b; // 1 for top volume
        const difficultyScore = (100 - kdClamped) / 100; //0..1, higher is better

        // raw score is weighted sum; not bound to 0...1 because of weights but scale later
        const raw = volumeRatio * volWeight + difficultyScore * diffWeight;
        return raw;
    },

    generateStaticKeywords(
        brandName: string,
        industry: string,
        description: string,
    ) {
        const staticKeywords = Helpers.generateKeywords(
            brandName ?? '',
            industry ?? '',
            description,
        );

        return staticKeywords.map((word) => ({
            keyword: word,
            avg_search_volume: 1000,
            keyword_difficulty: 20,
        }));
    },

    checkUserPayment(user: UserDocument) {
        console.log(user, 'user ');
        if (!user.subscription.isSubscriptionActive)
            throw new BadRequestException('Subscription failed');
    },
    // getScheduledDateByOffset(
    //     day: ScheduleDayEnum, // The target day of the week (e.g., MONDAY)
    //     time: string, // The time string in "HH:mm" format (e.g., "10:30")
    //     offset: number, // Number of weeks to offset into the future (0 = this week, 1 = next week, etc.)
    // ): Date {
    //     // Parse the hour and minute from the time string
    //     const [hour, minute] = time.split(':').map(Number);

    //     // Get the base date based on the day and time
    //     // - If offset is 0: get the next occurrence of the target day and time from today
    //     // - If offset > 0: calculate the date of the same day/time 'offset' weeks in the future
    //     let baseDate =
    //         offset === 0
    //             ? Helpers.getNextScheduledDate(day, time)
    //             : addDays(Helpers.getNextScheduledDate(day, time), offset * 7);

    //     // Set the exact hour and minute on the baseDate and return it
    //     return setHours(setMinutes(baseDate, minute), hour);
    // },
    mapCategory(cat: any) {
        return {
            id: cat.id,
            name: cat.name,
            slug: cat.slug || '',
            description: cat.description || '', // fallback in case description is missing
        };
    },
};
