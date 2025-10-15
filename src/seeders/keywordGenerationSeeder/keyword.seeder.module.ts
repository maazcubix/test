import { Module } from '@nestjs/common';
import { KeywordSeederService } from './keyword.seeder.service';

@Module({
    providers: [KeywordSeederService],
    exports: [KeywordSeederService],
})
export class KeywordsGenerationSeederModule {}
