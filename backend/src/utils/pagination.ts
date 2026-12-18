interface PaginationParams {
    page: number;
    limit: number;
}

interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    nextPage: number | null;
    previousPage: number | null;
}

export const getPagination = ({
    page,
    limit
}: PaginationParams) => {
    return {
        skip: (page - 1) * limit,
        take: limit
    };
};

export const getPaginationMeta = (
    page: number,
    limit: number,
    total: number
): PaginationMeta => {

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