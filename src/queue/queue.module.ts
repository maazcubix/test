import { Global, Module } from '@nestjs/common';
import { QueueService } from './queue.service';
import { QUEUE_NAMES } from './constants/queue.constants';
import { BullModule } from '@nestjs/bullmq';
import { QueueUtil } from './queue-utils.service';

@Global()
@Module({
    imports: [
        BullModule.registerQueue(
            {
                name: QUEUE_NAMES.TITLE_GENERATION_QUEUE,
            },
            {
                name: QUEUE_NAMES.BLOG_GENERATION_QUEUE,
            },
            {
                name: QUEUE_NAMES.PUBLISH_BLOG_QUEUE,
            },
            {
                name: QUEUE_NAMES.GENERATE_BLOG_IMAGES_QUEUE,
            },
            {
                name: QUEUE_NAMES.TRANSFORM_BLOG_CONTENT_QUEUE,
            },
        ),
    ],
    controllers: [],
    providers: [QueueService, QueueUtil],
    exports: [QueueService, QueueUtil],
})
export class QueueModule {}
