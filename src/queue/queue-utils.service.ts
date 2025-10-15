import { BadRequestException, Injectable } from '@nestjs/common';
import { DefaultJobOptions } from 'bullmq';
import { QueueService } from './queue.service';
import { JOB_NAMES, QUEUE_NAMES } from './constants/queue.constants';

interface AddJobOptions<T = any> {
    queueName: QUEUE_NAMES;
    jobName: JOB_NAMES;
    data: T;
    options?: DefaultJobOptions;
}

export enum priorities {
    highest = 1,
    veryHigh = 2,
    high = 3,
    aboveMedium = 4,
    medium = 5,
    belowMedium = 6,
    low = 7,
    veryLow = 8,
    lowest = 9,
}

@Injectable()
export class QueueUtil {
    constructor(private readonly queueService: QueueService) {}

    async addJob<T = any>({
        queueName,
        jobName,
        data,
        options = {},
    }: AddJobOptions<T>) {
        const queues = this.queueService.queues;

        const queue = queues[queueName];

        if (!queue) {
            throw new BadRequestException(
                `Queue with name "${queueName}" not found.`,
            );
        }

        const defaultJobOptions: DefaultJobOptions = {
            priority: 3,
            removeOnComplete: true,
            removeOnFail: true,
            attempts: 3,
            backoff: {
                type: 'exponential',
                delay: 1000,
            },
        };

        return await queue.add(jobName, data, {
            ...defaultJobOptions,
            ...options,
        });
    }
}
