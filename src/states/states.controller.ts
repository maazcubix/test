import {
    Controller,
    Get,
    Query,
    Res,
    SetMetadata,
    UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth-guard';
import { StatesService } from './states.service';
import { StatesQueryDto } from './dtos/states.query.dto';
import { Helpers } from 'src/common/utils/helper';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
@ApiTags('States')
@ApiBearerAuth('accessToken')
@UseGuards(JwtAuthGuard)
@Controller('states')
export class StatesController {
    constructor(private stateService: StatesService) {}
    @Get()
    @SetMetadata('skipProfileCheck', true)
    @UseGuards(JwtAuthGuard)
    async getCities(@Query() query: StatesQueryDto, @Res() response: Response) {
        await Helpers.httpReqHandler(
            response,
            'States Fetched Successfully',
            () => this.stateService.getAllStates(query),
        );
    }
}
