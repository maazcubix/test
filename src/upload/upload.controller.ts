import {
    BadRequestException,
    Body,
    Controller,
    Post,
    Res,
    UploadedFiles,
    UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { Helpers } from 'src/common/utils/helper';

@ApiTags('Upload')
@Controller('upload')
export class UploadController {
    constructor(private uploadService: UploadService) {}

    @Post('images')
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @UseInterceptors(
        FilesInterceptor('file', 20, {
            // 20 is the max number of files
            limits: { fileSize: 10000000 },
            fileFilter: (req, file, cb) => {
                if (
                    file.mimetype.split('/')[0] !== 'image' ||
                    !['jpeg', 'png', 'jpg'].includes(
                        file.mimetype.split('/')[1],
                    )
                ) {
                    cb(
                        new BadRequestException(
                            'Invalid image, type must be in [jpeg, png, jpg]',
                        ),
                        false,
                    );
                    return;
                }
                cb(null, true);
            },
        }),
    )
    async uploadImage(
        @UploadedFiles() files: Express.Multer.File[],
        @Body('assetType') assetType: string,
        @Res() response: Response,
    ) {

    Helpers.httpReqHandler(
                response,
                'Images uploaded successfully',
                () => {
                    return this.uploadService.uploadImage(files);
                },
            );

        }
}
