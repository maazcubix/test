import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseService } from './database.service';
import * as schema from './schema';

@Global()
@Module({
    imports: [
        MongooseModule.forFeature([
            { name: schema.User.name, schema: schema.UserSchema },
            { name: schema.Session.name, schema: schema.SessionSchema },
            { name: schema.Business.name, schema: schema.BusinessSchema },
            { name: schema.Countries.name, schema: schema.CountriesSchema },
            { name: schema.City.name, schema: schema.CitySchema },
            { name: schema.State.name, schema: schema.StateSchema },
            { name: schema.Keyword.name, schema: schema.KeywordSchema },
            { name: schema.Titles.name, schema: schema.TitlesSchema },
            {
                name: schema.SubscriptionPlan.name,
                schema: schema.SubscriptionPlanSchema,
            },
            {
                name: schema.Blog.name,
                schema: schema.BlogSchema,
            },
            {
                name: schema.Author.name,
                schema: schema.AuthorsSchema,
            },
            {
                name: schema.Category.name,
                schema: schema.CategorySchema,
            },
        ]),
    ],
    exports: [DatabaseService],
    providers: [DatabaseService],
})
export class DatabaseModule {}
