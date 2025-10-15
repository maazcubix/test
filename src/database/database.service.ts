import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as schema from './schema';

@Injectable()
export class DatabaseService {
    constructor(
        @InjectModel(schema.User.name)
        private userModel: Model<schema.UserDocument>,
        @InjectModel(schema.Session.name)
        private sessionModel: Model<schema.SessionDocument>,
        @InjectModel(schema.Business.name)
        private businessModel: Model<schema.BusinessDocument>,
        @InjectModel(schema.Countries.name)
        private countriesModel: Model<schema.BusinessDocument>,
        @InjectModel(schema.City.name)
        private cityModel: Model<schema.BusinessDocument>,
        @InjectModel(schema.State.name)
        private stateModel: Model<schema.BusinessDocument>,
        @InjectModel(schema.Keyword.name)
        private keywordModel: Model<schema.KeywordDocument>,
        @InjectModel(schema.Titles.name)
        private titlesModel: Model<schema.TitlesDocument>,
        @InjectModel(schema.SubscriptionPlan.name)
        private subscriptionPlanModel: Model<schema.SubscriptionPlanDocument>,
        @InjectModel(schema.Blog.name)
        private blogModel: Model<schema.BlogDocument>,
        @InjectModel(schema.Author.name)
        private authorModel: Model<schema.AuthorsDocument>,
        @InjectModel(schema.Category.name)
        private categoryModel: Model<schema.CategoryDocument>,
    ) {}

    get repositories() {
        return {
            userModel: this.userModel,
            sessionModel: this.sessionModel,
            businessModel: this.businessModel,
            countriesModel: this.countriesModel,
            cityModel: this.cityModel,
            stateModel: this.stateModel,
            keywordModel: this.keywordModel,
            titlesModel: this.titlesModel,
            subscriptionPlanModel: this.subscriptionPlanModel,
            blogModel: this.blogModel,
            authorModel: this.authorModel,
            categoryModel: this.categoryModel,
        };
    }
}
