import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  BadRequestException,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Response } from 'express';

@Catch(BadRequestException, ThrottlerException)
export class ValidationExceptionFilter implements ExceptionFilter {
  catch(
    exception: BadRequestException | ThrottlerException,
    host: ArgumentsHost,
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    let validationErrors: string[] = [];

    // Handle the case where exceptionResponse.message is an array of errors
    if (Array.isArray((exceptionResponse as any).message)) {
      validationErrors = (exceptionResponse as any).message.map(
        (error: string) => {
          return error;
        },
      );
    } else if (typeof exceptionResponse === 'string') {
      validationErrors = [exceptionResponse];
    }
    // Handle the case where exceptionResponse.message is a string
    else if (typeof (exceptionResponse as any).message === 'string') {
      validationErrors = [(exceptionResponse as any).message];
    }
    // Handle the case where exceptionResponse.message is an object
    else if (
      (exceptionResponse as any).message &&
      typeof (exceptionResponse as any).message === 'object'
    ) {
      // Cast the object values to string[]
      validationErrors = (
        Object.values((exceptionResponse as any).message) as string[]
      ).flat();
    }

    response.status(status).json({
      message: validationErrors.join(', '),
      data: {},
    });
  }
}
