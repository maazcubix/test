import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminDashboardService } from '../services/admin-dashboard.service';
import { JwtAuthAdminGuard } from 'src/common/guards/jwt-auth-admin-guard';

@ApiTags('Admin Dashboard')
@Controller('admin')
export class AdminDashboardController {
    constructor(
        private readonly adminDashboardService: AdminDashboardService,
    ) {}

    @Get('admin-Dashboard-Data')
    @ApiBearerAuth('accessToken')
    @UseGuards(JwtAuthAdminGuard)
    async getDashboardData() {
        try {
            return await this.adminDashboardService.DashboardData();
        } catch (error) {}
    }
}
