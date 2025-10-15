import { Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import * as adminDataJson from '../seeders-json/admin.json';
import { UserType } from 'src/common/enums/userType.enum';
import { randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
const scryptAsync = promisify(scrypt);
@Injectable()
export class AdminSeederService {
    constructor(private databaseService: DatabaseService) {}
    adminData = adminDataJson;
    async run() {
        console.log('admin seeder executed');

        const admin = await this.databaseService.repositories.userModel.findOne(
            {
                userType: UserType.SUPER_ADMIN,
            },
        );
        if (admin) {
            console.log('Admin already exist!');
            return null;
        }
        const { password, ...userData } = this.adminData;
        const hashedPassword = await this.hashPassword(password);
        return await this.databaseService.repositories.userModel.create({
            ...userData,
            password: hashedPassword,
        });
    }
    async hashPassword(unHashedPassword: string) {
        const salt = randomBytes(8).toString('hex');
        const hash = (await scryptAsync(unHashedPassword, salt, 32)) as Buffer;
        const hashedPassword = `${salt}.${hash.toString('hex')}`;
        return hashedPassword;
    }
}
