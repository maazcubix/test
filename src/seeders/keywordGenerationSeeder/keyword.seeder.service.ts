import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { Helpers } from 'src/common/utils/helper';
@Injectable()
export class KeywordSeederService {
    private readonly logger = new Logger(KeywordSeederService.name);

    constructor(private readonly databaseService: DatabaseService) {}

    // async run(): Promise<void> {
    //     const businesses =
    //         await this.databaseService.repositories.businessModel.find();

    //     for (const business of businesses) {
    //         try {
    //             const firstItem = business.products[0] || business.services[0];
    //             const firstItemText = firstItem
    //                 ? `${firstItem.name ?? ''} ${firstItem.description ?? ''}`
    //                 : '';
    //             const keywords = Helpers.generateKeywords(
    //                 business.brandName,
    //                 business.industry,
    //                 firstItemText,
    //             );

    //             // Delete all existing keywords for the business
    //             await this.databaseService.repositories.keywordModel.deleteMany(
    //                 {
    //                     businessId: business._id,
    //                 },
    //             );

    //             // Insert new keywords
    //             const keywordDocs = keywords.map((word) => ({
    //                 businessId: business._id,
    //                 keyword: word,
    //                 volume: '1000',
    //                 score: 80,
    //             }));

    //             await this.databaseService.repositories.keywordModel.insertMany(
    //                 keywordDocs,
    //             );

    //             this.logger.log(
    //                 `Replaced keywords for business "${business.brandName}" with ${keywords.length} entries.`,
    //             );
    //         } catch (error) {
    //             this.logger.error(
    //                 `Failed to insert keywords for "${business.brandName}": ${error.message}`,
    //                 error.stack,
    //             );
    //         }
    //     }

    //     this.logger.log('All business keywords have been seeded');
    // }
}
