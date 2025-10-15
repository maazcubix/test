import { Types } from 'mongoose';
import { ImageThemeSelection } from 'src/common/enums/blogGeneralSetting.enum';
import { BlogTextTransformationAction } from 'src/common/enums/blogTextTransformation.enum';

// it will select a keyword(based on volume and other filters) and generate title for the keyword
export interface GenerateTitleJobData {
    businessId: Types.ObjectId;
    scheduleAt: Date;
    addBlogContentJob: boolean;
    setNextScheduleDate: boolean;
}

// generate blog content for title
export interface GenerateBlogContentJobData {
    blogId: Types.ObjectId;
    authorId?: Types.ObjectId;
    rewrite?: boolean;
}

// publish blog on wordpress (it will upload images and publish/draft blog on wordpress based on settings)
export interface PublishBlogJobData {
    blogId: Types.ObjectId;
}

export interface GenerateBlogImagesData {
    prompt: string;
    type?: ImageThemeSelection;
}

export interface TransformBlogContentData {
    action: BlogTextTransformationAction;
    text: string;
    customInput?: string;
}
