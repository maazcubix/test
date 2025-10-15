export enum QUEUE_NAMES {
    TITLE_GENERATION_QUEUE = 'titleGenerationQueue',
    BLOG_GENERATION_QUEUE = 'blogGenerationQueue',
    PUBLISH_BLOG_QUEUE = 'publishBlogQueue',
    GENERATE_BLOG_IMAGES_QUEUE = 'generateBlogImagesQueue',
    TRANSFORM_BLOG_CONTENT_QUEUE = 'transformBlogContentQueue',
}

export enum JOB_NAMES {
    GENERATE_TITLE = 'generateTitle',
    GENERATE_BLOG_CONTENT = 'generateBlogContent',
    PUBLISH_BLOG = 'publishBlog',
    GENERATE_BLOG_IMAGES = 'generateBlogImages',
    TRANSFORM_BLOG_CONTENT = 'transformBlogContent',
}
