import {
    Controller,
    Get,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { CountriesService } from './countries.service';
import { Helpers } from 'src/common/utils/helper';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';

@ApiTags('Countries')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard)
@Controller('countries')
export class CountriesController {
    constructor(private countriesService: CountriesService) {}
    @Get()
    @SetMetadata('skipProfileCheck', true)
    @UseGuards(JwtAuthGuard)
    async getAllCountries(@Res() response: Response) {
        await Helpers.httpReqHandler(
            response,
            'Countries Fetched Successfully!',
            () => this.countriesService.getAllCountries(),
        );
    }
}
