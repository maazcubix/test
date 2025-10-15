import { ValidationPipe } from '@nestjs/common';
import * as mongoose from 'mongoose';
import * as mongooseLong from 'mongoose-long';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

import * as requestIp from 'request-ip';

import { GlobalExceptionFilter } from './common/exceptions/global-exception.filter';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';

import * as basicAuth from 'express-basic-auth';
import { ValidationExceptionFilter } from './common/exceptions/cutom.dto.exception';

(mongooseLong as any)(mongoose); // Extend Mongoose with Long support

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, {
        rawBody: true,
    });

    app.set('trust proxy', 1);

    const { httpAdapter } = app.get(HttpAdapterHost);

    app.useStaticAssets(join(__dirname, '..', 'public'));

    app.setBaseViewsDir(join(__dirname, '..', 'views'));

    app.setViewEngine('hbs');

    app.useGlobalFilters(
        new GlobalExceptionFilter(httpAdapter),
        new ValidationExceptionFilter(),
    );
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            transformOptions: { enableImplicitConversion: true },
        }),
    );

    app.setGlobalPrefix('api');

    app.enableCors();
    app.useBodyParser('text');

    app.useBodyParser('json', { limit: '10mb' });
    app.useBodyParser('urlencoded', { limit: '10mb', extended: false });

    //   app.use(
    //     ['/api-swagger'],
    //     basicAuth({
    //       users: {
    //         [process.env.SWAGGER_USERNAME]: process.env.SWAGGER_PASSWORD,
    //       }, // replace with desired username and password
    //       challenge: true,
    //     }),
    //   );

    const config = new DocumentBuilder()
        .setTitle('Ninety9 AI Apis')
        .setDescription('Ninety9 AI Apis')
        .addBearerAuth(
            {
                in: 'Header',
                scheme: 'Bearer',
                name: 'Authorization',
                type: 'http',
                bearerFormat: 'JWT',
            },
            'accessToken',
        )
        .build();
    app.use(requestIp.mw());

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-swagger', app, document, {
        swaggerOptions: {
            persistAuthorization: true,
        },
    });

    await app.listen(process.env.PORT, () => {
        console.log(
            `Listening on port ${process.env.PORT} in ${process.env.NODE_ENV} mode.`,
        );
    });
}
bootstrap();
