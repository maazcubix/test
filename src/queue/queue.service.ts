import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue, QueueEvents } from 'bullmq';
import { QUEUE_NAMES } from './constants/queue.constants';

@Injectable()
export class QueueService {
    private readonly generateBlogImagesEvents: QueueEvents;
    private readonly transformBlogContentEvents: QueueEvents;

    constructor(
        @InjectQueue(QUEUE_NAMES.TITLE_GENERATION_QUEUE)
        private readonly titleGenerationQueue: Queue,

        @InjectQueue(QUEUE_NAMES.BLOG_GENERATION_QUEUE)
        private readonly blogGenerationQueue: Queue,

        @InjectQueue(QUEUE_NAMES.PUBLISH_BLOG_QUEUE)
        private readonly publishBlogQueue: Queue,

        @InjectQueue(QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE)
        private readonly generateBlogImagesQueue: Queue,

        @InjectQueue(QUEUE_NAMES.TRANSFORM_BLOG_CONTENT_QUEUE)
        private readonly transformBlogContentQueue: Queue,
    ) {
        this.generateBlogImagesEvents = new QueueEvents(
            QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE,
        );
        this.transformBlogContentEvents = new QueueEvents(
            QUEUE_NAMES.TRANSFORM_BLOG_CONTENT_QUEUE,
        );
    }

    get queues() {
        return {
            titleGenerationQueue: this.titleGenerationQueue,
            blogGenerationQueue: this.blogGenerationQueue,
            publishBlogQueue: this.publishBlogQueue,
            generateBlogImagesQueue: this.generateBlogImagesQueue,
            transformBlogContentQueue: this.transformBlogContentQueue,
        };
    }

    get events() {
        return {
            [QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE]:
                this.generateBlogImagesEvents,
            [QUEUE_NAMES.TRANSFORM_BLOG_CONTENT_QUEUE]:
                this.transformBlogContentEvents,
        };
    }
}
