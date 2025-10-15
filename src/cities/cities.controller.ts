import {
    Controller,
    Get,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { CitiesService } from './cities.service';
import { CitiesQueryDto } from './dtos/cities.query.dto';
import { Helpers } from 'src/common/utils/helper';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Cities')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard)
@Controller('cities')
export class CitiesController {
    constructor(private citiesService: CitiesService) {}
    @Get()
    @SetMetadata('skipProfileCheck', true)
    @UseGuards(JwtAuthGuard)
    async getCities(@Query() query: CitiesQueryDto, @Res() response: Response) {
        await Helpers.httpReqHandler(
            response,
            'Cities Fetched Successfully',
            () => this.citiesService.getAllCities(query),
        );
    }
}
