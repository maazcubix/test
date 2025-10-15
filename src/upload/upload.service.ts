import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';

@Injectable()
export class UploadService {
    private s3: AWS.S3;
    constructor(private configService: ConfigService) {
        this.s3 = new AWS.S3({
            accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID'),
            secretAccessKey: this.configService.get<string>(
                'AWS_SECRET_ACCESS_KEY',
            ),
        });
    }

    async uploadImage(files: Express.Multer.File | Express.Multer.File[]) {
        console.log('Uploading images to S3======>...');
        const fileArray = Array.isArray(files) ? files : [files];
        const results = [];
        for (const file of fileArray) {
            // Validate file type
            if (
                file.mimetype.split('/')[0] !== 'image' ||
                !['jpeg', 'png', 'jpg'].includes(file.mimetype.split('/')[1])
            ) {
                throw new BadRequestException(
                    'Invalid image, type must be in [jpeg, png, jpg]',
                );
            }
            const file_name = `${Date.now().toString()}.${file.mimetype.split('/')[1]}`;

            const uploadedImage = await this.s3

                .upload({
                    Bucket: this.configService.get<string>('S3_BUCKET'),
                    Key: file_name,
                    Body: file.buffer,
                    ACL: 'public-read',
                })
                .promise();

            results.push({
                file_name: file.originalname,
                file_url: uploadedImage.Location,
            });
        }
        console.log('Uploading images to S3 successful======>...');
        return results;
    }
}
