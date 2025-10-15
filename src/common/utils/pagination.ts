export const paginationApiFeature = <T>(
    data: T[] | any,
    count: number,
    limit: number = 10,
    skip = 0,
) => {
    const page = skip / limit + 1;
    const totalPages = Math.ceil(count / limit);
    return {
        docs: data,
        totalDocs: count,
        limit: limit,
        totalPages: totalPages,
        page: page,
        pagingCounter: skip + 1,
        hasPrevPage: page > 1,
        hasNextPage: totalPages > page,
        prevPage: page - 1,
        nextPage: page + 1,
    };
};
