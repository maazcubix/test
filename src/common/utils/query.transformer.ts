import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Types } from 'mongoose';

@Injectable()
export class QueryTransformInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const query = request.query;

        if ('keywordIds' in query) {
            if (
                query.keywordIds === '' ||
                query.keywordIds === 'undefined' ||
                query.keywordIds === '" "'
            ) {
                delete query.keywordIds;
            } else if (typeof query.keywordIds === 'string') {
                query.keywordIds = [query.keywordIds];
                // console.log('keywords', query.keywordIds);
            }
        }

        return next.handle();
    }
}
