export const getPagination = ({ page, limit }) => {
    return {
        skip: (page - 1) * limit,
        take: limit
    };
};
export const getPaginationMeta = (page, limit, total) => {
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1 && totalPages > 0;
    return {
        page,
        limit,
        total,
        totalPages,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? page + 1 : null,
        previousPage: hasPreviousPage
            ? Math.min(page - 1, totalPages)
            : null
    };
};
//# sourceMappingURL=pagination.js.map