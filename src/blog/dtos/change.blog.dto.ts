import { IsNotEmpty, IsString } from "class-validator";

export class ChangeBlogDto {
    @IsString()
    @IsNotEmpty()
    blogId: string;

    @IsNotEmpty()
    changeStatusToScheduled: boolean;
}
export class PublishEarlyBlogDto {
    @IsString()
    @IsNotEmpty()
    blogId: string;
}