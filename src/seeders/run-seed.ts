import { NestFactory } from '@nestjs/core';

import { SeederModule } from './seeder.module';
import { AdminSeederService } from './adminSeeder/admin-seeder.service';
import { PlanSeederService } from './subscriptionProductSeeder/plan-seeder.service';
import { KeywordSeederService } from './keywordGenerationSeeder/keyword.seeder.service';

const seeders = {
    admin: AdminSeederService,
    plans: PlanSeederService,
    keywords: KeywordSeederService,
};

const runSeed = async () => {
    const args = process.argv.slice(2);

    const selectedSeeders = args.length > 0 ? args : Object.keys(seeders);

    const app = await NestFactory.create(SeederModule);

    for (const seeder of selectedSeeders) {
        if (seeders[seeder]) {
            await app.get(seeders[seeder]).run();
        } else {
            console.error(`Seeder "${seeder}" not found.`);
        }
    }
    await app.close();
};

void runSeed();
