import { SetMetadata } from '@nestjs/common';

export const CUSTOM_THROTTLE_MESSAGE_KEY = 'customThrottleMessage';
export const CustomThrottleMessage = (message: string) =>
    SetMetadata(CUSTOM_THROTTLE_MESSAGE_KEY, message);
